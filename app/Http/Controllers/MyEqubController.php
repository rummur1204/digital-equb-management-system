<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\GroupRole;
use App\Enums\MembershipStatus;
use App\Enums\PaymentMethod;
use App\Models\ContributionObligation;
use App\Models\EqubGroup;
use App\Models\EqubMembership;
use App\Models\MemberProfile;
use App\Services\ContributionService;
use App\Services\EqubGroupService;
use App\Services\MembershipLifecycleService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class MyEqubController extends Controller
{
    public function index(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        $managedGroup = EqubGroup::query()
            ->where(function ($query) use ($user): void {
                $query->where('created_by_user_id', $user->id)
                    ->orWhereHas('staffUsers', fn ($staff) => $staff
                        ->where('user_id', $user->id)
                        ->where('is_active', true));
            })
            ->latest('id')
            ->first();

        if ($managedGroup) {
            return redirect()->route('my-equb.show', $managedGroup);
        }

        $joinedGroup = EqubGroup::query()
            ->relatedTo($user)
            ->latest('id')
            ->first();

        if ($joinedGroup) {
            return redirect()->route('my-equb.show', $joinedGroup);
        }

        return Inertia::render('public/my-equb', [
            'group' => null,
            'managedGroups' => [],
            'canControl' => false,
            'openPeriod' => null,
            'statusBoard' => null,
            'pendingRequests' => [],
            'members' => [],
        ]);
    }

    public function show(
        Request $request,
        EqubGroup $group,
        ContributionService $contributionService,
    ): Response {
        $user = $request->user();
        $canControl = $user->hasGroupPermission($group, 'groups.update')
            || $user->hasGroupPermission($group, 'memberships.approve');
        $isMember = $user->isActiveMemberOf($group);

        abort_unless($canControl || $isMember || $user->isSuperAdmin(), 403);

        $group->load(['activeRule', 'activeCycle']);
        $group->loadCount(['activeMemberships']);

        $managedGroups = EqubGroup::query()
            ->where(function ($query) use ($user): void {
                $query->where('created_by_user_id', $user->id)
                    ->orWhereHas('staffUsers', fn ($staff) => $staff
                        ->where('user_id', $user->id)
                        ->where('is_active', true));
            })
            ->latest('id')
            ->get(['id', 'name', 'group_code']);

        $openPeriod = $group->contributionPeriods()
            ->where('status', 'open')
            ->orderBy('sequence')
            ->first();

        $obligationsByMembership = $openPeriod
            ? $openPeriod->obligations()->get()->keyBy('equb_membership_id')
            : collect();

        $statusBoard = $contributionService->getGroupStatusBoard($group);
        $boardByMembership = collect($statusBoard['members'] ?? [])->keyBy('membership_id');

        $members = $group->memberships()
            ->with(['memberProfile'])
            ->orderBy('id')
            ->get()
            ->map(function (EqubMembership $membership) use ($obligationsByMembership, $boardByMembership): array {
                $profile = $membership->memberProfile;
                $obligation = $obligationsByMembership->get($membership->id);
                $boardItem = $boardByMembership->get($membership->id);

                return [
                    'id' => $membership->id,
                    'membership_number' => $membership->membership_number,
                    'role' => $membership->role->value,
                    'status' => $membership->status->value,
                    'share_units' => (string) $membership->share_units,
                    'full_name' => $profile?->full_name ?? 'Member',
                    'phone' => $profile?->phone ?? '—',
                    'color' => $boardItem['color'] ?? 'neutral',
                    'color_label' => $boardItem['label'] ?? 'Pending',
                    'obligation_id' => $obligation?->id,
                    'obligation_status' => $obligation?->status,
                    'amount_due' => $obligation ? (string) $obligation->amount_due : null,
                    'amount_paid' => $obligation ? (string) $obligation->amount_paid : null,
                ];
            });

        $pendingRequests = $canControl
            ? $group->requests()
                ->where('status', 'pending')
                ->with(['memberProfile'])
                ->latest('id')
                ->get()
                ->map(fn ($req): array => [
                    'id' => $req->id,
                    'full_name' => $req->memberProfile?->full_name ?? 'Member',
                    'phone' => $req->memberProfile?->phone ?? '—',
                    'preferred_amount' => $req->preferred_contribution_amount,
                    'created_at' => $req->created_at?->diffForHumans() ?? 'recently',
                ])
            : [];

        return Inertia::render('public/my-equb', [
            'group' => $group,
            'managedGroups' => $managedGroups,
            'canControl' => $canControl,
            'openPeriod' => $openPeriod ? [
                'id' => $openPeriod->id,
                'label' => $openPeriod->label,
                'due_on' => $openPeriod->due_on?->toDateString(),
                'status' => $openPeriod->status,
            ] : null,
            'statusBoard' => [
                'green' => $statusBoard['green'] ?? 0,
                'red' => $statusBoard['red'] ?? 0,
                'blue' => $statusBoard['blue'] ?? 0,
                'total_active' => $statusBoard['total_active'] ?? 0,
            ],
            'pendingRequests' => $pendingRequests,
            'members' => $members,
        ]);
    }

    public function addMember(
        Request $request,
        EqubGroup $group,
        EqubGroupService $groupService,
        MemberService $memberService,
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor->hasGroupPermission($group, 'memberships.approve'), 403);

        $validated = $request->validate([
            'full_name' => ['required', 'string', 'min:2', 'max:150'],
            'phone_digits' => ['required', 'string', 'regex:/^\d{9}$/'],
        ], [
            'phone_digits.regex' => 'Enter exactly 9 digits after +251.',
        ]);

        $phone = '+251'.$validated['phone_digits'];

        DB::transaction(function () use ($group, $validated, $phone, $actor, $groupService, $memberService): void {
            if ($group->isFull()) {
                $group->increment('max_members');
                $group->refresh();
            }

            $profile = MemberProfile::query()
                ->where('phone_normalized', $phone)
                ->first();

            if (! $profile) {
                $parts = preg_split('/\s+/', trim($validated['full_name'])) ?: [trim($validated['full_name'])];
                $profile = $memberService->createMember([
                    'first_name' => $parts[0] ?? 'Member',
                    'middle_name' => $parts[1] ?? '',
                    'last_name' => isset($parts[2]) ? implode(' ', array_slice($parts, 2)) : '',
                    'phone' => $phone,
                    'address_city' => $group->location ?? 'Addis Ababa',
                ], creator: $actor);
            }

            $groupService->enrollMember(
                group: $group,
                profile: $profile,
                role: GroupRole::Member,
                actor: $actor,
            );
        });

        return back()->with('success', 'Member added to your Equb.');
    }

    public function recordPayment(
        Request $request,
        EqubGroup $group,
        EqubMembership $membership,
        ContributionService $contributionService,
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless(
            $actor->hasGroupPermission($group, 'contributions.record')
                || $actor->hasGroupPermission($group, 'groups.update'),
            403,
        );
        abort_unless($membership->equb_group_id === $group->id, 404);

        $validated = $request->validate([
            'method' => ['required', 'string', Rule::enum(PaymentMethod::class)],
            'reference' => ['nullable', 'string', 'max:100'],
        ]);

        $openPeriod = $group->contributionPeriods()
            ->where('status', 'open')
            ->orderBy('sequence')
            ->first();

        if (! $openPeriod) {
            $cycle = $group->activeCycle;
            if ($cycle) {
                $contributionService->generateContributionPeriods($group, $cycle, $actor);
                $openPeriod = $group->contributionPeriods()->where('status', 'open')->orderBy('sequence')->first();
            }
        }

        if (! $openPeriod) {
            return back()->withErrors(['payment' => 'No open contribution round found for this Equb.']);
        }

        $contributionService->generateMemberObligations($openPeriod, $actor);

        $obligation = ContributionObligation::query()
            ->where('contribution_period_id', $openPeriod->id)
            ->where('equb_membership_id', $membership->id)
            ->firstOrFail();

        $contributionService->recordContributionPayment($obligation, [
            'amount' => $obligation->amount_due,
            'method' => $validated['method'],
            'reference' => $validated['reference'] ?? null,
            'paid_on' => now()->toDateString(),
        ], $actor);

        return back()->with('success', 'Member payment recorded and verified.');
    }

    public function toggleMemberStatus(
        Request $request,
        EqubGroup $group,
        EqubMembership $membership,
        MembershipLifecycleService $lifecycle,
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor->hasGroupPermission($group, 'memberships.suspend'), 403);
        abort_unless($membership->equb_group_id === $group->id, 404);

        if ($membership->status === MembershipStatus::Active) {
            $lifecycle->suspend($membership, $actor, 'Suspended by Equb leader');

            return back()->with('success', 'Member suspended.');
        }

        if ($membership->status === MembershipStatus::Suspended) {
            $lifecycle->reinstate($membership, $actor);

            return back()->with('success', 'Member reinstated.');
        }

        return back();
    }
}
