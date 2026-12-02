<?php

declare(strict_types=1);

namespace Tests\Feature\Lottery;

use App\Enums\ContributionFrequency;
use App\Enums\CycleStatus;
use App\Enums\GroupStatus;
use App\Enums\InitialDepositTreatment;
use App\Enums\MembershipStatus;
use App\Enums\PayoutCommencementRule;
use App\Enums\PayoutStatus;
use App\Enums\RotationMethod;
use App\Models\ContributionObligation;
use App\Models\ContributionPeriod;
use App\Models\EqubCycle;
use App\Models\EqubGroup;
use App\Models\EqubGroupRule;
use App\Models\EqubMembership;
use App\Models\MemberProfile;
use App\Models\Payout;
use App\Models\User;
use App\Services\ContributionService;
use App\Services\EqubGroupService;
use App\Services\LotteryService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

/**
 * Abren Enedeg fractional-share model:
 * - a member may hold 0.25 – 5 full shares,
 * - round obligations scale with shares,
 * - lottery chance is weighted by shares,
 * - a winning share pays the value of one full share (so a 5-share winner
 *   receives five slices of the round pot).
 */
class ShareBasedEqubTest extends TestCase
{
    use RefreshDatabase;

    private User $actor;

    private EqubGroup $group;

    private EqubCycle $cycle;

    protected function setUp(): void
    {
        parent::setUp();

        $this->actor = User::factory()->create(['must_change_password' => false]);

        $this->group = EqubGroup::create([
            'name' => 'Abren Enedeg Test',
            'group_code' => 'GRP-'.Str::upper(Str::random(8)),
            'status' => GroupStatus::Active,
            'max_members' => 60,
            'created_by_user_id' => $this->actor->id,
        ]);

        EqubGroupRule::create([
            'equb_group_id' => $this->group->id,
            'contribution_amount' => '40000.00',
            'contribution_frequency' => ContributionFrequency::Monthly,
            'round_length_days' => 15,
            'share_based' => true,
            'min_share_units' => '0.25',
            'max_share_units' => '5.00',
            'expected_members' => 4,
            'initial_deposit_rounds' => 0,
            'initial_deposit_amount' => '0.00',
            'initial_deposit_treatment' => InitialDepositTreatment::Retained,
            'payout_commencement_rule' => PayoutCommencementRule::DepositCompletionOnly,
            'rotation_method' => RotationMethod::Lottery,
            'allow_partial_contributions' => false,
            'is_active' => true,
            'version' => 1,
            'configured_by_user_id' => $this->actor->id,
        ]);

        $this->cycle = EqubCycle::create([
            'equb_group_id' => $this->group->id,
            'cycle_number' => 1,
            'status' => CycleStatus::Active,
            'started_on' => now()->toDateString(),
            'activated_on' => now()->toDateString(),
            'created_by' => $this->actor->id,
        ]);
    }

    private function makeMembership(float $shareUnits, string $name = 'Member'): EqubMembership
    {
        $profile = MemberProfile::create([
            'member_number' => 'MEM-'.Str::upper(Str::random(8)),
            'first_name' => $name,
            'middle_name' => 'Test',
            'last_name' => 'Equb',
            'phone' => '09'.random_int(10000000, 99999999),
            'created_by_user_id' => $this->actor->id,
        ]);

        return EqubMembership::create([
            'equb_group_id' => $this->group->id,
            'member_profile_id' => $profile->id,
            'membership_number' => 'MBR-'.Str::upper(Str::random(8)),
            'role' => 'member',
            'share_units' => $shareUnits,
            'status' => MembershipStatus::Active,
            'joined_at' => now(),
        ]);
    }

