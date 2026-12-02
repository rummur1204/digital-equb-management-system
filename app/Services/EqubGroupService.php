<?php

namespace App\Services;

use App\Enums\ContributionFrequency;
use App\Enums\CycleStatus;
use App\Enums\DepositObligationStatus;
use App\Enums\DepositRoundStatus;
use App\Enums\GroupRole;
use App\Enums\GroupStatus;
use App\Enums\GroupVisibility;
use App\Enums\InitialDepositTreatment;
use App\Enums\MembershipMode;
use App\Enums\MembershipStatus;
use App\Enums\PayoutCommencementRule;
use App\Enums\RotationMethod;
use App\Enums\RuleApprovalStatus;
use App\Models\ContributionObligation;
use App\Models\ContributionPeriod;
use App\Models\DepositObligation;
use App\Models\DepositRound;
use App\Models\EqubCycle;
use App\Models\EqubGroup;
use App\Models\EqubGroupRule;
use App\Models\EqubMembership;
use App\Models\MemberProfile;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class EqubGroupService
{
    public function __construct(
        protected AuditService $auditService,
        protected StatusWorkflowService $statusWorkflow,
        protected AgreementService $agreementService,
        protected DepositRoundService $depositRoundService,
        protected ContributionService $contributionService,
    ) {}

    /**
     * Create a new Equb group with its rules and automatically initialize its
     * operating cycle, deposit stage (if any), and contribution schedule.
     */
    public function createGroup(array $groupData, array $ruleData, User $creator): EqubGroup
    {
        return DB::transaction(function () use ($groupData, $ruleData, $creator) {
            $groupCode = $this->generateGroupCode();
            $initialDepositRounds = (int) ($ruleData['initial_deposit_rounds'] ?? 0);
            $initialStatus = $initialDepositRounds > 0 ? GroupStatus::DepositStage : GroupStatus::Active;

            $group = EqubGroup::create([
                'name' => $groupData['name'],
                'group_code' => $groupCode,
                'description' => $groupData['description'] ?? null,
                'category' => $groupData['category'] ?? 'General',
                'location' => $groupData['location'] ?? null,
                'status' => $initialStatus,
                'visibility' => $groupData['visibility'] ?? GroupVisibility::Public->value,
                'invite_code' => $this->generateInviteCode(),
                'max_members' => $groupData['max_members'] ?? 20,
                'created_by_user_id' => $creator->id,
            ]);

            $this->configureRules($group, $ruleData, $creator, version: 1);

            $group->staffUsers()->attach($creator->id, [
                'role' => 'organizer',
                'is_active' => true,
            ]);

            // Automatically initialize Cycle #1 and rounds without requiring manual activation.
            if ($initialDepositRounds > 0) {
                $this->depositRoundService->createCycleForGroup($group, $creator);
            } else {
                $startDate = ! empty($ruleData['payout_commencement_date'])
                    ? Carbon::parse($ruleData['payout_commencement_date'])->toDateString()
                    : now()->toDateString();

                $cycle = EqubCycle::create([
                    'equb_group_id' => $group->id,
                    'cycle_number' => 1,
                    'status' => CycleStatus::Active,
                    'rule_version_id' => $group->activeRule?->id,
                    'rule_snapshot' => $group->activeRule?->toArray(),
                    'started_on' => $startDate,
                    'activated_on' => $startDate,
                    'created_by' => $creator->id,
                ]);

                $this->contributionService->generateContributionPeriods($group, $cycle, $creator);
            }

            $this->auditService->log(
                event: 'group.created',
                auditable: $group,
                after: [
                    'id' => $group->id,
                    'name' => $group->name,
                    'group_code' => $group->group_code,
                    'status' => $initialStatus->value,
                ],
                equbGroupId: $group->id,
            );

            return $group->fresh(['activeRule', 'activeCycle']);
        });
    }

    /**
     * Configure initial group rules (single active rule set by organizer).
     *
     * @param  array<string, mixed>  $options
     */
    public function configureRules(
        EqubGroup $group,
        array $data,
        User $actor,
        int $version = 1,
        array $options = [],
    ): EqubGroupRule {
        return DB::transaction(function () use ($group, $data, $actor, $version, $options) {
            $isActive = (bool) ($options['is_active'] ?? true);
            $approvalStatus = $options['approval_status'] ?? RuleApprovalStatus::Active;

            if ($isActive && ($options['deactivate_previous'] ?? true)) {
                $group->rules()->where('is_active', true)->update([
                    'is_active' => false,
                    'approval_status' => RuleApprovalStatus::Superseded,
                ]);
            }

            $rule = $group->rules()->create([
                'contribution_amount' => $data['contribution_amount'],
                'contribution_frequency' => $data['contribution_frequency'] ?? ContributionFrequency::Monthly->value,
                'round_length_days' => $data['round_length_days'] ?? null,
                'share_based' => (bool) ($data['share_based'] ?? true),
                'min_share_units' => $data['min_share_units'] ?? 0.25,
                'max_share_units' => $data['max_share_units'] ?? 5.00,
                'expected_members' => $data['expected_members'] ?? $group->max_members,
                'initial_deposit_rounds' => $data['initial_deposit_rounds'] ?? 0,
                'initial_deposit_amount' => $data['initial_deposit_amount'] ?? 0.00,
                'initial_deposit_treatment' => $data['initial_deposit_treatment'] ?? InitialDepositTreatment::Retained->value,
                'membership_mode' => $data['membership_mode'] ?? MembershipMode::AutoAdmit->value,
                'payout_commencement_rule' => $data['payout_commencement_rule'] ?? PayoutCommencementRule::DepositCompletionOnly->value,
                'payout_commencement_date' => $data['payout_commencement_date'] ?? null,
                'rotation_method' => $data['rotation_method'] ?? RotationMethod::Lottery->value,
                'allow_partial_contributions' => $data['allow_partial_contributions'] ?? true,
                'late_penalty_enabled' => $data['late_penalty_enabled'] ?? true,
                'late_penalty_fixed_amount' => $data['late_penalty_fixed_amount'] ?? 0.00,
                'late_penalty_daily_rate' => $data['late_penalty_daily_rate'] ?? 0.00,
                'late_penalty_grace_days' => $data['late_penalty_grace_days'] ?? 3,
                'terms_and_conditions' => $data['terms_and_conditions'] ?? null,
                'is_active' => $isActive,
                'approval_status' => $approvalStatus,
                'activated_at' => $isActive ? now() : null,
                'change_note' => $options['change_note'] ?? null,
                'version' => $version,
                'configured_by_user_id' => $actor->id,
            ]);

            $this->auditService->log(
                event: 'group.rules_configured',
                auditable: $rule,
                after: [
                    'rule_id' => $rule->id,
                    'version' => $version,
                    'contribution_amount' => $rule->contribution_amount,
                    'approval_status' => $approvalStatus->value,
                ],
                equbGroupId: $group->id,
            );

            return $rule;
        });
    }

    /**
     * Enroll a member into an Equb group with their preferred contribution amount
     * and automatically create obligations for any currently open round.
     */
    public function enrollMember(
        EqubGroup $group,
        MemberProfile $profile,
        GroupRole $role = GroupRole::Member,
        ?int $payoutOrder = null,
        ?User $actor = null,
        ?float $shareUnits = null,
        ?float $preferredContributionAmount = null,
        ?string $schedulePreference = null,
    ): EqubMembership {
        return DB::transaction(function () use ($group, $profile, $role, $payoutOrder, $actor, $shareUnits, $preferredContributionAmount, $schedulePreference) {
            if ($group->isFull()) {
                throw ValidationException::withMessages([
                    'member_profile_id' => "This Equb group has reached its maximum capacity of {$group->max_members} members.",
                ]);
            }

            if ($group->memberships()->where('member_profile_id', $profile->id)->exists()) {
                throw ValidationException::withMessages([
                    'member_profile_id' => 'This member is already enrolled in this Equb group.',
                ]);
            }

            $rule = $group->activeRule;
            $baseAmount = (float) ($rule?->contribution_amount ?? 0);

            if ($preferredContributionAmount !== null && $preferredContributionAmount > 0) {
                $resolvedPreferred = round($preferredContributionAmount, 2);
                $membershipShareUnits = $baseAmount > 0
                    ? max(0.01, round($resolvedPreferred / $baseAmount, 2))
                    : 1.00;
            } else {
                $membershipShareUnits = $this->resolveShareUnits($group, $shareUnits);
                $resolvedPreferred = $baseAmount > 0
                    ? round($baseAmount * $membershipShareUnits, 2)
                    : null;
            }

            $currentCount = $group->memberships()->count();
            $membershipNumber = sprintf('%s-M%03d', $group->group_code, $currentCount + 1);

            $membership = $group->memberships()->create([
                'member_profile_id' => $profile->id,
                'membership_number' => $membershipNumber,
                'role' => $role,
                'share_units' => $membershipShareUnits,
                'preferred_contribution_amount' => $resolvedPreferred,
                'schedule_preference' => $schedulePreference,
                'payout_order_number' => $payoutOrder,
                'status' => MembershipStatus::Active,
                'joined_at' => now(),
                'approved_by_user_id' => $actor?->id,
                'terms_accepted_at' => now(),
            ]);

            if ($profile->user_id && in_array($role, [GroupRole::Organizer, GroupRole::Treasurer, GroupRole::Auditor])) {
                $group->staffUsers()->syncWithoutDetaching([
                    $profile->user_id => [
                        'role' => $role->value,
                        'is_active' => true,
                    ],
                ]);
            }

            $this->agreementService->recordEnrollmentAcceptance($group, $profile, $actor);

            // Auto-create obligations for currently open deposit round or contribution period
            $this->provisionMemberObligations($group, $membership, $actor);

            $this->auditService->log(
                event: 'membership.enrolled',
                auditable: $membership,
                after: [
                    'membership_id' => $membership->id,
                    'member_number' => $profile->member_number,
                    'role' => $role->value,
                    'payout_order' => $payoutOrder,
                    'share_units' => $membershipShareUnits,
                    'preferred_contribution_amount' => $resolvedPreferred,
                ],
                equbGroupId: $group->id,
            );

            return $membership;
        });
    }

    /**
     * Ensure any newly enrolled member gets obligations in currently open rounds
     * and enough periods exist for multi-slot / new members.
     */
    private function provisionMemberObligations(EqubGroup $group, EqubMembership $membership, ?User $actor): void
    {
        $systemActor = $actor ?? $group->createdBy;

        // Open deposit round obligation
        $openDepositRound = DepositRound::where('equb_group_id', $group->id)
            ->where('status', DepositRoundStatus::Open->value)
            ->orderBy('sequence')
            ->first();

        if ($openDepositRound) {
            DepositObligation::firstOrCreate(
                [
                    'deposit_round_id' => $openDepositRound->id,
                    'equb_membership_id' => $membership->id,
                ],
                [
                    'member_profile_id' => $membership->member_profile_id,
                    'amount_due' => $openDepositRound->amount_per_member,
                    'amount_paid' => 0.00,
                    'due_on' => $openDepositRound->due_on,
                    'grace_days' => 2,
                    'status' => DepositObligationStatus::Pending,
                    'is_exempt' => false,
                    'exemption_reason' => null,
                    'generated_at' => now(),
                ]
            );
        }

        // Open contribution period obligation + ensure period count covers total equivalent slots
        $cycle = $group->activeCycle;
        if ($cycle && $systemActor) {
            if ($cycle->contributionPeriods()->exists()) {
                $this->contributionService->ensurePeriodsCoverSlots($group, $cycle, $systemActor);
            }

            $openPeriod = ContributionPeriod::where('equb_cycle_id', $cycle->id)
                ->where('status', 'open')
                ->orderBy('sequence')
                ->first();

            if ($openPeriod) {
                $preferred = $membership->preferredContributionAmount();
                $base = (float) $openPeriod->amount_due_snapshot;
                $amountDue = $preferred > 0 ? $preferred : $base;
                $shareUnits = $base > 0 ? max(0.01, round($amountDue / $base, 2)) : 1.00;

                ContributionObligation::firstOrCreate(
                    [
                        'contribution_period_id' => $openPeriod->id,
                        'equb_membership_id' => $membership->id,
                    ],
                    [
                        'member_profile_id' => $membership->member_profile_id,
                        'amount_due' => $amountDue,
                        'share_units_snapshot' => $shareUnits,
                        'amount_paid' => 0.00,
                        'due_on' => $openPeriod->due_on,
                        'grace_days' => $openPeriod->grace_days_snapshot,
                        'status' => 'pending',
                        'is_late' => false,
                        'late_penalty_amount' => 0.00,
                        'generated_at' => now(),
                    ]
                );
            }
        }
    }

    /**
     * Organizer schedule control: adjust member payout order preferences or round dates.
     *
     * @param  array<int, array{membership_id: int, payout_order_number?: int|null}>  $memberOrders
     * @param  array<int, array{period_id: int, opens_on?: string, due_on?: string, closes_on?: string}>  $periodDates
     */
    public function updateSchedule(EqubGroup $group, array $memberOrders, array $periodDates, User $actor): void
    {
        DB::transaction(function () use ($group, $memberOrders, $periodDates) {
            foreach ($memberOrders as $item) {
                EqubMembership::where('equb_group_id', $group->id)
                    ->where('id', $item['membership_id'])
                    ->update(['payout_order_number' => $item['payout_order_number'] ?? null]);
            }

            foreach ($periodDates as $item) {
                $period = ContributionPeriod::where('equb_group_id', $group->id)
                    ->where('id', $item['period_id'])
                    ->where('status', '!=', 'closed')
                    ->first();

                if ($period) {
                    $period->update(array_filter([
                        'opens_on' => $item['opens_on'] ?? null,
                        'due_on' => $item['due_on'] ?? null,
                        'closes_on' => $item['closes_on'] ?? null,
                    ]));

                    if (! empty($item['due_on'])) {
                        $period->obligations()
                            ->where('status', 'pending')
                            ->update(['due_on' => $item['due_on']]);
                    }
                }
            }

            $this->auditService->log(
                event: 'group.schedule_updated',
                auditable: $group,
                after: [
                    'member_orders_updated' => count($memberOrders),
                    'periods_updated' => count($periodDates),
                ],
                equbGroupId: $group->id,
            );
        });
    }

    /**
     * Activate an Equb group (kept idempotent; groups now activate automatically on creation).
     */
    public function activateGroup(EqubGroup $group, User $actor): void
    {
        DB::transaction(function () use ($group, $actor) {
            if (! $group->activeRule) {
                throw ValidationException::withMessages([
                    'group' => 'Cannot activate a group without active rules.',
                ]);
            }

            $this->statusWorkflow->onGroupActivated($group);

            $cycle = $group->activeCycle;
            if ($cycle && $group->activeRule->initial_deposit_rounds === 0 && ! $cycle->contributionPeriods()->exists()) {
                $this->contributionService->generateContributionPeriods($group, $cycle, $actor);
            }

            $this->auditService->log(
                event: 'group.activated',
                auditable: $group,
                after: ['status' => $group->fresh()->status->value, 'activated_by' => $actor->id],
                equbGroupId: $group->id,
            );
        });
    }

    /**
     * Resolve and validate a member's share units against the active rule.
     */
    private function resolveShareUnits(EqubGroup $group, ?float $shareUnits): float
    {
        $rule = $group->activeRule;

        if (! $rule || ! $rule->share_based) {
            return $shareUnits !== null && $shareUnits > 0 ? round($shareUnits, 2) : 1.00;
        }

        $units = $shareUnits ?? 1.00;
        $min = (float) ($rule->min_share_units ?? 0.25);
        $max = (float) ($rule->max_share_units ?? 5.00);

        if ($units < $min || $units > $max) {
            throw ValidationException::withMessages([
                'share_units' => "Shares must be between {$min} and {$max} for this group.",
            ]);
        }

        if (abs($units * 4 - round($units * 4)) > 0.000001) {
            throw ValidationException::withMessages([
                'share_units' => 'Shares must be in increments of 0.25.',
            ]);
        }

        return round($units, 2);
    }

    protected function generateGroupCode(): string
    {
        $year = date('Y');
        $lastId = DB::table('equb_groups')->max('id') ?? 0;
        $nextId = $lastId + 1;

        return sprintf('EQB-%s-%03d', $year, $nextId);
    }

    protected function generateInviteCode(): string
    {
        do {
            $code = Str::upper(Str::random(8));
        } while (EqubGroup::where('invite_code', $code)->exists());

        return $code;
    }
}
