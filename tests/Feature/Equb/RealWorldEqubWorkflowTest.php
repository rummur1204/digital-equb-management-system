<?php

declare(strict_types=1);

namespace Tests\Feature\Equb;

use App\Enums\GroupStatus;
use App\Enums\MembershipStatus;
use App\Enums\PayoutStatus;
use App\Models\ContributionObligation;
use App\Models\ContributionPeriod;
use App\Models\EqubGroup;
use App\Models\LotteryDraw;
use App\Models\Payout;
use App\Models\User;
use App\Services\ContributionService;
use App\Services\EqubGroupService;
use App\Services\LotteryService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RealWorldEqubWorkflowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    private function registerMember(string $email, string $phone, string $firstName = 'Member'): User
    {
        $user = User::factory()->create([
            'name' => "{$firstName} Test",
            'email' => $email,
            'phone' => $phone,
            'email_verified_at' => now(),
        ]);
        $user->assignRole('member');

        $user->memberProfile()->create([
            'member_number' => 'EQB-M-'.uniqid(),
            'first_name' => $firstName,
            'middle_name' => 'Test',
            'last_name' => 'User',
            'phone' => $phone,
            'phone_normalized' => User::normalizePhone($phone),
            'email' => $email,
        ]);

        return $user->refresh();
    }

    public function test_group_auto_activates_and_members_auto_join_with_preferred_amount(): void
    {
        $organizer = $this->registerMember('org@example.com', '0911000001', 'Organizer');
        $organizer->assignRole('organizer');
        $member = $this->registerMember('mem@example.com', '0911000002', 'Abebe');

        $this->actingAs($organizer)->post(route('groups.store'), [
            'name' => 'Bole Auto Equb',
            'max_members' => 10,
            'contribution_amount' => 40000,
            'contribution_frequency' => 'monthly',
            'initial_deposit_rounds' => 0,
            'initial_deposit_amount' => 0,
            'rotation_method' => 'lottery',
        ])->assertRedirect();

        $group = EqubGroup::where('name', 'Bole Auto Equb')->firstOrFail();

        // Automatically active without manual activation
        $this->assertSame(GroupStatus::Active, $group->status);
        $this->assertNotNull($group->activeCycle);
        $this->assertGreaterThan(0, $group->contributionPeriods()->count());

        // Member joins directly with preferred amount (80,000 = 2x of 40,000)
        $this->actingAs($member)->post(route('groups.join', $group), [
            'preferred_contribution_amount' => 80000,
            'schedule_preference' => 'End of month',
        ])->assertRedirect();

        $this->assertDatabaseHas('equb_memberships', [
            'equb_group_id' => $group->id,
            'member_profile_id' => $member->memberProfile->id,
            'status' => MembershipStatus::Active->value,
            'preferred_contribution_amount' => '80000.00',
        ]);

        // Obligation for open Round 1 is automatically created with preferred amount
        $openPeriod = $group->contributionPeriods()->where('status', 'open')->firstOrFail();
        $this->assertDatabaseHas('contribution_obligations', [
            'contribution_period_id' => $openPeriod->id,
            'member_profile_id' => $member->memberProfile->id,
            'amount_due' => '80000.00',
        ]);
    }

    public function test_priority_lottery_double_slot_and_fractional_end_settlement_match_every_birr(): void
    {
        $organizer = $this->registerMember('org2@example.com', '0912000001', 'Org');
        $group = app(EqubGroupService::class)->createGroup(
            groupData: [
                'name' => 'Priority & Matching Equb',
                'visibility' => 'public',
                'max_members' => 10,
            ],
            ruleData: [
                'contribution_amount' => 40000,
                'contribution_frequency' => 'monthly',
                'expected_members' => 4,
                'initial_deposit_rounds' => 0,
                'initial_deposit_amount' => 0,
                'rotation_method' => 'lottery',
            ],
            creator: $organizer,
        );

        // 4 members:
        // - FullA: 40,000 / round
        // - DoubleB: 80,000 / round (2x)
        // - HalfC: 20,000 / round (1/2)
        // - HalfD: 20,000 / round (1/2)
        // Total per round = 160,000 (= 4 full slots -> 4 rounds)
        $fullA = $this->registerMember('a@example.com', '0912000002', 'FullA');
        $doubleB = $this->registerMember('b@example.com', '0912000003', 'DoubleB');
        $halfC = $this->registerMember('c@example.com', '0912000004', 'HalfC');
        $halfD = $this->registerMember('d@example.com', '0912000005', 'HalfD');

        foreach ([
            [$fullA, 40000],
            [$doubleB, 80000],
            [$halfC, 20000],
            [$halfD, 20000],
        ] as [$user, $pref]) {
            $this->actingAs($user)->post(route('groups.join', $group), [
                'preferred_contribution_amount' => $pref,
            ])->assertRedirect();
        }

        $cycle = $group->activeCycle()->firstOrFail();
        $this->assertSame(4, $cycle->contributionPeriods()->count());

        $contribService = app(ContributionService::class);
        $lotteryService = app(LotteryService::class);

        // Play all 4 rounds: each member contributes their preferred amount each round.
        for ($round = 1; $round <= 4; $round++) {
            $period = ContributionPeriod::where('equb_cycle_id', $cycle->id)
                ->where('sequence', $round)
                ->firstOrFail();
            $this->assertSame('open', $period->status);

            foreach ([$fullA, $doubleB, $halfC, $halfD] as $user) {
                $obligation = ContributionObligation::where('contribution_period_id', $period->id)
                    ->where('member_profile_id', $user->memberProfile->id)
                    ->firstOrFail();

                $contribService->recordContributionPayment($obligation, [
                    'amount' => $obligation->amount_due,
                    'method' => 'bank_transfer',
                    'paid_on' => now()->toDateString(),
                ], $user);
            }

            // Round auto-closes after all members contribute
            $this->assertSame('closed', $period->fresh()->status);
        }

        // Verify:
        // 1. HalfC and HalfD never won early draws (only FullA and DoubleB won in draws 1..3)
        $draws = LotteryDraw::where('equb_cycle_id', $cycle->id)->orderBy('payout_sequence')->get();
        $halfIds = [
            $group->memberships()->where('member_profile_id', $halfC->memberProfile->id)->value('id'),
            $group->memberships()->where('member_profile_id', $halfD->memberProfile->id)->value('id'),
        ];
        foreach ($draws as $draw) {
            $this->assertNotContains($draw->winning_membership_id, $halfIds, 'Fractional contributors must not win early lottery draws.');
        }

        // 2. Every single member's total payouts == total contributions (0 birr lost!)
        foreach ([
            [$fullA, 160000.0],
            [$doubleB, 320000.0],
            [$halfC, 80000.0],
            [$halfD, 80000.0],
        ] as [$user, $expectedTotal]) {
            $membership = $group->memberships()->where('member_profile_id', $user->memberProfile->id)->firstOrFail();
            $this->assertSame($expectedTotal, $membership->totalVerifiedContributionsInCycle($cycle->id));
            $this->assertSame($expectedTotal, $membership->totalPayoutsAssignedInCycle($cycle->id));
        }

        // 3. Total payouts across cycle == 640,000
        $totalPayouts = (float) Payout::where('equb_cycle_id', $cycle->id)->sum('amount');
        $this->assertSame(640000.0, $totalPayouts);
    }
}