    private function verifiedObligation(EqubMembership $membership, ContributionPeriod $period): ContributionObligation
    {
        return ContributionObligation::create([
            'contribution_period_id' => $period->id,
            'equb_membership_id' => $membership->id,
            'member_profile_id' => $membership->member_profile_id,
            'amount_due' => (string) (40000 * (float) $membership->share_units),
            'share_units_snapshot' => $membership->share_units,
            'amount_paid' => (string) (40000 * (float) $membership->share_units),
            'due_on' => now()->addDays(5)->toDateString(),
            'grace_days' => 0,
            'status' => 'verified',
            'generated_at' => now(),
        ]);
    }

    private function openPeriod(): ContributionPeriod
    {
        return ContributionPeriod::create([
            'equb_group_id' => $this->group->id,
            'equb_cycle_id' => $this->cycle->id,
            'sequence' => 1,
            'label' => 'Contribution Round 1',
            'opens_on' => now()->subDays(5)->toDateString(),
            'due_on' => now()->addDays(5)->toDateString(),
            'closes_on' => now()->addDays(8)->toDateString(),
            'status' => 'open',
            'amount_due_snapshot' => '40000.00',
            'grace_days_snapshot' => 0,
        ]);
    }

    public function test_obligations_scale_with_member_share_units(): void
    {
        $quarter = $this->makeMembership(0.25, 'Quarter');
        $single = $this->makeMembership(1, 'Single');
        $half = $this->makeMembership(2.5, 'Half');
        $full = $this->makeMembership(5, 'Full');

        $period = $this->openPeriod();

        $obligations = app(ContributionService::class)
            ->generateMemberObligations($period, $this->actor)
            ->keyBy('equb_membership_id');

        $this->assertSame(10000.0, (float) $obligations[$quarter->id]->amount_due);
        $this->assertSame(40000.0, (float) $obligations[$single->id]->amount_due);
        $this->assertSame(100000.0, (float) $obligations[$half->id]->amount_due);
        $this->assertSame(200000.0, (float) $obligations[$full->id]->amount_due);

        $period->refresh();
        $this->assertSame(8.75, (float) $period->total_share_units_snapshot);
        $this->assertSame(350000.0, (float) $period->pot_amount_snapshot);
    }

    public function test_round_length_days_controls_period_dates(): void
    {
        $this->makeMembership(1);

        $periods = app(ContributionService::class)
            ->generateContributionPeriods($this->group, $this->cycle, $this->actor);

        // Group rule expected_members drives how many rounds are generated.
        $this->assertCount(4, $periods);

        $first = $periods->first();
        $second = $periods->get(1);

        $this->assertSame(
            $first->due_on->copy()->addDays(15)->toDateString(),
            $second->due_on->toDateString(),
            'Consecutive rounds must be 15 days apart when round_length_days is 15.'
        );
        $this->assertSame(
            now()->startOfDay()->addDays(15)->toDateString(),
            $first->due_on->toDateString()
        );
    }

    public function test_draw_weights_and_pool_follow_share_units(): void
    {
        $period = $this->openPeriod();

        $quarter = $this->makeMembership(0.25, 'Quarter');
        $full = $this->makeMembership(5, 'Full');

        $this->verifiedObligation($quarter, $period);
        $this->verifiedObligation($full, $period);

        $draw = app(LotteryService::class)
            ->conductDraw($this->group, $this->cycle, 1, $this->actor);

        $this->assertSame(5.25, (float) $draw->total_weight);
        $this->assertSame(210000.0, (float) $draw->pool_amount_snapshot);
        $this->assertContains($draw->winning_membership_id, [$quarter->id, $full->id]);

        $participants = $draw->participants->keyBy('equb_membership_id');
        $this->assertSame(0.25, (float) $participants[$quarter->id]->weight);
        $this->assertSame(5.0, (float) $participants[$full->id]->weight);

        $this->assertSame(
            $draw->winning_membership_id === $full->id ? 5.0 : 0.25,
            (float) $draw->draw_evidence['winning_share_units']
        );
    }

