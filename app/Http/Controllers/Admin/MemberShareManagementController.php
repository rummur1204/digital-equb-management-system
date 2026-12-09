<?php

namespace App\Http\Controllers\Admin;

use App\Enums\MembershipStatus;
use App\Http\Controllers\Controller;
use App\Models\EqubGroup;
use App\Models\EqubMembership;
use App\Models\MemberProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MemberShareManagementController extends Controller
{
    public function index(Request $request): Response
    {
        $groups = EqubGroup::query()
            ->with('activeRule')
            ->orderBy('name')
            ->get(['id', 'name', 'status']);

        $selectedGroupId = $request->integer('group_id') ?: $groups->first()?->id;
        $selectedGroup = $groups->firstWhere('id', $selectedGroupId);

        $memberships = collect();
        if ($selectedGroup) {
            $memberships = EqubMembership::query()
                ->with(['memberProfile:id,member_number,first_name,middle_name,last_name,phone'])
                ->where('equb_group_id', $selectedGroup->id)
                ->where('status', MembershipStatus::Active)
                ->orderBy('share_units')
                ->orderBy('id')
                ->get();
        }

        $baseAmount = (float) ($selectedGroup?->activeRule?->contribution_amount ?? 0);

        $memberRows = $memberships->map(function (EqubMembership $membership) use ($baseAmount): array {
            $shares = (float) ($membership->share_units ?: 1.0);
            $profile = $membership->memberProfile;
            $fullName = $profile
                ? trim("{$profile->first_name} {$profile->middle_name} {$profile->last_name}")
                : 'Unknown Member';

            return [
                'id' => $membership->id,
                'member_number' => $profile?->member_number ?? '—',
                'full_name' => $fullName,
                'phone' => $profile?->phone ?? '—',
                'share_units' => round($shares, 2),
                'contribution_amount' => round($baseAmount * $shares, 2),
                'status' => $membership->status->value,
            ];
        })->values();

        // Group fractional members (share_units < 1.0) into full-contributor teams (sum = 1.00)
        $fractional = $memberRows
            ->filter(fn (array $m): bool => $m['share_units'] > 0 && $m['share_units'] < 1.0)
            ->sortByDesc('share_units')
            ->values()
            ->all();

        $teams = [];
        foreach ($fractional as $member) {
            $placed = false;
            foreach ($teams as &$team) {
                if (round($team['total_shares'] + $member['share_units'], 2) <= 1.0) {
                    $team['members'][] = $member;
                    $team['total_shares'] = round($team['total_shares'] + $member['share_units'], 2);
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
                    'total_shares' => round($member['share_units'], 2),
                    'total_contribution' => round($baseAmount * $member['share_units'], 2),
                    'is_complete' => false,
                    'members' => [$member],
                ];
            }
        }

        $availableMembers = collect();
        if ($selectedGroup) {
            $activeProfileIds = $memberships->pluck('member_profile_id')->all();
            $availableMembers = MemberProfile::query()
                ->whereNotIn('id', $activeProfileIds)
                ->orderBy('first_name')
                ->get(['id', 'member_number', 'first_name', 'middle_name', 'last_name'])
                ->map(fn (MemberProfile $p): array => [
                    'id' => $p->id,
                    'member_number' => $p->member_number,
                    'full_name' => trim("{$p->first_name} {$p->middle_name} {$p->last_name}"),
                ])
                ->values();
        }

        return Inertia::render('admin/member-shares', [
            'groups' => $groups->map(fn (EqubGroup $g): array => [
                'id' => $g->id,
                'name' => $g->name,
                'contribution_amount' => (float) ($g->activeRule?->contribution_amount ?? 0),
                'is_share_based' => (bool) ($g->activeRule?->is_share_based ?? false),
                'status' => $g->status->value,
            ])->values(),
            'selectedGroupId' => $selectedGroup?->id,
            'baseAmount' => $baseAmount,
            'members' => $memberRows,
            'teams' => $teams,
            'availableMembers' => $availableMembers,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'equb_group_id' => ['required', 'exists:equb_groups,id'],
            'member_profile_id' => ['required', 'exists:member_profiles,id'],
            'share_units' => ['required', 'numeric', 'min:0.25', 'max:10'],
        ]);

        EqubMembership::updateOrCreate(
            [
                'equb_group_id' => $validated['equb_group_id'],
                'member_profile_id' => $validated['member_profile_id'],
            ],
            [
                'share_units' => round((float) $validated['share_units'], 2),
                'status' => MembershipStatus::Active,
                'joined_at' => now(),
            ],
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Member added to group.',
        ]);

        return back();
    }

    public function updateShare(Request $request, EqubMembership $membership): RedirectResponse
    {
        $validated = $request->validate([
            'share_units' => ['required', 'numeric', 'min:0.25', 'max:10'],
        ]);

        $membership->update([
            'share_units' => round((float) $validated['share_units'], 2),
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Member share units updated.',
        ]);

        return back();
    }

    public function destroy(EqubMembership $membership): RedirectResponse
    {
        $membership->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Member removed from group.',
        ]);

        return back();
    }
}
