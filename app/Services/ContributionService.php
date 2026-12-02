<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Enums\ReceiptType;
use App\Enums\RotationMethod;
use App\Models\ContributionObligation;
use App\Models\ContributionPeriod;
use App\Models\EqubCycle;
use App\Models\EqubGroup;
use App\Models\EqubMembership;
use App\Models\Payment;
use App\Models\PaymentAllocation;
use App\Models\PaymentVerification;
use App\Models\Receipt;
use App\Models\User;
use App\Support\OverdueExpression;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ContributionService
{
    public function __construct(
        protected AuditService $auditService,
        protected FinancialLedgerService $ledgerService,
        protected StatusWorkflowService $statusWorkflow,
        protected LotteryService $lotteryService,
    ) {}

    public function generateContributionPeriods(EqubGroup $group, EqubCycle $cycle, User $actor): Collection
    {
        return DB::transaction(function () use ($group, $cycle, $actor) {
            $rule = $group->activeRule;
            $shareBased = (bool) ($rule?->share_based ?? false);
            $totalEquivalentUnits = $this->groupShareUnits($group);

            $periodsCount = max(
                (int) ceil($totalEquivalentUnits),
                (int) ($rule?->expected_members ?? 0),
                $group->activeMemberships()->count(),
                2
            );

            if ($rule?->expected_members && ! $shareBased && $totalEquivalentUnits <= (float) $rule->expected_members) {
                $periodsCount = max((int) $rule->expected_members, $group->activeMemberships()->count(), 2);
            }

            $cycle->update(['total_rounds' => $periodsCount]);

            $amountDue = $rule?->contribution_amount ?? 1000.00;
            $graceDays = $rule?->late_penalty_grace_days ?? 2;
            $roundLengthDays = $rule?->roundLengthDays() ?? 30;

            $startDate = $cycle->activated_on ? Carbon::parse($cycle->activated_on) : now();
            $potAmount = round((float) $amountDue * $totalEquivalentUnits, 2);

            $createdPeriods = new Collection;

            for ($seq = 1; $seq <= $periodsCount; $seq++) {
                $intervalDays = $seq * $roundLengthDays;

                $opensOn = $startDate->copy()->addDays($intervalDays - min(7, $roundLengthDays))->toDateString();
                $dueOn = $startDate->copy()->addDays($intervalDays)->toDateString();
                $closesOn = $startDate->copy()->addDays($intervalDays + 3)->toDateString();

                $period = ContributionPeriod::firstOrCreate(
                    [
                        'equb_group_id' => $group->id,
                        'sequence' => $seq,
                    ],
                    [
                        'equb_cycle_id' => $cycle->id,
                        'label' => "Contribution Round {$seq}",
                        'opens_on' => $opensOn,
                        'due_on' => $dueOn,
                        'closes_on' => $closesOn,
                        'status' => $seq === 1 ? 'open' : 'pending',
                        'amount_due_snapshot' => $amountDue,
                        'total_share_units_snapshot' => $totalEquivalentUnits,
                        'pot_amount_snapshot' => $potAmount,
                        'grace_days_snapshot' => $graceDays,
                        'generated_at' => now(),
                    ]
                );

                $createdPeriods->push($period);
            }

            // Automatically generate obligations for the open period if members already exist
            $openPeriod = $createdPeriods->firstWhere('status', 'open');
            if ($openPeriod && $group->activeMemberships()->count() > 0) {
                $this->generateMemberObligations($openPeriod, $actor);
            }

            $this->auditService->log(
                event: 'contribution_periods.generated',
                auditable: $cycle,
                before: [],
                after: ['count' => $createdPeriods->count()],
                equbGroupId: $group->id
            );

            return $createdPeriods;
        });
    }

    /**
     * Ensure at least as many contribution periods exist as required by total equivalent slots.
     */
    public function ensurePeriodsCoverSlots(EqubGroup $group, EqubCycle $cycle, User $actor): void
    {
        $rule = $group->activeRule;
        $totalEquivalentUnits = $this->groupShareUnits($group);
        $needed = max(
            (int) ceil($totalEquivalentUnits),
            (int) ($rule?->expected_members ?? 0),
            $group->activeMemberships()->count(),
            2
        );

        $existingMax = (int) ($cycle->contributionPeriods()->max('sequence') ?? 0);
        if ($existingMax === 0) {
            $this->generateContributionPeriods($group, $cycle, $actor);

            return;
        }

        if ($needed <= $existingMax) {
            return;
        }

        $roundLengthDays = $rule?->roundLengthDays() ?? 30;
        $startDate = $cycle->activated_on ? Carbon::parse($cycle->activated_on) : now();
        $amountDue = $rule?->contribution_amount ?? 1000.00;
        $graceDays = $rule?->late_penalty_grace_days ?? 2;
        $potAmount = round((float) $amountDue * $totalEquivalentUnits, 2);

        for ($seq = $existingMax + 1; $seq <= $needed; $seq++) {
            $intervalDays = $seq * $roundLengthDays;
            ContributionPeriod::firstOrCreate(
                ['equb_group_id' => $group->id, 'sequence' => $seq],
                [
                    'equb_cycle_id' => $cycle->id,
                    'label' => "Contribution Round {$seq}",
                    'opens_on' => $startDate->copy()->addDays($intervalDays - min(7, $roundLengthDays))->toDateString(),
                    'due_on' => $startDate->copy()->addDays($intervalDays)->toDateString(),
                    'closes_on' => $startDate->copy()->addDays($intervalDays + 3)->toDateString(),
                    'status' => 'pending',
                    'amount_due_snapshot' => $amountDue,
                    'total_share_units_snapshot' => $totalEquivalentUnits,
                    'pot_amount_snapshot' => $potAmount,
                    'grace_days_snapshot' => $graceDays,
                    'generated_at' => now(),
                ]
            );
        }

        $cycle->update(['total_rounds' => $needed]);
    }

    public function generateMemberObligations(ContributionPeriod $period, User $actor): Collection
    {
        return DB::transaction(function () use ($period) {
            $group = $period->group;
            $memberships = $group->activeMemberships()->with(['memberProfile', 'group.activeRule'])->get();

            $totalShareUnits = $this->groupShareUnits($group);
            $period->update([
                'total_share_units_snapshot' => $totalShareUnits,
                'pot_amount_snapshot' => round((float) $period->amount_due_snapshot * $totalShareUnits, 2),
            ]);

            $obligations = new Collection;

            foreach ($memberships as $membership) {
                $preferredAmount = $membership->preferredContributionAmount();
                $amountDue = $preferredAmount > 0 ? $preferredAmount : (float) $period->amount_due_snapshot;
                $baseAmount = (float) $period->amount_due_snapshot;
                $shareUnits = $baseAmount > 0 ? round($amountDue / $baseAmount, 2) : 1.00;

                $obligation = ContributionObligation::firstOrCreate(
                    [
                        'contribution_period_id' => $period->id,
                        'equb_membership_id' => $membership->id,
                    ],
                    [
                        'member_profile_id' => $membership->member_profile_id,
                        'amount_due' => $amountDue,
                        'share_units_snapshot' => max(0.01, $shareUnits),
                        'amount_paid' => 0.00,
                        'due_on' => $period->due_on,
                        'grace_days' => $period->grace_days_snapshot,
                        'status' => 'pending',
                        'is_late' => false,
                        'late_penalty_amount' => 0.00,
                        'generated_at' => now(),
                    ]
                );

                $obligations->push($obligation);
            }

            $this->auditService->log(
                event: 'contribution_obligations.generated',
                auditable: $period,
                before: [],
                after: ['period_id' => $period->id, 'count' => $obligations->count()],
                equbGroupId: $period->equb_group_id
            );

            return $obligations;
        });
    }

    /**
     * Sum equivalent full-contribution units across all active memberships.
     */
    private function groupShareUnits(EqubGroup $group): float
    {
        $rule = $group->activeRule;
        $baseAmount = (float) ($rule?->contribution_amount ?? 0);
        $memberships = $group->activeMemberships()->with('group.activeRule')->get();

        if ($memberships->isEmpty()) {
            return (float) ($rule?->expected_members ?? 1);
        }

        if ($baseAmount <= 0) {
            return (float) $memberships->count();
        }

        $total = (float) $memberships->sum(
            fn (EqubMembership $membership) => $membership->preferredContributionAmount() / $baseAmount
        );

        return $total > 0 ? round($total, 2) : (float) $memberships->count();
    }

    /**
     * Record a member's contribution for the round with any preferred positive
     * amount (less than, equal to, or greater than the base round amount).
     * Automatically verifies, issues receipt, posts to ledger, and continues
     * the lottery workflow if all active members in the round have contributed.
     */
    public function recordContributionPayment(ContributionObligation $obligation, array $data, User $submitter): Payment
    {
        return DB::transaction(function () use ($obligation, $data, $submitter) {
            $period = $obligation->period;
            $group = $period->group;
            $amount = round((float) ($data['amount'] ?? $obligation->amount_due), 2);

            if ($amount <= 0) {
                throw ValidationException::withMessages([
                    'amount' => ['Contribution amount must be greater than zero.'],
                ]);
            }

            $payment = Payment::create([
                'equb_group_id' => $period->equb_group_id,
                'equb_cycle_id' => $period->equb_cycle_id,
                'equb_membership_id' => $obligation->equb_membership_id,
                'member_profile_id' => $obligation->member_profile_id,
                'submitted_by_user_id' => $submitter->id,
                'payment_type' => PaymentType::Contribution,
                'amount' => number_format($amount, 2, '.', ''),
                'currency' => 'ETB',
                'method' => $data['method'] ?? PaymentMethod::BankTransfer,
                'reference' => $data['reference'] ?? null,
                'paid_on' => $data['paid_on'] ?? now()->toDateString(),
                'status' => PaymentStatus::Verified,
                'verified_at' => now(),
                'verified_by' => $submitter->id,
                'idempotency_key' => 'cnt-'.$obligation->id.'-'.Str::uuid(),
                'evidence_file_path' => $data['evidence_file_path'] ?? null,
                'notes' => $data['notes'] ?? null,
            ]);

            PaymentAllocation::create([
                'payment_id' => $payment->id,
                'contribution_obligation_id' => $obligation->id,
                'amount' => number_format($amount, 2, '.', ''),
            ]);

            PaymentVerification::create([
                'payment_id' => $payment->id,
                'decision' => 'verified',
                'amount_verified' => number_format($amount, 2, '.', ''),
                'verifier_user_id' => $submitter->id,
                'decided_at' => now(),
                'reason' => 'Automatically confirmed on contribution',
            ]);

            $totalPaidForObligation = round((float) PaymentAllocation::where('contribution_obligation_id', $obligation->id)
                ->whereHas('payment', fn ($q) => $q->where('status', PaymentStatus::Verified->value))
                ->sum('amount'), 2);

            $obligation->update([
                'status' => 'verified',
                'amount_paid' => number_format($totalPaidForObligation, 2, '.', ''),
            ]);

            // Issue receipt automatically
            $year = date('Y');
            $count = Receipt::whereYear('created_at', $year)->count() + 1;
            Receipt::create([
                'receipt_number' => sprintf('REC-%s-%06d', $year, $count),
                'receipt_type' => ReceiptType::Payment,
                'receiptable_type' => Payment::class,
                'receiptable_id' => $payment->id,
                'equb_group_id' => $payment->equb_group_id,
                'member_profile_id' => $payment->member_profile_id,
                'amount' => $payment->amount,
                'currency' => $payment->currency,
                'issued_at' => now(),
                'issued_by_user_id' => $submitter->id,
                'notes' => "Receipt for Contribution ({$period->label}) - Ref: {$payment->reference}",
            ]);

            // Post double-entry journal entry automatically
            $this->ledgerService->postContribution($payment, $submitter);

            $this->auditService->log(
                event: 'contribution_payment.recorded_and_verified',
                auditable: $payment,
                before: [],
                after: ['amount' => $amount, 'obligation_id' => $obligation->id],
                equbGroupId: $period->equb_group_id
            );

            $this->statusWorkflow->onPaymentVerified($payment, $submitter->id);

            // Automatically continue the lottery workflow when all active members
            // have contributed in this open period.
            $this->autoContinueLotteryWorkflow($group, $period, $submitter);

            return $payment->fresh();
        });
    }

    /**
     * Kept for backward compatibility; payments are now verified automatically on submission.
     */
    public function verifyContributionPayment(Payment $payment, User $verifier, string $decision, ?string $reason = null): Payment
    {
        if ($payment->status === PaymentStatus::Verified) {
            return $payment;
        }

        return DB::transaction(function () use ($payment, $verifier, $decision, $reason) {
            if ($decision === 'verified') {
                $payment->update([
                    'status' => PaymentStatus::Verified,
                    'verified_at' => now(),
                    'verified_by' => $verifier->id,
                ]);

                PaymentVerification::create([
                    'payment_id' => $payment->id,
                    'decision' => 'verified',
                    'amount_verified' => $payment->amount,
                    'verifier_user_id' => $verifier->id,
                    'decided_at' => now(),
                    'reason' => $reason,
                ]);

                $this->ledgerService->postContribution($payment, $verifier);
                $this->statusWorkflow->onPaymentVerified($payment, $verifier->id);
            } else {
                $payment->update(['status' => PaymentStatus::Rejected]);

                PaymentVerification::create([
                    'payment_id' => $payment->id,
                    'decision' => 'rejected',
                    'amount_verified' => 0.00,
                    'verifier_user_id' => $verifier->id,
                    'decided_at' => now(),
                    'reason' => $reason ?? 'Payment rejected.',
                ]);

                foreach ($payment->allocations as $alloc) {
                    if ($alloc->contribution_obligation_id) {
                        ContributionObligation::where('id', $alloc->contribution_obligation_id)
                            ->update(['status' => 'pending', 'amount_paid' => 0.00]);
                    }
                }
            }

            return $payment->fresh();
        });
    }

    private function autoContinueLotteryWorkflow(EqubGroup $group, ContributionPeriod $period, User $actor): void
    {
        $period->refresh();
        if ($period->status !== 'open') {
            return;
        }

        $cycle = $period->cycle ?? $group->activeCycle;
        if (! $cycle) {
            return;
        }

        $activeMembersCount = $group->activeMemberships()->count();
        if ($activeMembersCount < 2) {
            return;
        }

        $activeMembershipIds = $group->activeMemberships()->pluck('id');
        $verifiedCount = ContributionObligation::where('contribution_period_id', $period->id)
            ->whereIn('equb_membership_id', $activeMembershipIds)
            ->where('status', 'verified')
            ->count();

        if ($verifiedCount < $activeMembersCount) {
            return;
        }

        if ($group->activeRule?->rotation_method === RotationMethod::Lottery) {
            $this->lotteryService->processRoundAfterContributions($group, $cycle, $period, $actor);
        }
    }

    /**
     * Automatic Member Status Classification:
     *   BLUE  — member has matched their winnings to their cycle commitment (or received payout with no remaining entitlement).
     *   GREEN — current open contribution period is paid/verified, and member is still eligible for lottery/end payout.
     *   RED   — current obligation is unpaid/pending/overdue.
     *   N/A   — deposit stage or no open period.
     */
    public function classifyMemberStatus(EqubMembership $membership, ?EqubCycle $cycle = null): array
    {
        $activeCycle = $cycle ?? $membership->group?->activeCycle;
        $hasOverdue = $this->memberHasAnyOverdueObligation($membership, $activeCycle);

        $totalRounds = $activeCycle && $membership->group
            ? $this->lotteryService->totalRoundsForCycle($membership->group, $activeCycle)
            : 1;

        $hasMatchedAllWinnings = $activeCycle
            && $membership->hasReceivedPayout($activeCycle->id)
            && $membership->remainingWinningEntitlement($activeCycle->id, $totalRounds) <= 0.005;

        if ($hasMatchedAllWinnings) {
            return [
                'color' => 'blue',
                'is_overdue' => $hasOverdue,
                'label' => $hasOverdue
                    ? 'Winnings Matched — Remaining Round Due'
                    : 'Winnings Matched — Paying Until Cycle End',
                'badge' => $hasOverdue ? 'BLUE + OVERDUE' : 'BLUE',
            ];
        }

        if (! $activeCycle || $activeCycle->status->value === 'deposit_stage') {
            return [
                'color' => 'neutral',
                'is_overdue' => false,
                'label' => 'Deposit Stage',
                'badge' => 'N/A',
            ];
        }

        $currentPeriod = ContributionPeriod::where('equb_cycle_id', $activeCycle->id)
            ->where('status', 'open')
            ->orderByDesc('sequence')
            ->first();

        if (! $currentPeriod) {
            return [
                'color' => 'neutral',
                'is_overdue' => $hasOverdue,
                'label' => $hasOverdue ? 'No Active Round — Overdue Warning' : 'No Active Round',
                'badge' => $hasOverdue ? 'OVERDUE' : 'N/A',
            ];
        }

        $obligation = ContributionObligation::where('contribution_period_id', $currentPeriod->id)
            ->where('equb_membership_id', $membership->id)
            ->first();

        if (! $obligation) {
            return [
                'color' => 'red',
                'is_overdue' => $hasOverdue,
                'label' => 'Contribution Pending',
                'badge' => 'RED',
            ];
        }

        if ($obligation->status === 'verified') {
            $baseAmount = (float) ($membership->group?->activeRule?->contribution_amount ?? 0);
            $isFractional = $baseAmount > 0 && ((float) $obligation->amount_paid + 0.005 < $baseAmount);

            return [
                'color' => 'green',
                'is_overdue' => $hasOverdue,
                'label' => $isFractional
                    ? 'Contributed (Partial) — Takes Equb at End'
                    : 'Contributed (Full) — Lottery Eligible',
                'badge' => $hasOverdue ? 'GREEN + OVERDUE' : 'GREEN',
            ];
        }

        return [
            'color' => 'red',
            'is_overdue' => $hasOverdue || $obligation->isOverdue(),
            'label' => $obligation->isOverdue()
                ? 'Overdue — Contribution Pending'
                : 'Contribution Pending',
            'badge' => ($hasOverdue || $obligation->isOverdue()) ? 'RED + OVERDUE' : 'RED',
        ];
    }

    private function memberHasAnyOverdueObligation(EqubMembership $membership, ?EqubCycle $cycle): bool
    {
        return ContributionObligation::where('equb_membership_id', $membership->id)
            ->when($cycle, fn ($q) => $q->whereHas('period', fn ($q2) => $q2->where('equb_cycle_id', $cycle->id)))
            ->whereNotIn('status', ['verified', 'exempt'])
            ->whereRaw(OverdueExpression::dueDatePlusGraceDaysHasPassed())
            ->exists();
    }

    public function getGroupStatusBoard(EqubGroup $group): array
    {
        $activeCycle = $group->activeCycle;
        $memberships = $group->activeMemberships()->with(['memberProfile', 'group.activeRule', 'payouts'])->get();

        $greenCount = 0;
        $redCount = 0;
        $blueCount = 0;
        $neutralCount = 0;
        $overdueCount = 0;
        $membersData = [];

        foreach ($memberships as $m) {
            $classification = $this->classifyMemberStatus($m, $activeCycle);

            match ($classification['color']) {
                'green' => $greenCount++,
                'red' => $redCount++,
                'blue' => $blueCount++,
                default => $neutralCount++,
            };

            if ($classification['is_overdue']) {
                $overdueCount++;
            }

            $membersData[] = [
                'membership_id' => $m->id,
                'member_profile_id' => $m->member_profile_id,
                'full_name' => $m->memberProfile?->full_name ?? "Member #{$m->membership_number}",
                'membership_number' => $m->membership_number,
                'role' => $m->role->value,
                'color' => $classification['color'],
                'is_overdue' => $classification['is_overdue'],
                'label' => $classification['label'],
                'badge' => $classification['badge'],
            ];
        }

        return [
            'green' => $greenCount,
            'red' => $redCount,
            'blue' => $blueCount,
            'neutral' => $neutralCount,
            'overdue' => $overdueCount,
            'total_active' => $memberships->count(),
            'members' => $membersData,
        ];
    }
}