    public function test_share_based_payout_pays_the_winner_share_value(): void
    {
        $period = $this->openPeriod();

        $quarter = $this->makeMembership(0.25, 'Quarter');
        $full = $this->makeMembership(5, 'Full');

        $this->verifiedObligation($quarter, $period);
        $this->verifiedObligation($full, $period);

        $service = app(LotteryService::class);
        $draw = $service->conductDraw($this->group, $this->cycle, 1, $this->actor);
        $payout = $service->assignWinnerToPayout($draw, $this->actor);

        $expectedAmount = $draw->winning_membership_id === $full->id ? 200000.0 : 10000.0;

        $this->assertSame($expectedAmount, (float) $payout->amount);
        $this->assertSame('share_proportional', $payout->payout_basis);
        $this->assertSame(5.25, (float) $payout->total_share_units_snapshot);
        $this->assertSame(210000.0, (float) $payout->pot_amount_snapshot);
        $this->assertSame(PayoutStatus::Scheduled, $payout->status);
    }

    public function test_multi_share_member_keeps_winning_entitlements_after_one_payout(): void
    {
        $period = $this->openPeriod();

        $full = $this->makeMembership(5, 'Full');
        $single = $this->makeMembership(1, 'Single');

        $this->verifiedObligation($full, $period);
        $this->verifiedObligation($single, $period);

        foreach ([$full, $single] as $index => $membership) {
            Payout::create([
                'equb_group_id' => $this->group->id,
                'equb_cycle_id' => $this->cycle->id,
                'equb_membership_id' => $membership->id,
                'member_profile_id' => $membership->member_profile_id,
                'payout_sequence' => $index + 1,
                'amount' => '40000.00',
                'currency' => 'ETB',
                'status' => PayoutStatus::Disbursed,
                'disbursed_on' => now()->toDateString(),
                'disbursed_by' => $this->actor->id,
            ]);
        }

        $eligible = app(LotteryService::class)
            ->getEligibleParticipants($this->group, $this->cycle);

        $this->assertCount(1, $eligible);
        $this->assertSame($full->id, $eligible->first()->id);
        $this->assertSame(5, $full->payoutEntitlements(true));
        $this->assertSame(1, $single->payoutEntitlements(true));
    }

    public function test_quarter_share_member_retains_one_winning_chance(): void
    {
        $quarter = $this->makeMembership(0.25, 'Quarter');

        $this->assertSame(1, $quarter->payoutEntitlements(true));
    }

    public function test_ordinary_groups_remain_flat_and_single_win(): void
    {
        $this->group->activeRule->update([
            'share_based' => false,
            'round_length_days' => null,
        ]);

        $first = $this->makeMembership(1, 'First');
        $second = $this->makeMembership(1, 'Second');

        $period = $this->openPeriod();
        $this->verifiedObligation($first, $period);
        $this->verifiedObligation($second, $period);

        $service = app(LotteryService::class);
        $draw = $service->conductDraw($this->group, $this->cycle, 1, $this->actor);
        $payout = $service->assignWinnerToPayout($draw, $this->actor);

        // Flat pot uses the configured expected member count (4 × 40,000).
        $this->assertSame(160000.0, (float) $payout->amount);
        $this->assertSame('flat', $payout->payout_basis);
        $this->assertSame(2.0, (float) $draw->total_weight);
    }

    public function test_enrollment_rejects_share_units_outside_quarter_increments(): void
    {
        $profile = MemberProfile::create([
            'member_number' => 'MEM-'.Str::upper(Str::random(8)),
            'first_name' => 'Invalid',
            'middle_name' => 'Share',
            'last_name' => 'Member',
            'phone' => '09'.random_int(10000000, 99999999),
            'created_by_user_id' => $this->actor->id,
        ]);

        $this->expectException(ValidationException::class);

        app(EqubGroupService::class)->enrollMember(
            group: $this->group,
            profile: $profile,
            actor: $this->actor,
            shareUnits: 1.10,
        );
    }
}
