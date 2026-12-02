<?php

namespace App\Services;

use App\Enums\MembershipStatus;
use App\Enums\PayoutStatus;
use App\Models\EqubMembership;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class MembershipLifecycleService
{
    public function __construct(protected AuditService $auditService) {}

    /**
     * Temporarily pause a member without removing their history or payout slot.
     */
    public function suspend(EqubMembership $membership, User $actor, ?string $reason): void
    {
        DB::transaction(function () use ($membership, $reason) {
            if ($membership->status !== MembershipStatus::Active) {
                throw ValidationException::withMessages([
                    'membership' => 'Only an active membership can be suspended.',
                ]);
            }

            if ($membership->isOrganizer()) {
                throw ValidationException::withMessages([
                    'membership' => 'Reassign the organizer role before suspending this member.',
                ]);
            }

            if ($membership->payouts()->whereIn('status', [
                PayoutStatus::Approved->value,
                PayoutStatus::Disbursed->value,
            ])->exists()) {
                throw ValidationException::withMessages([
                    'membership' => 'Resolve this member\'s payouts before suspending the membership.',
                ]);
            }

            $before = ['status' => $membership->status->value];

            $membership->update([
                'status' => MembershipStatus::Suspended,
                'status_reason' => $reason,
                'status_changed_at' => now(),
            ]);

            $this->auditService->log(
                event: 'membership.suspended',
                auditable: $membership,
                before: $before,
                after: ['status' => MembershipStatus::Suspended->value, 'reason' => $reason],
                equbGroupId: $membership->equb_group_id,
            );
        });
    }

    /**
     * Return a suspended or expired member to active standing.
     */
    public function reinstate(EqubMembership $membership, User $actor): void
    {
        DB::transaction(function () use ($membership, $actor) {
            if (! in_array($membership->status, [MembershipStatus::Suspended, MembershipStatus::Expired], true)) {
                throw ValidationException::withMessages([
                    'membership' => 'Only a suspended or expired membership can be reinstated.',
                ]);
            }

            $group = $membership->group;

            if (! $group->isOperational()) {
                throw ValidationException::withMessages([
                    'membership' => 'This group is not accepting active members right now.',
                ]);
            }

            $alreadyActive = $group->activeMemberships()
                ->where('member_profile_id', $membership->member_profile_id)
                ->where('id', '!=', $membership->id)
                ->exists();

            if ($alreadyActive) {
                throw ValidationException::withMessages([
                    'membership' => 'This member already has an active membership in the group.',
                ]);
            }

            $before = ['status' => $membership->status->value];

            $membership->update([
                'status' => MembershipStatus::Active,
                'status_reason' => null,
                'status_changed_at' => now(),
            ]);

            $this->auditService->log(
                event: 'membership.reinstated',
                auditable: $membership,
                before: $before,
                after: ['status' => MembershipStatus::Active->value, 'reinstated_by' => $actor->id],
                equbGroupId: $group->id,
            );
        });
    }

    /**
     * Mark a membership as expired without deleting its financial history.
     */
    public function expire(EqubMembership $membership, User $actor, ?string $reason): void
    {
        DB::transaction(function () use ($membership, $reason) {
            if (! in_array($membership->status, [MembershipStatus::Active, MembershipStatus::Suspended], true)) {
                throw ValidationException::withMessages([
                    'membership' => 'Only an active or suspended membership can be marked expired.',
                ]);
            }

            $before = ['status' => $membership->status->value];

            $membership->update([
                'status' => MembershipStatus::Expired,
                'status_reason' => $reason,
                'status_changed_at' => now(),
            ]);

            $this->auditService->log(
                event: 'membership.expired',
                auditable: $membership,
                before: $before,
                after: ['status' => MembershipStatus::Expired->value, 'reason' => $reason],
                equbGroupId: $membership->equb_group_id,
            );
        });
    }
}
