<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\PayoutStatus;
use App\Models\ContributionObligation;
use App\Models\ContributionPeriod;
use App\Models\EqubCycle;
use App\Models\EqubGroup;
use App\Models\EqubMembership;
use App\Models\LotteryDraw;
use App\Models\LotteryDrawParticipant;
use App\Models\Payment;
use App\Models\Payout;
use App\Models\User;
use App\Support\OverdueExpression;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * LotteryService — implements real-world Equb lottery & fairness rules:
 *
 * 1. Priority is given to members who contribute at least the full standard
 *    round contribution amount (>= rule.contribution_amount).
 * 2. Fractional contributors (e.g. 1/4 or 1/2 of the standard amount) do NOT
 *    enter the lottery while full-amount contributors still have unmatched
 *    entitlements; they take their Equb at the end.
 * 3. A member who enters for multiple slots (e.g. 80,000 when fixed amount is
 *    40,000) stays in the lottery until their total winnings match their total
 *    cycle contribution commitment. Once matched, they are excluded from
 *    future lottery draws, but must continue paying until the end of the cycle.
 * 4. Every member's total winnings match their total contributions (0 birr lost).
 */
final class LotteryService
{
    public function __construct(
        protected AuditService $auditService
    ) {}

    // -------------------------------------------------------------------------
    // Public API
    // -------------------------------------------------------------------------

    /**
     * Determine which members are eligible for the next lottery draw.
     */
    public function getEligibleParticipants(EqubGroup $group, EqubCycle $cycle): Collection
    {
        $memberships = $group->activeMemberships()
            ->with(['memberProfile', 'payouts', 'group.activeRule'])
            ->get();

        $totalRounds = $this->totalRoundsForCycle($group, $cycle);
        $baseAmount = (float) ($group->activeRule?->contribution_amount ?? 0);
        $currentPeriod = $this->currentContributionPeriod($cycle);

        // First filter: active, paid current contribution (if open period exists),
        // no overdue obligations, and still has remaining winning entitlement.
        $baseEligible = $memberships->filter(function (EqubMembership $membership) use ($cycle, $totalRounds, $currentPeriod) {
            if ($membership->remainingWinningEntitlement($cycle->id, $totalRounds) <= 0.005) {
                return false;
            }

            if ($this->memberHasOverdueObligation($membership, $cycle)) {
                return false;
            }

            return $this->memberHasCurrentContributionVerified($membership, $cycle, $currentPeriod);
        })->values();

        if ($baseEligible->isEmpty() || $baseAmount <= 0) {
            return $baseEligible;
        }

        // Real-world priority: full-amount (>= baseAmount) contributors go first;
        // fractional (1/4, 1/2, < baseAmount) contributors wait until the end.
        $fullContributors = $baseEligible->filter(
            fn (EqubMembership $m) => $this->isFullContributor($m, $baseAmount, $currentPeriod)
        )->values();

        if ($fullContributors->isNotEmpty()) {
            return $fullContributors;
        }

        return $baseEligible;
    }

