<?php

namespace App\Models;

use App\Enums\GroupRole;
use App\Enums\MembershipStatus;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Enums\PayoutStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class EqubMembership extends Model
{
    use HasFactory, SoftDeletes;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'role' => GroupRole::class,
            'status' => MembershipStatus::class,
            'share_units' => 'decimal:2',
            'preferred_contribution_amount' => 'decimal:2',
            'payout_order_number' => 'integer',
            'joined_at' => 'datetime',
            'terms_accepted_at' => 'datetime',
            'status_changed_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<EqubGroup, $this>
     */
    public function group(): BelongsTo
    {
        return $this->belongsTo(EqubGroup::class, 'equb_group_id');
    }

    /**
     * @return BelongsTo<MemberProfile, $this>
     */
    public function memberProfile(): BelongsTo
    {
        return $this->belongsTo(MemberProfile::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function approvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by_user_id');
    }

    public function isOrganizer(): bool
    {
        return $this->role === GroupRole::Organizer;
    }

    public function isTreasurer(): bool
    {
        return $this->role === GroupRole::Treasurer;
    }

    /**
     * @return HasMany<Payout, $this>
     */
    public function payouts(): HasMany
    {
        return $this->hasMany(Payout::class);
    }

    public function hasReceivedPayout(?int $cycleId = null): bool
    {
        return $this->payouts()
            ->when($cycleId, fn ($q) => $q->where('equb_cycle_id', $cycleId))
            ->whereIn('status', [
                PayoutStatus::Disbursed->value,
                PayoutStatus::Completed->value,
            ])
            ->exists();
    }

    /**
     * How many payout wins this membership may take in a cycle.
     *
     * Ordinary one-share groups keep the confirmed "one payout per cycle"
     * rule. Share-based groups let each full share act as a ticket, so a
     * 5-share member may win up to 5 times. Fractional members always retain
     * at least one chance to win.
     */
    public function payoutEntitlements(bool $shareBased): int
    {
        if (! $shareBased) {
            return 1;
        }

        return max(1, (int) floor((float) $this->share_units));
    }

    public function payoutsReceivedInCycle(int $cycleId): int
    {
        return $this->payouts()
            ->where('equb_cycle_id', $cycleId)
            ->whereIn('status', [
                PayoutStatus::Disbursed->value,
                PayoutStatus::Completed->value,
            ])
            ->count();
    }

    /**
     * @return HasMany<Payment, $this>
     */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class, 'equb_membership_id');
    }

    /**
     * The member's preferred contribution per round (defaults to base amount * shares).
     */
    public function preferredContributionAmount(): float
    {
        if ($this->preferred_contribution_amount !== null && (float) $this->preferred_contribution_amount > 0) {
            return round((float) $this->preferred_contribution_amount, 2);
        }

        $base = (float) ($this->group?->activeRule?->contribution_amount ?? 0);
        $units = (float) ($this->share_units ?: 1.0);

        return round($base * $units, 2);
    }

    public function totalVerifiedContributionsInCycle(int $cycleId): float
    {
        return round((float) $this->payments()
            ->where('equb_cycle_id', $cycleId)
            ->where('payment_type', PaymentType::Contribution->value)
            ->where('status', PaymentStatus::Verified->value)
            ->sum('amount'), 2);
    }

    public function totalPayoutsAssignedInCycle(int $cycleId): float
    {
        return round((float) $this->payouts()
            ->where('equb_cycle_id', $cycleId)
            ->whereNotIn('status', [
                PayoutStatus::Cancelled->value,
                PayoutStatus::Reversed->value,
            ])
            ->sum('amount'), 2);
    }

    /**
     * Expected total cycle contribution for this member across $totalRounds.
     * Increases automatically if the member contributed more than planned.
     */
    public function cycleExpectedContribution(int $cycleId, int $totalRounds): float
    {
        $contributed = $this->totalVerifiedContributionsInCycle($cycleId);
        $planned = round($this->preferredContributionAmount() * max(1, $totalRounds), 2);

        return round(max($contributed, $planned), 2);
    }

    public function remainingWinningEntitlement(int $cycleId, int $totalRounds): float
    {
        $expected = $this->cycleExpectedContribution($cycleId, $totalRounds);
        $won = $this->totalPayoutsAssignedInCycle($cycleId);

        return max(0.0, round($expected - $won, 2));
    }
}
