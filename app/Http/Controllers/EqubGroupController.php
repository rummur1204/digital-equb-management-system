<?php

namespace App\Http\Controllers;

use App\Enums\GroupRole;
use App\Enums\MembershipStatus;
use App\Http\Requests\Groups\ConfigureRulesRequest;
use App\Http\Requests\Groups\EnrollMemberRequest;
use App\Http\Requests\Groups\StoreEqubGroupRequest;
use App\Models\EqubGroup;
use App\Models\MemberProfile;
use App\Models\MembershipRequest;
use App\Services\EqubGroupService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class EqubGroupController extends Controller
{
    public function __construct(
        protected EqubGroupService $equbGroupService,
    ) {}

    public function index(Request $request): Response
    {
        $actor = $request->user();
        // `groups.view` is discovery access. Management access is explicit so
        // an ordinary member is not mistaken for a group administrator.
        $canManage = $actor !== null && $actor->can('groups.view_any');

        $filters = [
            'search' => $request->string('search')->trim()->toString(),
            'status' => $request->string('status')->trim()->toString(),
            'frequency' => $request->string('frequency')->trim()->toString(),
            'min_amount' => $request->string('min_amount')->trim()->toString(),
            'max_amount' => $request->string('max_amount')->trim()->toString(),
            'location' => $request->string('location')->trim()->toString(),
            'max_size' => $request->string('max_size')->trim()->toString(),
            'has_slots' => $request->boolean('has_slots') ? '1' : '',
        ];

        $groups = EqubGroup::query()
            ->visibleTo($actor, $canManage)
            ->search($filters['search'])
            ->when(
                $canManage && $filters['status'] !== '',
                fn ($query) => $query->where('status', $filters['status']),
            )
            ->when($filters['frequency'] !== '', fn ($query) => $query->whereHas(
                'activeRule',
                fn ($rule) => $rule->where('contribution_frequency', $filters['frequency']),
            ))
            ->when($filters['min_amount'] !== '', fn ($query) => $query->whereHas(
                'activeRule',
                fn ($rule) => $rule->where('contribution_amount', '>=', (float) $filters['min_amount']),
            ))
            ->when($filters['max_amount'] !== '', fn ($query) => $query->whereHas(
                'activeRule',
                fn ($rule) => $rule->where('contribution_amount', '<=', (float) $filters['max_amount']),
            ))
            ->when($filters['location'] !== '', fn ($query) => $query->where(
                'location',
                'like',
                '%'.$filters['location'].'%',
            ))
            ->when($filters['max_size'] !== '', fn ($query) => $query->where(
                'max_members',
                '<=',
                (int) $filters['max_size'],
            ))
            ->when($filters['has_slots'] === '1', fn ($query) => $query->whereRaw(
                '(SELECT COUNT(*) FROM equb_memberships em WHERE em.equb_group_id = equb_groups.id AND em.status = ? AND em.deleted_at IS NULL) < equb_groups.max_members',
                [MembershipStatus::Active->value],
            ))
            ->with(['activeRule'])
            ->withCount(['memberships', 'activeMemberships'])
            ->when($canManage, fn ($query) => $query->latest('id'), fn ($query) => $query->orderBy('name'))
            ->paginate(12)
            ->withQueryString();

        $groups = $groups->through(function (EqubGroup $group) use ($actor) {
            $group->setAttribute(
                'can_manage',
                $actor !== null && $actor->hasGroupPermission($group, 'groups.view_any'),
            );

            if (! $group->getAttribute('can_manage')) {
                $group->makeHidden(['invite_code']);
            }

            return $group;
        });

        return Inertia::render('groups', [
            'view' => 'index',
            'groups' => $groups,
            'filters' => $filters,
            'canManage' => $canManage,
            'isAuthenticated' => $actor !== null,
        ]);
    }

    public function create(): Response
    {
        $this->authorize('create', EqubGroup::class);

        return Inertia::render('groups', [
            'view' => 'create',
        ]);
    }

    public function store(StoreEqubGroupRequest $request): RedirectResponse
    {
        $group = $this->equbGroupService->createGroup(
            groupData: $request->only(['name', 'description', 'category', 'location', 'visibility', 'max_members']),
            ruleData: $request->except(['name', 'description', 'category', 'location', 'visibility', 'max_members']),
            creator: $request->user(),
        );

        return redirect()->route('groups.show', $group)
            ->with('success', "Equb Group '{$group->name}' ({$group->group_code}) created successfully.");
    }

    public function show(Request $request, EqubGroup $group): Response
    {
        $actor = $request->user();
        // Group-scoped staff manage their own group; ordinary members only
        // discover it and join it.
        $canManage = $actor !== null && $actor->hasGroupPermission($group, 'groups.view_any');
        $publiclyVisible = $group->isDiscoverable();
        $myProfile = $actor?->memberProfile;

        $hasRelationship = $myProfile !== null && (
            $group->memberships()->where('member_profile_id', $myProfile->id)->exists()
            || $group->requests()->where('member_profile_id', $myProfile->id)->exists()
        );

        // Invited members need to land on this page after joining by code, even
        // when the group itself is private or invite-only.
        abort_unless($canManage || $publiclyVisible || $hasRelationship, 404);

        $group->load(['activeRule']);
        $myMembershipStatus = null;
        $availableMembers = [];
        $groupPermissions = [];

        // Current user's relationship to this group (for the self-service
        // join button): 'active', 'pending', or null.
        if ($myProfile) {
            if ($group->activeMemberships()->where('member_profile_id', $myProfile->id)->exists()) {
                $myMembershipStatus = 'active';
            } elseif (MembershipRequest::where('equb_group_id', $group->id)
                ->where('member_profile_id', $myProfile->id)
                ->where('status', 'pending')
                ->exists()
            ) {
                $myMembershipStatus = 'pending';
            }
        }

        if ($canManage) {
            $group->load([
                'rules.configuredBy',
                'rules.approver',
                'memberships.memberProfile.user',
                'memberships.memberProfile.primaryIdentification',
                'staffUsers',
                'createdBy',
                'requests' => fn ($query) => $query->where('status', 'pending')->with('memberProfile.user'),
            ]);

            // Available active members not yet enrolled in this group (for enrollment dialog)
            $availableMembers = MemberProfile::query()
                ->where('status', 'active')
                ->whereDoesntHave('memberships', fn ($query) => $query->where('equb_group_id', $group->id))
                ->orderBy('first_name')
                ->limit(50)
                ->get(['id', 'member_number', 'first_name', 'middle_name', 'last_name', 'phone']);

            $groupPermissions = $actor->groupPermissionNames($group);
        }

        $group->loadCount(['activeMemberships']);

        if (! $canManage) {
            $group->makeHidden(['invite_code']);
        }

        return Inertia::render('groups', [
            'view' => 'show',
            'group' => $group,
            'availableMembers' => $availableMembers,
            'myMembershipStatus' => $myMembershipStatus,
            'groupPermissions' => $groupPermissions,
            'canManage' => $canManage,
            'isAuthenticated' => $actor !== null,
            'canJoin' => $actor !== null
                && $publiclyVisible
                && ! $group->isFull()
                && $myMembershipStatus === null,
        ]);
    }

    public function configureRules(ConfigureRulesRequest $request, EqubGroup $group): RedirectResponse
    {
        $this->authorize('configureRules', $group);

        $version = ($group->rules()->max('version') ?? 0) + 1;

        $this->equbGroupService->configureRules(
            group: $group,
            data: $request->validated(),
            actor: $request->user(),
            version: $version,
        );

        return redirect()->back()->with('success', "Group rules updated to version {$version}.");
    }

    public function enroll(EnrollMemberRequest $request, EqubGroup $group): RedirectResponse
    {
        $this->authorize('enrollMembers', $group);

        $memberProfile = MemberProfile::findOrFail($request->validated('member_profile_id'));
        $role = GroupRole::from($request->validated('role'));

        $this->equbGroupService->enrollMember(
            group: $group,
            profile: $memberProfile,
            role: $role,
            payoutOrder: $request->validated('payout_order_number'),
            actor: $request->user(),
            shareUnits: $request->filled('share_units') ? (float) $request->validated('share_units') : null,
        );

        return redirect()->back()->with('success', "Member {$memberProfile->full_name} enrolled into {$group->name}.");
    }

    public function activate(Request $request, EqubGroup $group): RedirectResponse
    {
        $this->authorize('activate', $group);

        $this->equbGroupService->activateGroup($group, $request->user());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Equb Group {$group->name} has been activated.",
        ]);

        return redirect()->back();
    }

    public function updateSchedule(Request $request, EqubGroup $group): RedirectResponse
    {
        $this->authorize('update', $group);

        $validated = $request->validate([
            'member_orders' => ['sometimes', 'array'],
            'member_orders.*.membership_id' => ['required', 'integer'],
            'member_orders.*.payout_order_number' => ['nullable', 'integer', 'min:1'],
            'period_dates' => ['sometimes', 'array'],
            'period_dates.*.period_id' => ['required', 'integer'],
            'period_dates.*.opens_on' => ['nullable', 'date'],
            'period_dates.*.due_on' => ['nullable', 'date'],
            'period_dates.*.closes_on' => ['nullable', 'date'],
        ]);

        $this->equbGroupService->updateSchedule(
            $group,
            $validated['member_orders'] ?? [],
            $validated['period_dates'] ?? [],
            $request->user(),
        );

        return redirect()->back()->with('success', 'Group schedule updated.');
    }
}