    /**
     * Conduct a lottery draw for the given payout sequence position.
     */
    public function conductDraw(
        EqubGroup $group,
        EqubCycle $cycle,
        int $payoutSequence,
        User $conductor,
        string $method = 'random_server',
        ?string $witnessedByName = null,
        ?string $witnessedByRole = null,
        ?string $notes = null,
        bool $allowRerun = false,
        ?int $excludeMembershipId = null,
    ): LotteryDraw {
        $existing = LotteryDraw::where('equb_cycle_id', $cycle->id)
            ->where('payout_sequence', $payoutSequence)
            ->first();

        if ($existing && $existing->isConfirmed() && ! $allowRerun) {
            throw ValidationException::withMessages([
                'draw' => [
                    "Lottery draw for payout slot #{$payoutSequence} already has a confirmed winner. "
                    .'Results cannot be replaced (business rule: lottery results must not be silently changed).',
                ],
            ]);
        }

        return DB::transaction(function () use (
            $group, $cycle, $payoutSequence, $conductor, $method,
            $witnessedByName, $witnessedByRole, $notes, $allowRerun, $excludeMembershipId
        ) {
            $eligibleMemberships = $this->getEligibleParticipants($group, $cycle);

            if ($allowRerun && $excludeMembershipId) {
                $eligibleMemberships = $eligibleMemberships->reject(
                    fn (EqubMembership $m) => $m->id === $excludeMembershipId
                )->values();
            }

            if ($eligibleMemberships->isEmpty()) {
                throw ValidationException::withMessages([
                    'draw' => ['No eligible members found for this lottery draw. All members may have already matched their winnings or have pending contributions.'],
                ]);
            }

            $seed = bin2hex(random_bytes(32));
            $baseAmount = (float) ($group->activeRule?->contribution_amount ?? 0);
            $totalRounds = $this->totalRoundsForCycle($group, $cycle);
            $currentPeriod = $this->currentContributionPeriod($cycle);

            // Weight by effective round units (e.g. 80,000 / 40,000 = 2.0 weight),
            // capped/adjusted cleanly so higher contributors have fair proportional tickets.
            $weights = $eligibleMemberships->mapWithKeys(function (EqubMembership $m) use ($baseAmount, $currentPeriod) {
                $paidOrPreferred = $this->effectiveRoundContribution($m, $currentPeriod);
                $weight = $baseAmount > 0
                    ? max(0.01, round($paidOrPreferred / $baseAmount, 4))
                    : max(0.01, (float) ($m->share_units ?: 1.0));

                return [$m->id => $weight];
            });

            $totalWeight = round((float) $weights->sum(), 4);
            $ticket = $this->drawTicket($seed, $totalWeight);

            $winner = $eligibleMemberships->first();
            $cumulative = 0.0;
            foreach ($eligibleMemberships as $membership) {
                $cumulative += (float) $weights[$membership->id];
                if ($ticket < $cumulative) {
                    $winner = $membership;
                    break;
                }
            }

            $poolAmount = $this->poolAmountFor($group, $cycle);

            $evidence = [
                'algorithm' => 'PHP random_bytes(32) seed + SHA-256 weighted priority draw',
                'seed' => $seed,
                'eligible_count' => $eligibleMemberships->count(),
                'eligible_ids' => $eligibleMemberships->pluck('id')->toArray(),
                'weights' => $weights->all(),
                'total_weight' => $totalWeight,
                'ticket' => $ticket,
                'winning_id' => $winner->id,
                'winning_share_units' => (float) ($weights[$winner->id] ?? 1.0),
                'winning_remaining_entitlement' => $winner->remainingWinningEntitlement($cycle->id, $totalRounds),
                'pool_amount' => $poolAmount,
                'conducted_at' => now()->toIso8601String(),
                'conducted_by_user' => $conductor->id,
                'php_version' => PHP_VERSION,
            ];

            $resultHash = hash('sha256', json_encode([
                'cycle_id' => $cycle->id,
                'sequence' => $payoutSequence,
                'winning_id' => $winner->id,
                'weights' => $weights->all(),
                'total_weight' => $totalWeight,
                'ticket' => $ticket,
                'conducted_at' => $evidence['conducted_at'],
                'seed' => $seed,
            ]));

            $draw = LotteryDraw::updateOrCreate(
                [
                    'equb_cycle_id' => $cycle->id,
                    'payout_sequence' => $payoutSequence,
                ],
                [
                    'equb_group_id' => $group->id,
                    'status' => 'winner_confirmed',
                    'winning_membership_id' => $winner->id,
                    'eligible_participants' => $eligibleMemberships->pluck('id')->toArray(),
                    'eligible_count' => $eligibleMemberships->count(),
                    'total_weight' => $totalWeight,
                    'pool_amount_snapshot' => $poolAmount,
                    'draw_method' => $method,
                    'random_seed' => $seed,
                    'draw_evidence' => $evidence,
                    'conducted_by' => $conductor->id,
                    'conducted_at' => now(),
                    'witnessed_by_name' => $witnessedByName,
                    'witnessed_by_role' => $witnessedByRole,
                    'notes' => $notes,
                    'result_hash' => $resultHash,
                ]
            );

            $this->recordAllParticipants($draw, $group, $cycle, $eligibleMemberships, $baseAmount, $totalRounds, $currentPeriod);

            $this->auditService->log(
                event: 'lottery_draw.conducted',
                auditable: $draw,
                before: [],
                after: [
                    'payout_sequence' => $payoutSequence,
                    'winning_membership_id' => $winner->id,
                    'eligible_count' => $eligibleMemberships->count(),
                    'result_hash' => $resultHash,
                ],
                equbGroupId: $group->id
            );

            return $draw->load(['winningMembership.memberProfile', 'participants']);
        });
    }

