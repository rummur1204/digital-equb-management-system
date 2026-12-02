<?php

namespace Tests\Feature\Lifecycle;

use App\Enums\ContributionFrequency;
use App\Enums\GroupRole;
use App\Enums\GroupStatus;
use App\Enums\InitialDepositTreatment;
use App\Enums\KycStatus;
use App\Enums\MembershipStatus;
use App\Enums\MemberStatus;
use App\Enums\PayoutCommencementRule;
use App\Enums\PayoutStatus;
use App\Enums\RotationMethod;
use App\Enums\RuleApprovalStatus;
use App\Models\EqubGroup;
use App\Models\EqubGroupRule;
use App\Models\EqubMembership;
use App\Models\MemberProfile;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GroupLifecycleAndRuleTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    protected User $organizer;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);

        $this->admin = User::factory()->create();
        $this->admin->assignRole('admin');

        $this->organizer = User::factory()->create();
        $this->organizer->assignRole('organizer');
    }

    public function test_group_can_be_suspended_and_resumed_to_previous_status(): void
    {
        $group = $this->group(GroupStatus::Active);

        $this->actingAs($this->admin)
            ->post(route('groups.suspend', $group), ['reason' => 'Audit review'])
            ->assertRedirect();

        $group->refresh();
        $this->assertSame(GroupStatus::Suspended, $group->status);
        $this->assertSame(GroupStatus::Active->value, $group->suspended_from_status);

        $this->actingAs($this->admin)
            ->post(route('groups.resume', $group))
            ->assertRedirect();

        $group->refresh();
        $this->assertSame(GroupStatus::Active, $group->status);
        $this->assertNull($group->suspended_from_status);
    }

    public function test_group_close_blocks_pending_payouts_and_freezes_snapshot_when_settled(): void
    {
        $group = $this->group(GroupStatus::Active);
        $rule = $this->activeRule($group);
        $member = $this->memberWithMembership($group, 'EQB-M-91001', '0911910001');

        $payout = $group->payouts()->create([
            'equb_group_rule_id' => $rule->id,
            'equb_membership_id' => $member['membership']->id,
            'member_profile_id' => $member['profile']->id,
            'payout_sequence' => 1,
            'amount' => '1000.00',
            'status' => PayoutStatus::Approved,
            'scheduled_date' => now()->toDateString(),
        ]);

        $this->actingAs($this->admin)
            ->post(route('groups.close', $group), ['note' => 'Closing'])
            ->assertSessionHasErrors('group');

        $payout->update(['status' => PayoutStatus::Disbursed]);

        $this->actingAs($this->admin)
            ->post(route('groups.close', $group), ['note' => 'Settled'])
            ->assertRedirect();

        $group->refresh();
        $this->assertSame(GroupStatus::Completed, $group->status);
        $this->assertNotNull($group->closed_at);
        $this->assertIsArray($group->settlement_snapshot);
        $this->assertArrayHasKey('totals', $group->settlement_snapshot);
    }

    public function test_rule_change_applies_immediately_without_approval(): void
    {
        $group = $this->group(GroupStatus::Active);
        $this->activeRule($group);

        $this->actingAs($this->organizer)
            ->post(route('groups.rules.update', $group), $this->rulePayload([
                'contribution_amount' => 1500,
            ]))
            ->assertRedirect();

        $active = $group->rules()->where('is_active', true)->firstOrFail();

        $this->assertSame('1500.00', (string) $active->contribution_amount);
        $this->assertSame(RuleApprovalStatus::Active, $active->approval_status);
        $this->assertSame(1, $group->rules()->where('is_active', true)->count());
        $this->assertSame(0, $group->rules()->where('approval_status', RuleApprovalStatus::Pending)->count());
    }

    public function test_active_membership_can_be_suspended_and_reinstated(): void
    {
        $group = $this->group(GroupStatus::Active);
        $member = $this->memberWithMembership($group, 'EQB-M-91002', '0911910002');

        $this->actingAs($this->admin)
            ->post(route('groups.memberships.suspend', [$group, $member['membership']]), [
                'reason' => 'Missed verification',
            ])
            ->assertRedirect();

        $member['membership']->refresh();
        $this->assertSame(MembershipStatus::Suspended, $member['membership']->status);

        $this->actingAs($this->admin)
            ->post(route('groups.memberships.reinstate', [$group, $member['membership']]))
            ->assertRedirect();

        $member['membership']->refresh();
        $this->assertSame(MembershipStatus::Active, $member['membership']->status);
    }

    private function group(GroupStatus $status): EqubGroup
    {
        $group = EqubGroup::create([
            'name' => 'Lifecycle Group',
            'group_code' => 'EQB-2026-LC1',
            'status' => $status,
            'max_members' => 10,
            'created_by_user_id' => $this->admin->id,
        ]);

        $group->staffUsers()->attach($this->admin->id, [
            'role' => GroupRole::Organizer->value,
            'is_active' => true,
        ]);

        return $group;
    }

    private function activeRule(EqubGroup $group): EqubGroupRule
    {
        return $group->rules()->create([
            'version' => 1,
            'contribution_amount' => '1000.00',
            'contribution_frequency' => ContributionFrequency::Monthly,
            'expected_members' => 10,
            'initial_deposit_rounds' => 0,
            'initial_deposit_amount' => '0.00',
            'initial_deposit_treatment' => InitialDepositTreatment::Retained,
            'payout_commencement_rule' => PayoutCommencementRule::ScheduledDateOnly,
            'payout_commencement_date' => now()->addMonth()->toDateString(),
            'rotation_method' => RotationMethod::Predetermined,
            'is_active' => true,
            'approval_status' => RuleApprovalStatus::Active,
            'configured_by_user_id' => $this->admin->id,
        ]);
    }

    /**
     * @return array{profile: MemberProfile, membership: EqubMembership}
     */
    private function memberWithMembership(EqubGroup $group, string $number, string $phone): array
    {
        $profile = MemberProfile::create([
            'member_number' => $number,
            'first_name' => 'Lifecycle',
            'middle_name' => 'Test',
            'last_name' => 'Member',
            'phone' => $phone,
            'phone_normalized' => '+251'.substr($phone, 1),
            'status' => MemberStatus::Active,
            'kyc_status' => KycStatus::Verified,
        ]);

        $membership = $group->memberships()->create([
            'member_profile_id' => $profile->id,
            'role' => GroupRole::Member,
            'membership_number' => 'EQB-G-'.$number,
            'status' => MembershipStatus::Active,
            'joined_at' => now(),
        ]);

        return ['profile' => $profile, 'membership' => $membership];
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function rulePayload(array $overrides = []): array
    {
        return array_merge([
            'contribution_amount' => 1000,
            'contribution_frequency' => ContributionFrequency::Monthly->value,
            'expected_members' => 10,
            'initial_deposit_rounds' => 0,
            'initial_deposit_amount' => 0,
            'initial_deposit_treatment' => InitialDepositTreatment::Retained->value,
            'payout_commencement_rule' => PayoutCommencementRule::ScheduledDateOnly->value,
            'payout_commencement_date' => now()->addMonth()->toDateString(),
            'rotation_method' => RotationMethod::Predetermined->value,
            'allow_partial_contributions' => false,
            'late_penalty_enabled' => false,
            'late_penalty_fixed_amount' => null,
            'late_penalty_daily_rate' => null,
            'late_penalty_grace_days' => 0,
            'terms_and_conditions' => 'Standard terms',
        ], $overrides);
    }
}
