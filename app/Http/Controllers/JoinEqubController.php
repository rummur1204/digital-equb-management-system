<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\ContributionFrequency;
use App\Enums\GroupRole;
use App\Enums\GroupVisibility;
use App\Enums\RotationMethod;
use App\Enums\UserStatus;
use App\Models\EqubGroup;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\AuditService;
use App\Services\EqubGroupService;
use App\Services\MemberService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class JoinEqubController extends Controller
{
    public function __construct(
        protected AuditService $auditService,
    ) {}

    public function index(Request $request): Response|RedirectResponse
    {
        $allowedTypes = ['item', 'company', 'work_type', 'custom'];
        $rawType = $request->query('type');
        $selectedType = is_string($rawType) && in_array($rawType, $allowedTypes, true)
            ? $rawType
            : null;

        if ($request->user()) {
            return redirect()->route(
                'join-equb.setup',
                $selectedType ? ['type' => $selectedType] : [],
            );
        }

        $rawTab = $request->query('tab');
        $defaultTab = in_array($rawTab, ['login', 'register'], true)
            ? $rawTab
            : ($selectedType ? 'register' : 'login');

        return Inertia::render('public/join-equb', [
            'status' => $request->session()->get('status'),
            'selectedType' => $selectedType,
            'defaultTab' => $defaultTab,
        ]);
    }

    public function login(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'phone_digits' => ['required', 'string', 'regex:/^\d{9}$/'],
            'password' => ['required', 'string'],
            'remember' => ['nullable', 'boolean'],
            'equb_type' => ['nullable', 'string', Rule::in(['item', 'company', 'work_type', 'custom'])],
        ], [
            'phone_digits.required' => 'Phone number is required.',
            'phone_digits.regex' => 'Enter exactly 9 digits after +251.',
        ]);

        $normalizedPhone = '+251'.$validated['phone_digits'];

        $users = User::query()
            ->where('phone_normalized', $normalizedPhone)
            ->where('status', UserStatus::Active)
            ->get();

        $matchedUser = $users->first(
            fn (User $candidate): bool => Hash::check($validated['password'], $candidate->password),
        );

        if (! $matchedUser) {
            throw ValidationException::withMessages([
                'phone_digits' => 'The phone number or password is incorrect.',
            ]);
        }

        Auth::login($matchedUser, (bool) ($validated['remember'] ?? false));
        $request->session()->regenerate();

        $matchedUser->forceFill(['last_login_at' => now()])->save();
        $this->auditService->log('auth.login', $matchedUser);

        if (! empty($validated['equb_type'])) {
            return redirect()->route('join-equb.setup', ['type' => $validated['equb_type']]);
        }

        $hasManagedEqub = EqubGroup::query()
            ->where('created_by_user_id', $matchedUser->id)
            ->orWhereHas('staffUsers', fn ($q) => $q->where('user_id', $matchedUser->id)->where('is_active', true))
            ->exists();

        return $hasManagedEqub
            ? redirect()->route('my-equb.index')
            : redirect()->route('join-equb.setup');
    }

    public function register(Request $request, MemberService $memberService): RedirectResponse
    {
        $validated = $request->validate([
            'full_name' => ['required', 'string', 'min:2', 'max:150'],
            'phone_digits' => ['required', 'string', 'regex:/^\d{9}$/'],
            'password' => ['required', 'string', Password::defaults()],
            'equb_type' => ['nullable', 'string', Rule::in(['item', 'company', 'work_type', 'custom'])],
        ], [
            'phone_digits.required' => 'Phone number is required.',
            'phone_digits.regex' => 'Enter exactly 9 digits after +251.',
        ]);

        $digits = $validated['phone_digits'];
        $fullPhone = '+251'.$digits;

        $alreadyExists = User::query()
            ->where('phone_normalized', $fullPhone)
            ->whereNull('deleted_at')
            ->exists();

        if ($alreadyExists) {
            throw ValidationException::withMessages([
                'phone_digits' => 'An account with this phone number already exists. Please sign in with your password.',
            ]);
        }

        $user = DB::transaction(function () use ($validated, $digits, $fullPhone, $memberService): User {
            $syntheticEmail = sprintf('member.%s.%s@equb.local', $digits, Str::lower(Str::random(6)));
            [$firstName, $middleName, $lastName] = $this->splitFullName($validated['full_name']);

            $user = User::create([
                'name' => trim($validated['full_name']),
                'email' => $syntheticEmail,
                'phone' => $fullPhone,
                'password' => Hash::make($validated['password']),
            ]);

            $user->forceFill(['email_verified_at' => now()])->save();
            $user->assignRole('member');

            $memberService->createMember([
                'user_id' => $user->id,
                'first_name' => $firstName,
                'middle_name' => $middleName,
                'last_name' => $lastName,
                'phone' => $fullPhone,
                'email' => $syntheticEmail,
                'address_city' => 'Addis Ababa',
            ], creator: $user);

            return $user;
        });

        Auth::login($user);
        $request->session()->regenerate();

        return redirect()->route('join-equb.setup', array_filter([
            'type' => $validated['equb_type'] ?? null,
        ]))->with('success', 'Welcome to Abren Enedeg! Choose an existing Equb or create your own.');
    }

    public function setup(Request $request): Response
    {
        $user = $request->user();
        $userPhoneDigits = '';
        if ($user?->phone_normalized && str_starts_with($user->phone_normalized, '+251')) {
            $userPhoneDigits = substr($user->phone_normalized, 4, 9);
        }

        $requestedType = $request->string('type')->trim()->toString();
        $selectedType = in_array($requestedType, ['item', 'company', 'work_type', 'custom'], true)
            ? $requestedType
            : 'item';

        $discoverableGroups = EqubGroup::query()
            ->discoverable()
            ->with(['activeRule'])
            ->withCount(['activeMemberships'])
            ->latest('id')
            ->limit(12)
            ->get()
            ->each(fn (EqubGroup $group) => $group->makeHidden([
                'invite_code',
                'leader_phone',
                'leader_phone_normalized',
                'leader_id_number',
                'leader_address',
            ]));

        return Inertia::render('public/join-equb-setup', [
            'user' => [
                'name' => $user?->name ?? '',
                'phone_digits' => $userPhoneDigits,
            ],
            'selectedType' => $selectedType,
            'discoverableGroups' => $discoverableGroups,
        ]);
    }

    public function storeEqub(
        Request $request,
        EqubGroupService $groupService,
        MemberService $memberService,
    ): RedirectResponse {
        $validated = $request->validate([
            'equb_type' => ['required', 'string', Rule::in(['item', 'company', 'work_type', 'custom'])],
            'equb_subtype' => ['required', 'string', 'min:2', 'max:120'],
            'name' => ['required', 'string', 'min:2', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
            'location' => ['nullable', 'string', 'max:120'],
            'visibility' => ['nullable', 'string', Rule::enum(GroupVisibility::class)],

            'contribution_amount' => ['required', 'numeric', 'min:1'],
            'contribution_frequency' => ['required', 'string', Rule::enum(ContributionFrequency::class)],
            'duration_value' => ['required', 'integer', 'min:1', 'max:365'],
            'duration_unit' => ['required', 'string', Rule::in(['days', 'weeks', 'months', 'rounds'])],
            'rotation_method' => ['required', 'string', Rule::enum(RotationMethod::class)],

            'leader_name' => ['required', 'string', 'min:2', 'max:150'],
            'leader_phone_digits' => ['required', 'string', 'regex:/^\d{9}$/'],
            'leader_title' => ['nullable', 'string', 'max:100'],
            'leader_address' => ['nullable', 'string', 'max:255'],
            'leader_id_number' => ['nullable', 'string', 'max:100'],

            'members' => ['required', 'array', 'min:2', 'max:200'],
            'members.*.full_name' => ['required', 'string', 'min:2', 'max:150'],
            'members.*.phone_digits' => ['required', 'string', 'distinct', 'regex:/^\d{9}$/'],
        ], [
            'leader_phone_digits.regex' => 'Leader phone number must be exactly 9 digits after +251.',
            'members.min' => 'Register at least 2 members by phone number for the Equb.',
            'members.*.phone_digits.regex' => 'Each member phone number must be exactly 9 digits after +251.',
            'members.*.phone_digits.distinct' => 'Duplicate member phone numbers are not allowed.',
        ]);

        $actor = $request->user();
        $leaderPhone = '+251'.$validated['leader_phone_digits'];
        $memberCount = count($validated['members']);
        $roundLengthDays = match ($validated['contribution_frequency']) {
            'daily' => 1,
            'weekly' => 7,
            'fifteen_days' => 15,
            'biweekly' => 14,
            default => 30,
        };

        $categoryLabel = match ($validated['equb_type']) {
            'item' => 'Item: '.$validated['equb_subtype'],
            'company' => 'Company: '.$validated['equb_subtype'],
            'work_type' => 'Work: '.$validated['equb_subtype'],
            'custom' => $validated['equb_subtype'],
        };

        $group = DB::transaction(function () use (
            $validated,
            $actor,
            $leaderPhone,
            $memberCount,
            $roundLengthDays,
            $categoryLabel,
            $groupService,
            $memberService,
        ): EqubGroup {
            $group = $groupService->createGroup(
                groupData: [
                    'name' => $validated['name'],
                    'description' => $validated['description'] ?? null,
                    'category' => Str::limit($categoryLabel, 100, ''),
                    'location' => $validated['location'] ?? 'Addis Ababa',
                    'visibility' => $validated['visibility'] ?? GroupVisibility::Public->value,
                    'max_members' => max(2, $memberCount),
                ],
                ruleData: [
                    'contribution_amount' => (float) $validated['contribution_amount'],
                    'contribution_frequency' => $validated['contribution_frequency'],
                    'round_length_days' => $roundLengthDays,
                    'expected_members' => max(2, $memberCount),
                    'initial_deposit_rounds' => 0,
                    'initial_deposit_amount' => 0,
                    'rotation_method' => $validated['rotation_method'],
                    'share_based' => true,
                    'allow_partial_contributions' => true,
                ],
                creator: $actor,
            );

            $group->update([
                'equb_type' => $validated['equb_type'],
                'equb_subtype' => $validated['equb_subtype'],
                'duration_value' => (int) $validated['duration_value'],
                'duration_unit' => $validated['duration_unit'],
                'leader_name' => $validated['leader_name'],
                'leader_phone' => $leaderPhone,
                'leader_phone_normalized' => $leaderPhone,
                'leader_title' => $validated['leader_title'] ?: 'Equb Leader',
                'leader_address' => $validated['leader_address'] ?? null,
                'leader_id_number' => $validated['leader_id_number'] ?? null,
            ]);

            foreach ($validated['members'] as $memberInput) {
                $memberPhone = '+251'.$memberInput['phone_digits'];
                $profile = MemberProfile::query()
                    ->where('phone_normalized', $memberPhone)
                    ->first();

                if (! $profile) {
                    [$firstName, $middleName, $lastName] = $this->splitFullName($memberInput['full_name']);
                    $profile = $memberService->createMember([
                        'first_name' => $firstName,
                        'middle_name' => $middleName,
                        'last_name' => $lastName,
                        'phone' => $memberPhone,
                        'address_city' => $validated['location'] ?? 'Addis Ababa',
                    ], creator: $actor);
                }

                $groupService->enrollMember(
                    group: $group,
                    profile: $profile,
                    role: $memberPhone === $leaderPhone ? GroupRole::Organizer : GroupRole::Member,
                    actor: $actor,
                );
            }

            return $group->fresh(['activeRule', 'activeMemberships']);
        });

        return redirect()->route('my-equb.show', $group)
            ->with('success', "Equb '{$group->name}' created with {$memberCount} registered members!");
    }

    /**
     * @return array{0: string, 1: string, 2: string}
     */
    private function splitFullName(string $fullName): array
    {
        $parts = preg_split('/\s+/', trim($fullName)) ?: [trim($fullName)];

        return [
            $parts[0] ?? 'Member',
            $parts[1] ?? '',
            isset($parts[2]) ? implode(' ', array_slice($parts, 2)) : '',
        ];
    }
}