    /**
     * Assign the lottery winner to a payout slot (approved and ready for disbursement).
     * Never awards more than the winner's remaining cycle contribution commitment.
     */
    public function assignWinnerToPayout(LotteryDraw $draw, User $actor): Payout
    {
        if (! $draw->isConfirmed()) {
            throw ValidationException::withMessages([
                'draw' => ['The lottery draw must be winner_confirmed before assigning the payout.'],
            ]);
        }

        return DB::transaction(function () use ($draw, $actor) {
            $group = $draw->group;
            $cycle = $draw->cycle;
            $winner = $draw->winningMembership;
            $rule = $group->activeRule;

            $totalRounds = $this->totalRoundsForCycle($group, $cycle);
            $standardPot = $this->poolAmountFor($group, $cycle);
            $remainingEntitlement = $winner->remainingWinningEntitlement($cycle->id, $totalRounds);

            // Cap at the winner's remaining entitlement so no one ever wins more than they contribute.
            $payoutAmount = $remainingEntitlement > 0
                ? round(min($standardPot, $remainingEntitlement), 2)
                : $standardPot;

            $totalShareUnits = $this->totalEquivalentUnits($group);
            $winnerUnits = $rule?->contribution_amount > 0
                ? round($winner->preferredContributionAmount() / (float) $rule->contribution_amount, 2)
                : (float) ($winner->share_units ?: 1.0);

            $existingPayout = Payout::where('lottery_draw_id', $draw->id)->first();
            $payoutSequence = $existingPayout?->payout_sequence
                ?? max((int) $draw->payout_sequence, ((int) $group->payouts()->max('payout_sequence')) + 1);

            if ($existingPayout) {
                $existingPayout->update([
                    'equb_membership_id' => $winner->id,
                    'member_profile_id' => $winner->member_profile_id,
                    'amount' => $payoutAmount,
                    'share_units' => $winnerUnits,
                    'total_share_units_snapshot' => $totalShareUnits,
                    'pot_amount_snapshot' => $standardPot,
                    'payout_basis' => $rule?->share_based ? 'share_proportional' : 'contribution_matched',
                    'settlement_type' => 'lottery',
                    'status' => PayoutStatus::Approved,
                    'approved_by' => $actor->id,
                    'approved_at' => now(),
                ]);
                $payout = $existingPayout->fresh();
            } else {
                // Ensure unique payout_sequence if a direct sequence already exists in the group
                if (Payout::where('equb_group_id', $group->id)->where('payout_sequence', $draw->payout_sequence)->exists()) {
                    $payoutSequence = ((int) $group->payouts()->max('payout_sequence')) + 1;
                } else {
                    $payoutSequence = $draw->payout_sequence;
                }

                $payout = Payout::create([
                    'equb_group_id' => $group->id,
                    'equb_cycle_id' => $cycle->id,
                    'lottery_draw_id' => $draw->id,
                    'equb_membership_id' => $winner->id,
                    'member_profile_id' => $winner->member_profile_id,
                    'payout_sequence' => $payoutSequence,
                    'round_sequence' => $draw->payout_sequence,
                    'amount' => $payoutAmount,
                    'share_units' => $winnerUnits,
                    'total_share_units_snapshot' => $totalShareUnits,
                    'pot_amount_snapshot' => $standardPot,
                    'payout_basis' => $rule?->share_based ? 'share_proportional' : 'contribution_matched',
                    'settlement_type' => 'lottery',
                    'currency' => 'ETB',
                    'status' => PayoutStatus::Approved,
                    'scheduled_on' => now()->toDateString(),
                    'approved_by' => $actor->id,
                    'approved_at' => now(),
                ]);
            }

            $this->auditService->log(
                event: 'lottery_draw.payout_assigned',
                auditable: $payout,
                before: [],
                after: [
                    'lottery_draw_id' => $draw->id,
                    'membership_id' => $winner->id,
                    'amount' => $payoutAmount,
                ],
                equbGroupId: $group->id
            );

            return $payout;
        });
    }

