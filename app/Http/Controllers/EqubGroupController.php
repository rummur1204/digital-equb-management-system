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
        $canManage = $actor !== null && $actor->can('viewAny', EqubGroup::class);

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
            ->when(! $canManage, fn ($query) => $query->discoverable())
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

        if (! $canManage) {
            $groups = $groups->through(
                fn (EqubGroup $group) => $group->makeHidden(['invite_code']),
            );
        }

        return Inertia::render('groups/index', [
            'groups' => $groups,
            'filters' => $filters,
            'canManage' => $canManage,
            'isAuthenticated' => $actor !== null,
        ]);
    }

    public function create(): Response
    {
        $this->authorize('create', EqubGroup::class);

        return Inertia::render('groups/create');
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
        $canManage = $actor !== null && $actor->can('view', $group);
        $publiclyVisible = $group->isDiscoverable();

        abort_unless($canManage || $publiclyVisible, 404);

        $group->load(['activeRule']);
        $myMembershipStatus = null;
        $availableMembers = [];
        $groupPermissions = [];

        // Current user's relationship to this group (for the self-service
        // join button): 'active', 'pending', or null.
        $myProfile = $actor?->memberProfile;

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

        return Inertia::render('groups/show', [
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
        );

        return redirect()->back()->with('success', "Member {$memberProfile->full_name} enrolled into {$group->name}.");
    }

    public function activate(Request $request, EqubGroup $group): RedirectResponse
    {
        $this->authorize('activate', $group);

        $this->equbGroupService->activateGroup($group, $request->user());

        return redirect()->back()->with('success', "Equb Group {$group->name} has been activated.");
    }
}
