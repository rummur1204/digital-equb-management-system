<?php

namespace App\Http\Controllers;

use App\Enums\GroupStatus;
use App\Enums\KycStatus;
use App\Enums\MembershipStatus;
use App\Enums\PayoutStatus;
use App\Enums\UserStatus;
use App\Models\AuditLog;
use App\Models\EqubGroup;
use App\Models\EqubMembership;
use App\Models\GroupAgreement;
use App\Models\MemberProfile;
use App\Models\MembershipRequest;
use App\Models\Payout;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Permission-aware landing page.
 *
 * Phase 2 deliberately shows operational placeholders only. No financial value
 * is displayed until the accounting modules exist.
 */
class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

        $metrics = [];

        // Group metrics: staff see the whole platform, members see only their
        // own circles plus groups they can join.
        $canManageGroups = $user->can('groups.view_any');

        if ($canManageGroups) {
            $totalGroups = EqubGroup::count();
            $activeGroups = EqubGroup::where('status', GroupStatus::Active)->count();
            $label = 'Equb Groups';
        } else {
            $relatedGroups = EqubGroup::query()->relatedTo($user);
            $totalGroups = (clone $relatedGroups)->count();
            $activeGroups = (clone $relatedGroups)->where('status', GroupStatus::Active)->count();
            $label = 'My groups';
        }

        $metrics[] = [
            'key' => 'groups',
            'label' => $label,
            'value' => $totalGroups,
            'hint' => "{$activeGroups} actively rotating",
        ];

        // Member metrics
        if ($user->can('members.view')) {
            $totalMembers = MemberProfile::count();
            $verifiedMembers = MemberProfile::where('kyc_status', KycStatus::Verified)->count();

            $metrics[] = [
                'key' => 'members',
                'label' => 'Total Members',
                'value' => $totalMembers,
                'hint' => "{$verifiedMembers} KYC verified",
            ];
        }

        // System user metrics
        if ($user->can('users.view')) {
            $metrics[] = [
                'key' => 'users',
                'label' => 'Staff Users',
                'value' => User::where('status', UserStatus::Active)->count(),
                'hint' => 'Active operational accounts',
            ];
        }

        // Audit events today
        if ($user->can('audit.view')) {
            $metrics[] = [
                'key' => 'audit',
                'label' => 'Audit Events Today',
                'value' => AuditLog::whereDate('created_at', today())->count(),
                'hint' => 'Security & financial ledger trail',
            ];
        }

        // Recent groups for dashboard display
        $recentGroups = EqubGroup::query()
            ->visibleTo($user, $canManageGroups)
            ->with('activeRule')
            ->withCount('activeMemberships')
            ->latest('id')
            ->limit(5)
            ->get()
            ->map(fn ($g) => [
                'id' => $g->id,
                'name' => $g->name,
                'group_code' => $g->group_code,
                'status' => $g->status->value,
                'status_label' => $g->status->label(),
                'max_members' => $g->max_members,
                'active_members_count' => $g->active_memberships_count,
                'contribution_amount' => $g->activeRule ? (float) $g->activeRule->contribution_amount : 0,
                'contribution_frequency' => $g->activeRule ? $g->activeRule->contribution_frequency->value : 'monthly',
            ]);

        // Recent members for dashboard display
        $recentMembers = [];
        if ($user->can('members.view')) {
            $recentMembers = MemberProfile::latest('id')
                ->limit(5)
                ->get()
                ->map(fn ($m) => [
                    'id' => $m->id,
                    'member_number' => $m->member_number,
                    'full_name' => $m->full_name,
                    'phone' => $m->phone,
                    'status' => $m->status->value,
                    'kyc_status' => $m->kyc_status->value,
                    'created_at' => $m->created_at?->diffForHumans() ?? 'recently',
                ]);
        }

        return Inertia::render('dashboard', [
            'metrics' => $metrics,
            'recentGroups' => $recentGroups,
            'recentMembers' => $recentMembers,
            'canManageGroups' => $canManageGroups,
            'nextAction' => $this->nextAction($user, $canManageGroups),
            'myShareTeams' => $this->myShareTeams($user),
            'account' => [
                'name' => $user->name,
                'email' => $user->email,
                'roles' => $user->getRoleNames()->sort()->values()->all(),
                'status' => $user->status->value,
                'status_label' => $user->status->label(),
                'last_login_at' => $user->last_login_at?->toIso8601String(),
                'two_factor_enabled' => $user->two_factor_confirmed_at !== null,
            ],
        ]);
    }

    /**
     * One clear action for the current user. The dashboard is intentionally
     * built around this instead of a wall of unrelated buttons.
     *
     * @return array{label: string, hint: string, href: string}
     */
    private function nextAction(User $user, bool $canManageGroups): array
    {
        if ($canManageGroups) {
            return [
                'label' => 'Open groups',
                'hint' => 'Browse and manage your Equb groups',
                'href' => '/groups',
            ];
        }

        $profile = $user->memberProfile;

        if ($profile === null) {
            return [
                'label' => 'Complete your profile',
                'hint' => 'Add your details so a group can review your request',
                'href' => '/settings/profile',
            ];
        }

        $pendingRequest = MembershipRequest::query()
            ->where('member_profile_id', $profile->id)
            ->where('status', 'pending')
            ->with('group')
            ->first();

        if ($pendingRequest !== null) {
            return [
                'label' => 'Join request pending',
                'hint' => "{$pendingRequest->group->name} will review your request",
                'href' => "/groups/{$pendingRequest->equb_group_id}",
            ];
        }

        $activeGroupIds = EqubMembership::query()
            ->where('member_profile_id', $profile->id)
            ->where('status', MembershipStatus::Active)
            ->pluck('equb_group_id');

        if ($activeGroupIds->isEmpty()) {
            return [
                'label' => 'Find a group',
                'hint' => 'Browse open groups and join with your preferred amount',
                'href' => '/groups',
            ];
        }

        // Direct member to their next pending contribution if an open round exists
        $openObligation = \App\Models\ContributionObligation::query()
            ->where('member_profile_id', $profile->id)
            ->whereIn('status', ['pending', 'overdue'])
            ->whereHas('period', fn ($q) => $q->where('status', 'open')->whereIn('equb_group_id', $activeGroupIds))
            ->with('period.group')
            ->first();

        if ($openObligation && $openObligation->period) {
            return [
                'label' => "Contribute to {$openObligation->period->label}",
                'hint' => "{$openObligation->period->group->name} · Due {$openObligation->due_on?->toDateString()}",
                'href' => "/groups/{$openObligation->period->equb_group_id}/contributions/periods/{$openObligation->contribution_period_id}",
            ];
        }

        $agreement = GroupAgreement::query()
            ->whereIn('equb_group_id', $activeGroupIds)
            ->where('is_active', true)
            ->whereDoesntHave('acceptances', fn ($query) => $query
                ->where('member_profile_id', $profile->id))
            ->with('group')
            ->first();

        if ($agreement !== null) {
            return [
                'label' => 'Accept group agreement',
                'hint' => "{$agreement->group->name} has a new agreement",
                'href' => "/groups/{$agreement->equb_group_id}/agreements",
            ];
        }

        $payout = Payout::query()
            ->whereIn('equb_group_id', $activeGroupIds)
            ->where('member_profile_id', $profile->id)
            ->whereIn('status', [PayoutStatus::Approved, PayoutStatus::Disbursed])
            ->with('group')
            ->first();

        if ($payout !== null) {
            return [
                'label' => 'View your payout',
                'hint' => "{$payout->group->name} · ".number_format((float) $payout->amount, 2).' ETB',
                'href' => "/groups/{$payout->equb_group_id}",
            ];
        }

        return [
            'label' => 'You are all caught up',
            'hint' => 'Check groups whenever you are ready',
            'href' => '/groups',
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function myShareTeams(User $user): array
    {
        $profile = $user->memberProfile;
        if ($profile === null) {
            return [];
        }

        $myFractionalMemberships = EqubMembership::query()
            ->with(['group.activeRule'])
            ->where('member_profile_id', $profile->id)
            ->where('status', MembershipStatus::Active)
            ->where('share_units', '<', 1.0)
            ->get();

        $result = [];
        foreach ($myFractionalMemberships as $myMembership) {
            $group = $myMembership->group;
            if (! $group) {
                continue;
            }
            $baseAmount = (float) ($group->activeRule?->contribution_amount ?? 0);

            $fractional = EqubMembership::query()
                ->with(['memberProfile:id,first_name,middle_name,last_name'])
                ->where('equb_group_id', $group->id)
                ->where('status', MembershipStatus::Active)
                ->where('share_units', '<', 1.0)
                ->orderBy('share_units')
                ->orderBy('id')
                ->get()
                ->sortByDesc(fn (EqubMembership $m): float => (float) $m->share_units)
                ->values();

            $teams = [];
            foreach ($fractional as $m) {
                $shares = round((float) $m->share_units, 2);
                $mp = $m->memberProfile;
                $entry = [
                    'membership_id' => $m->id,
                    'full_name' => $mp ? trim("{$mp->first_name} {$mp->middle_name} {$mp->last_name}") : 'Member',
                    'share_units' => $shares,
                    'contribution_amount' => round($baseAmount * $shares, 2),
                ];

                $placed = false;
                foreach ($teams as &$team) {
                    if (round($team['total_shares'] + $shares, 2) <= 1.0) {
                        $team['members'][] = $entry;
                        $team['total_shares'] = round($team['total_shares'] + $shares, 2);
                        $team['total_contribution'] = round($baseAmount * $team['total_shares'], 2);
                        $team['is_complete'] = abs($team['total_shares'] - 1.0) < 0.001;
                        $placed = true;
                        break;
                    }
                }
                unset($team);

                if (! $placed) {
                    $teams[] = [
                        'team_number' => count($teams) + 1,
                        'total_shares' => $shares,
                        'total_contribution' => round($baseAmount * $shares, 2),
                        'is_complete' => false,
                        'members' => [$entry],
                    ];
                }
            }

            foreach ($teams as $team) {
                $me = collect($team['members'])->firstWhere('membership_id', $myMembership->id);
                if ($me !== null) {
                    $result[] = [
                        'group_id' => $group->id,
                        'group_name' => $group->name,
                        'base_amount' => $baseAmount,
                        'my_share_units' => $me['share_units'],
                        'my_contribution_amount' => $me['contribution_amount'],
                        'team_number' => $team['team_number'],
                        'team_total_shares' => $team['total_shares'],
                        'team_total_contribution' => $team['total_contribution'],
                        'is_complete' => $team['is_complete'],
                        'partners' => collect($team['members'])
                            ->where('membership_id', '!=', $myMembership->id)
                            ->values()
                            ->all(),
                    ];
                    break;
                }
            }
        }

        return $result;
    }
}