    /**
     * Automatically continue the lottery workflow after all active members
     * have contributed in the given contribution period.
     *
     * - While full-amount contributors remain eligible, runs the lottery draw
     *   for this round, assigns the winner's payout, closes this period, and
     *   opens the next period.
     * - When at the end (no full contributors remain or final round reached),
     *   settles fractional (1/4, 1/2) contributors and any unmatched positive
     *   contribution balances so every member's winning matches their contribution.
     *
     * @return array{draw: LotteryDraw|null, payouts: Collection<int, Payout>}
     */
    public function processRoundAfterContributions(
        EqubGroup $group,
        EqubCycle $cycle,
        ContributionPeriod $period,
        User $actor
    ): array {
        return DB::transaction(function () use ($group, $cycle, $period, $actor) {
            $payouts = new Collection;
            $draw = LotteryDraw::where('equb_cycle_id', $cycle->id)
                ->where('payout_sequence', $period->sequence)
                ->first();

            $totalRounds = $this->totalRoundsForCycle($group, $cycle);
            $isFinalRound = $period->sequence >= $totalRounds;
            $baseAmount = (float) ($group->activeRule?->contribution_amount ?? 0);

            $memberships = $group->activeMemberships()
                ->with(['memberProfile', 'payouts', 'group.activeRule'])
                ->get();

            $hasFullUnmatched = $memberships->contains(function (EqubMembership $m) use ($cycle, $totalRounds, $baseAmount, $period) {
                return $m->remainingWinningEntitlement($cycle->id, $totalRounds) > 0.005
                    && $this->isFullContributor($m, $baseAmount, $period)
                    && ! $this->memberHasOverdueObligation($m, $cycle);
            });

            if ($isFinalRound || ! $hasFullUnmatched) {
                // End-of-cycle settlement for fractional contributors (1/4, 1/2)
                // and anyone with remaining unmatched contributions.
                if (! $isFinalRound && ! $draw) {
                    $eligible = $this->getEligibleParticipants($group, $cycle);
                    if ($eligible->isNotEmpty()) {
                        $draw = $this->conductDraw($group, $cycle, (int) $period->sequence, $actor, notes: 'Automatic round draw');
                        $payouts->push($this->assignWinnerToPayout($draw, $actor));
                    }
                } else {
                    $settled = $this->settleRemainingCycleBalances($group, $cycle, (int) $period->sequence, $actor);
                    $payouts = $payouts->merge($settled);
                }
            } elseif (! $draw) {
                $eligible = $this->getEligibleParticipants($group, $cycle);
                if ($eligible->isNotEmpty()) {
                    $draw = $this->conductDraw($group, $cycle, (int) $period->sequence, $actor, notes: 'Automatic round draw');
                    $payouts->push($this->assignWinnerToPayout($draw, $actor));
                }
            }

            // Close the completed period and open the next period if one exists
            $period->update(['status' => 'closed']);

            $nextPeriod = ContributionPeriod::where('equb_cycle_id', $cycle->id)
                ->where('sequence', '>', $period->sequence)
                ->orderBy('sequence')
                ->first();

            if ($nextPeriod && $nextPeriod->status === 'pending') {
                $nextPeriod->update(['status' => 'open']);
                app(ContributionService::class)->generateMemberObligations($nextPeriod, $actor);
            }

            return [
                'draw' => $draw,
                'payouts' => $payouts,
            ];
        });
    }

