<?php

namespace App\Models;

use App\Enums\ContributionFrequency;
use App\Enums\InitialDepositTreatment;
use App\Enums\MembershipMode;
use App\Enums\PayoutCommencementRule;
use App\Enums\RotationMethod;
use App\Enums\RuleApprovalStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EqubGroupRule extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'contribution_amount' => 'decimal:2',
            'contribution_frequency' => ContributionFrequency::class,
            'round_length_days' => 'integer',
            'share_based' => 'boolean',
            'min_share_units' => 'decimal:2',
            'max_share_units' => 'decimal:2',
            'expected_members' => 'integer',
            'initial_deposit_rounds' => 'integer',
            'initial_deposit_amount' => 'decimal:2',
            'initial_deposit_treatment' => InitialDepositTreatment::class,
            'membership_mode' => MembershipMode::class,
            'payout_commencement_rule' => PayoutCommencementRule::class,
            'payout_commencement_date' => 'date',
            'rotation_method' => RotationMethod::class,
            'allow_partial_contributions' => 'boolean',
            'late_penalty_enabled' => 'boolean',
            'late_penalty_fixed_amount' => 'decimal:2',
            'late_penalty_daily_rate' => 'decimal:2',
            'late_penalty_grace_days' => 'integer',
            'is_active' => 'boolean',
            'approval_status' => RuleApprovalStatus::class,
            'activated_at' => 'datetime',
            'version' => 'integer',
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
     * @return BelongsTo<User, $this>
     */
    public function configuredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'configured_by_user_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by_user_id');
    }

    /**
     * Value of one full share, expressed through contribution_amount.
     * For ordinary groups this is simply the flat per-member contribution.
     */
    public function fullShareAmount(): float
    {
        return (float) $this->contribution_amount;
    }

    public function isShareBased(): bool
    {
        return (bool) $this->share_based;
    }

    /**
     * Effective round length. A group-specific value wins over the frequency
     * preset so 15-day rounds are configurable without code changes.
     */
    public function roundLengthDays(): int
    {
        if ($this->round_length_days !== null && (int) $this->round_length_days > 0) {
            return (int) $this->round_length_days;
        }

        return match ($this->contribution_frequency) {
            ContributionFrequency::Daily => 1,
            ContributionFrequency::Weekly => 7,
            ContributionFrequency::FifteenDays => 15,
            ContributionFrequency::Biweekly => 14,
            ContributionFrequency::Monthly => 30,
            default => 30,
        };
    }

    /**
     * Calculate total regular pot for one round based on expected member count.
     *
     * For share-based groups the estimate assumes the configured expected
     * member count at one full share each; the real pot is snapshotted onto
     * the contribution period from the actual enrolled share units.
     */
    public function getEstimatedPotAmountAttribute(): float
    {
        return (float) $this->contribution_amount * $this->expected_members;
    }

    /**
     * Calculate total initial deposit target per paying member.
     */
    public function getTotalInitialDepositPerMemberAttribute(): float
    {
        return (float) $this->initial_deposit_amount * $this->initial_deposit_rounds;
    }
}
