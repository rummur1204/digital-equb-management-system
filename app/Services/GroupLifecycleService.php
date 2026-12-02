<?php

namespace App\Services;

use App\Enums\GroupRole;
use App\Enums\GroupStatus;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Enums\PayoutStatus;
use App\Models\EqubGroup;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class GroupLifecycleService
{
    public function __construct(
        protected AuditService $auditService,
    ) {}

    /**
     * Pause a group. Money movement stops until it is resumed.
     */
    public function suspend(EqubGroup $group, User $actor, ?string $reason): void
    {
        DB::transaction(function () use ($group, $reason) {
            $this->assertNotClosed($group);

            if ($group->status === GroupStatus::Suspended) {
                throw ValidationException::withMessages(['group' => 'This group is already suspended.']);
            }

            $before = ['status' => $group->status->value];

            $group->update([
                'status' => GroupStatus::Suspended,
                'suspended_from_status' => $group->status->value,
                'status_reason' => $reason,
                'status_changed_at' => now(),
            ]);

            $this->auditService->log(
                event: 'group.suspended',
                auditable: $group,
                before: $before,
                after: ['status' => GroupStatus::Suspended->value, 'reason' => $reason],
                equbGroupId: $group->id,
            );
        });
    }

    /**
     * Resume a suspended group at the stage it was paused in.
     */
    public function resume(EqubGroup $group, User $actor): void
    {
        DB::transaction(function () use ($group, $actor) {
            if ($group->status !== GroupStatus::Suspended) {
                throw ValidationException::withMessages(['group' => 'Only a suspended group can be resumed.']);
            }

            $target = GroupStatus::tryFrom((string) $group->suspended_from_status) ?? GroupStatus::Registration;
            $before = ['status' => $group->status->value];

            $group->update([
                'status' => $target,
                'suspended_from_status' => null,
                'status_reason' => null,
                'status_changed_at' => now(),
            ]);

            $this->auditService->log(
                event: 'group.resumed',
                auditable: $group,
                before: $before,
                after: ['status' => $target->value, 'resumed_by' => $actor->id],
                equbGroupId: $group->id,
            );
        });
    }

    /**
     * Close an operating group after all payments and payouts have settled.
     * A per-member settlement snapshot is frozen for future reference.
     */
    public function close(EqubGroup $group, User $actor, ?string $note): void
    {
        DB::transaction(function () use ($group, $note) {
            $this->assertNotClosed($group);

            if (! in_array($group->status, [GroupStatus::DepositStage, GroupStatus::Active], true)) {
                throw ValidationException::withMessages([
                    'group' => 'Only a group in the deposit or active stage can be closed.',
                ]);
            }

            if ($group->payments()->whereIn('status', [
                PaymentStatus::Submitted->value,
                PaymentStatus::UnderReview->value,
            ])->exists()) {
                throw ValidationException::withMessages([
                    'group' => 'Resolve all pending payment verifications before closing this group.',
                ]);
            }

            if ($group->payouts()->whereIn('status', [
                PayoutStatus::Scheduled->value,
                PayoutStatus::PendingApproval->value,
                PayoutStatus::Approved->value,
            ])->exists()) {
                throw ValidationException::withMessages([
                    'group' => 'Complete or cancel all payouts before closing this group.',
                ]);
            }

            $snapshot = $this->buildSettlementSnapshot($group);
            $before = ['status' => $group->status->value];

            $group->update([
                'status' => GroupStatus::Completed,
                'closed_at' => now(),
                'settlement_snapshot' => $snapshot,
                'status_reason' => $note,
                'status_changed_at' => now(),
            ]);

            $this->auditService->log(
                event: 'group.closed',
                auditable: $group,
                before: $before,
                after: [
                    'status' => GroupStatus::Completed->value,
                    'member_count' => count($snapshot['members']),
                    'net_contributed' => $snapshot['totals']['net_contributed'],
                ],
                equbGroupId: $group->id,
            );
        });
    }

    public function assignStaff(EqubGroup $group, User $user, GroupRole $role, User $actor): void
    {
        DB::transaction(function () use ($group, $user, $role) {
            $this->assertNotClosed($group);

            if (! in_array($role, [GroupRole::Organizer, GroupRole::Treasurer, GroupRole::Auditor], true)) {
                throw ValidationException::withMessages(['role' => 'Staff roles are organizer, treasurer and auditor only.']);
            }

            $profile = $user->memberProfile;

            if (! $profile || ! $group->activeMemberships()->where('member_profile_id', $profile->id)->exists()) {
                throw ValidationException::withMessages([
                    'user_id' => 'Only an active member of this group can be assigned as staff.',
                ]);
            }

            $group->staffUsers()->syncWithoutDetaching([
                $user->id => ['role' => $role->value, 'is_active' => true],
            ]);

            $this->auditService->log(
                event: 'group.staff_assigned',
                auditable: $group,
                after: ['user_id' => $user->id, 'role' => $role->value],
                equbGroupId: $group->id,
            );
        });
    }

    public function removeStaff(EqubGroup $group, User $user, User $actor): void
    {
        DB::transaction(function () use ($group, $user, $actor) {
            $this->assertNotClosed($group);

            if ($group->created_by_user_id === $user->id) {
                throw ValidationException::withMessages([
                    'user' => 'The group creator must remain assigned as staff.',
                ]);
            }

            $group->staffUsers()->detach($user->id);

            $profileId = $user->memberProfile?->id;
            if ($profileId !== null) {
                $group->memberships()
                    ->where('member_profile_id', $profileId)
                    ->whereIn('role', [
                        GroupRole::Organizer->value,
                        GroupRole::Treasurer->value,
                        GroupRole::Auditor->value,
                    ])
                    ->update(['role' => GroupRole::Member->value]);
            }

            $this->auditService->log(
                event: 'group.staff_removed',
                auditable: $group,
                after: ['user_id' => $user->id, 'removed_by' => $actor->id],
                equbGroupId: $group->id,
            );
        });
    }

    public function rotateInviteCode(EqubGroup $group, User $actor): string
    {
        return DB::transaction(function () use ($group) {
            $this->assertNotClosed($group);

            $code = $this->generateInviteCode();
            $group->update(['invite_code' => $code]);

            $this->auditService->log(
                event: 'group.invite_code_rotated',
                auditable: $group,
                after: ['group_id' => $group->id],
                equbGroupId: $group->id,
            );

            return $code;
        });
    }

    public function revokeInviteCode(EqubGroup $group, User $actor): void
    {
        DB::transaction(function () use ($group) {
            $this->assertNotClosed($group);

            $group->update(['invite_code' => null]);

            $this->auditService->log(
                event: 'group.invite_code_revoked',
                auditable: $group,
                after: ['group_id' => $group->id],
                equbGroupId: $group->id,
            );
        });
    }

    private function assertNotClosed(EqubGroup $group): void
    {
        if (in_array($group->status, [GroupStatus::Completed, GroupStatus::Cancelled], true)) {
            throw ValidationException::withMessages([
                'group' => 'This group is closed and cannot be changed.',
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function buildSettlementSnapshot(EqubGroup $group): array
    {
        $members = [];
        $totals = [
            'contributed' => 0.0,
            'penalties_paid' => 0.0,
            'received' => 0.0,
            'net_contributed' => 0.0,
        ];

        foreach ($group->memberships()->with('memberProfile')->get() as $membership) {
            $payments = $group->payments()
                ->where('equb_membership_id', $membership->id)
                ->where('status', PaymentStatus::Verified->value)
                ->get(['amount', 'payment_type']);

            $contributed = (float) $payments
                ->filter(fn ($payment) => $payment->payment_type === PaymentType::Contribution)
                ->sum('amount');
            $penalties = (float) $payments
                ->filter(fn ($payment) => $payment->payment_type === PaymentType::Penalty)
                ->sum('amount');
            $received = (float) $membership->payouts()
                ->whereIn('status', [PayoutStatus::Disbursed->value, PayoutStatus::Completed->value])
                ->sum('amount');

            $members[] = [
                'membership_id' => $membership->id,
                'member_number' => $membership->membership_number,
                'member_name' => $membership->memberProfile?->full_name,
                'status' => $membership->status->value,
                'contributed' => number_format($contributed, 2, '.', ''),
                'penalties_paid' => number_format($penalties, 2, '.', ''),
                'received' => number_format($received, 2, '.', ''),
                'net_contributed' => number_format($contributed + $penalties - $received, 2, '.', ''),
            ];

            $totals['contributed'] += $contributed;
            $totals['penalties_paid'] += $penalties;
            $totals['received'] += $received;
        }

        $totals['net_contributed'] = $totals['contributed']
            + $totals['penalties_paid']
            - $totals['received'];

        return [
            'generated_at' => now()->toIso8601String(),
            'members' => $members,
            'totals' => array_map(
                fn (float $value) => number_format($value, 2, '.', ''),
                $totals,
            ),
        ];
    }

    private function generateInviteCode(): string
    {
        do {
            $code = Str::upper(Str::random(8));
        } while (EqubGroup::where('invite_code', $code)->exists());

        return $code;
    }
}