    /**
     * Settle exact remaining balances (total_contributed - total_won) for all
     * members who still have positive unmatched contributions at the end.
     * Guarantees 0 birr lost.
     *
     * @return Collection<int, Payout>
     */
    public function settleRemainingCycleBalances(
        EqubGroup $group,
        EqubCycle $cycle,
        int $roundSequence,
        User $actor
    ): Collection {
        return DB::transaction(function () use ($group, $cycle, $roundSequence, $actor) {
            $memberships = $group->activeMemberships()
                ->with(['memberProfile', 'payouts', 'group.activeRule'])
                ->get();

            $availablePool = $this->availableCyclePool($cycle);
            $payouts = new Collection;
            $nextSeq = ((int) $group->payouts()->max('payout_sequence')) + 1;
            $baseAmount = (float) ($group->activeRule?->contribution_amount ?? 0);

            foreach ($memberships as $membership) {
                if ($availablePool <= 0.005) {
                    break;
                }

                $contributed = $membership->totalVerifiedContributionsInCycle($cycle->id);
                $won = $membership->totalPayoutsAssignedInCycle($cycle->id);
                $owed = round($contributed - $won, 2);

                if ($owed <= 0.005) {
                    continue;
                }

                $payoutAmount = round(min($owed, $availablePool), 2);
                if ($payoutAmount <= 0.005) {
                    continue;
                }

                $availablePool = round($availablePool - $payoutAmount, 2);
                $units = $baseAmount > 0 ? round($membership->preferredContributionAmount() / $baseAmount, 2) : 1.00;

                $payout = Payout::create([
                    'equb_group_id' => $group->id,
                    'equb_cycle_id' => $cycle->id,
                    'equb_membership_id' => $membership->id,
                    'member_profile_id' => $membership->member_profile_id,
                    'payout_sequence' => $nextSeq++,
                    'round_sequence' => $roundSequence,
                    'amount' => $payoutAmount,
                    'share_units' => max(0.01, $units),
                    'payout_basis' => 'contribution_matched',
                    'settlement_type' => 'end_settlement',
                    'currency' => 'ETB',
                    'status' => PayoutStatus::Approved,
                    'scheduled_on' => now()->toDateString(),
                    'approved_by' => $actor->id,
                    'approved_at' => now(),
                    'notes' => "End-of-cycle settlement matching contributions ({$contributed} ETB)",
                ]);

                $payouts->push($payout);

                $this->auditService->log(
                    event: 'payout.end_settlement_created',
                    auditable: $payout,
                    after: [
                        'membership_id' => $membership->id,
                        'amount' => $payoutAmount,
                        'round_sequence' => $roundSequence,
                    ],
                    equbGroupId: $group->id,
                );
            }

            return $payouts;
        });
    }

    /**
     * Return all draws for a cycle, with participant and winner details.
     */
    public function getDrawsForCycle(EqubCycle $cycle): Collection
    {
        return LotteryDraw::where('equb_cycle_id', $cycle->id)
            ->with(['winningMembership.memberProfile', 'conductedBy', 'participants.membership.memberProfile'])
            ->orderBy('payout_sequence')
            ->get();
    }

    // -------------------------------------------------------------------------
    // Eligibility & pool helpers
    // -------------------------------------------------------------------------

    public function totalRoundsForCycle(EqubGroup $group, EqubCycle $cycle): int
    {
        if ($cycle->total_rounds && $cycle->total_rounds > 0) {
            return (int) $cycle->total_rounds;
        }

        $periodCount = $cycle->contributionPeriods()->count();
        if ($periodCount > 0) {
            return $periodCount;
        }

        return max(
            (int) ceil($this->totalEquivalentUnits($group)),
            (int) ($group->activeRule?->expected_members ?? 0),
            $group->activeMemberships()->count(),
            1
        );
    }

    public function totalEquivalentUnits(EqubGroup $group): float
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
            fn (EqubMembership $m) => $m->preferredContributionAmount() / $baseAmount
        );

        return $total > 0 ? round($total, 2) : (float) $memberships->count();
    }

    public function availableCyclePool(EqubCycle $cycle): float
    {
        $totalContributed = (float) Payment::where('equb_cycle_id', $cycle->id)
            ->where('payment_type', 'contribution')
            ->where('status', 'verified')
            ->sum('amount');

        $totalAssigned = (float) Payout::where('equb_cycle_id', $cycle->id)
            ->whereNotIn('status', [PayoutStatus::Cancelled->value, PayoutStatus::Reversed->value])
            ->sum('amount');

        return max(0.0, round($totalContributed - $totalAssigned, 2));
    }

    private function currentContributionPeriod(EqubCycle $cycle): ?ContributionPeriod
    {
        return ContributionPeriod::where('equb_cycle_id', $cycle->id)
            ->whereIn('status', ['open', 'closed'])
            ->orderByDesc('sequence')
            ->first();
    }

    private function effectiveRoundContribution(EqubMembership $membership, ?ContributionPeriod $period): float
    {
        if ($period) {
            $obligation = ContributionObligation::where('contribution_period_id', $period->id)
                ->where('equb_membership_id', $membership->id)
                ->first();

            if ($obligation && (float) $obligation->amount_paid > 0) {
                return (float) $obligation->amount_paid;
            }
        }

        return $membership->preferredContributionAmount();
    }

    private function isFullContributor(EqubMembership $membership, float $baseAmount, ?ContributionPeriod $period): bool
    {
        if ($baseAmount <= 0) {
            return true;
        }

        return $this->effectiveRoundContribution($membership, $period) + 0.005 >= $baseAmount;
    }

    private function drawTicket(string $seed, float $totalWeight): float
    {
        if ($totalWeight <= 0) {
            return 0.0;
        }

        $fraction = hexdec(substr(hash('sha256', $seed), 0, 13)) / (16 ** 13);

        return min(round($fraction * $totalWeight, 6), max(0.0, $totalWeight - 0.000001));
    }

    private function poolAmountFor(EqubGroup $group, EqubCycle $cycle): float
    {
        $rule = $group->activeRule;
        $baseAmount = (float) ($rule?->contribution_amount ?? 0);
        $units = max(1.0, $this->totalEquivalentUnits($group));

        if (! $rule?->share_based && $group->activeMemberships()->count() === 0) {
            return round($baseAmount * ($rule?->expected_members ?? 1), 2);
        }

        $computed = round($baseAmount * max($units, (float) ($rule?->expected_members ?? 1)), 2);

        // Prefer actual round collections when active members have paid into an open period
        $currentPeriod = $this->currentContributionPeriod($cycle);
        if ($currentPeriod) {
            $actualRoundPaid = (float) $currentPeriod->obligations()
                ->where('status', 'verified')
                ->sum('amount_paid');
            if ($actualRoundPaid > 0) {
                return round(max($actualRoundPaid, $baseAmount * $units), 2);
            }
        }

        return $computed;
    }

    private function memberHasOverdueObligation(EqubMembership $membership, EqubCycle $cycle): bool
    {
        return ContributionObligation::where('equb_membership_id', $membership->id)
            ->whereHas('period', fn ($q) => $q->where('equb_cycle_id', $cycle->id))
            ->where(function ($q) {
                $q->where('status', 'overdue')
                    ->orWhere(function ($q2) {
                        $q2->whereNotIn('status', ['verified', 'exempt'])
                            ->whereRaw(OverdueExpression::dueDatePlusGraceDaysHasPassed());
                    });
            })
            ->exists();
    }

    private function memberHasCurrentContributionVerified(
        EqubMembership $membership,
        EqubCycle $cycle,
        ?ContributionPeriod $currentPeriod = null
    ): bool {
        $period = $currentPeriod ?? $this->currentContributionPeriod($cycle);

        if (! $period) {
            return true;
        }

        $obligation = ContributionObligation::where('contribution_period_id', $period->id)
            ->where('equb_membership_id', $membership->id)
            ->first();

        if (! $obligation) {
            return false;
        }

        return $obligation->status === 'verified';
    }

    private function recordAllParticipants(
        LotteryDraw $draw,
        EqubGroup $group,
        EqubCycle $cycle,
        Collection $eligibleMemberships,
        float $baseAmount,
        int $totalRounds,
        ?ContributionPeriod $currentPeriod
    ): void {
        $allMemberships = $group->activeMemberships()->with(['payouts', 'group.activeRule'])->get();
        $eligibleIds = $eligibleMemberships->pluck('id')->toArray();

        foreach ($allMemberships as $membership) {
            $isEligible = in_array($membership->id, $eligibleIds, true);
            $effectiveAmt = $this->effectiveRoundContribution($membership, $currentPeriod);
            $units = $baseAmount > 0 ? round($effectiveAmt / $baseAmount, 2) : 1.00;

            $reason = null;
            if (! $isEligible) {
                if ($membership->remainingWinningEntitlement($cycle->id, $totalRounds) <= 0.005) {
                    $reason = 'Winnings already match cycle contributions (must still pay until cycle end)';
                } elseif ($this->memberHasOverdueObligation($membership, $cycle)) {
                    $reason = 'Has overdue contribution obligation';
                } elseif (! $this->memberHasCurrentContributionVerified($membership, $cycle, $currentPeriod)) {
                    $reason = 'Current round contribution not completed';
                } elseif (! $this->isFullContributor($membership, $baseAmount, $currentPeriod)) {
                    $reason = 'Fractional contributor (< full amount); receives Equb at the end after full contributors';
                } else {
                    $reason = 'Excluded from this draw';
                }
            }

            LotteryDrawParticipant::updateOrCreate(
                [
                    'lottery_draw_id' => $draw->id,
                    'equb_membership_id' => $membership->id,
                ],
                [
                    'is_eligible' => $isEligible,
                    'share_units' => max(0.01, $units),
                    'weight' => max(0.01, $units),
                    'exclusion_reason' => $reason,
                ]
            );
        }
    }
}
