<?php

namespace Tests\Feature\ComplaintsRefunds;

use App\Enums\ComplaintCategory;
use App\Enums\ComplaintPriority;
use App\Enums\ComplaintStatus;
use App\Enums\ContributionFrequency;
use App\Enums\GroupRole;
use App\Enums\GroupStatus;
use App\Enums\InitialDepositTreatment;
use App\Enums\KycStatus;
use App\Enums\MembershipStatus;
use App\Enums\MemberStatus;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Enums\PayoutCommencementRule;
use App\Enums\RefundStatus;
use App\Enums\RotationMethod;
use App\Enums\RuleApprovalStatus;
use App\Models\Complaint;
use App\Models\EqubGroup;
use App\Models\EqubMembership;
use App\Models\MemberProfile;
use App\Models\Payment;
use App\Models\Refund;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ComplaintAndRefundTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);

        $this->admin = User::factory()->create();
        $this->admin->assignRole('admin');
    }

    public function test_member_can_submit_complaint_and_admin_can_assign_resolve(): void
    {
        $group = $this->group();
        $member = $this->memberUser($group, 'EQB-M-92001', '0911920001');

        $this->actingAs($member['user'])
            ->post(route('complaints.store'), [
                'equb_group_id' => $group->id,
                'subject' => 'Payment mismatch',
                'category' => ComplaintCategory::Payment->value,
                'priority' => ComplaintPriority::Normal->value,
                'description' => 'My payment was recorded incorrectly.',
                'evidence_reference' => 'receipt-1',
            ])
            ->assertRedirect();

        $complaint = Complaint::firstOrFail();
        $this->assertSame(ComplaintStatus::Open, $complaint->status);
        $this->assertSame($member['user']->id, $complaint->user_id);

        $this->actingAs($this->admin)
            ->post(route('complaints.assign', $complaint), ['user_id' => $this->admin->id])
            ->assertRedirect();

        $complaint->refresh();
        $this->assertSame(ComplaintStatus::InReview, $complaint->status);

        $this->actingAs($this->admin)
            ->post(route('complaints.resolve', $complaint), [
                'resolution_note' => 'Verified and corrected.',
            ])
            ->assertRedirect();

        $complaint->refresh();
        $this->assertSame(ComplaintStatus::Resolved, $complaint->status);
        $this->assertSame($this->admin->id, $complaint->resolved_by_user_id);
    }

    public function test_refund_uses_separation_of_duties_and_posts_compensating_entry(): void
    {
        $group = $this->group();
        $this->activeRule($group);
        $member = $this->memberUser($group, 'EQB-M-92002', '0911920002');
        $processor = User::factory()->create();
        $processor->assignRole('admin');

        $payment = Payment::create([
            'equb_group_id' => $group->id,
            'equb_membership_id' => $member['membership']->id,
            'member_profile_id' => $member['profile']->id,
            'submitted_by_user_id' => $this->admin->id,
            'payment_type' => PaymentType::Contribution,
            'amount' => '500.00',
            'currency' => 'ETB',
            'method' => 'cash',
            'reference' => 'PAY-TEST-001',
            'paid_on' => now()->toDateString(),
            'status' => PaymentStatus::Verified,
            'idempotency_key' => 'test-payment-001',
            'verified_at' => now(),
            'verified_by' => $this->admin->id,
        ]);

        $this->actingAs($this->admin)
            ->post(route('refunds.store'), [
                'equb_group_id' => $group->id,
                'member_profile_id' => $member['profile']->id,
                'payment_id' => $payment->id,
                'amount' => '500.00',
                'reason' => 'Duplicate contribution',
            ])
            ->assertRedirect();

        $refund = Refund::firstOrFail();
        $this->assertSame(RefundStatus::Pending, $refund->status);

        $this->actingAs($this->admin)
            ->post(route('refunds.approve', $refund))
            ->assertSessionHasErrors('refund');

        $this->actingAs($processor)
            ->post(route('refunds.approve', $refund))
            ->assertRedirect();

        $refund->refresh();
        $this->assertSame(RefundStatus::Approved, $refund->status);

        $this->actingAs($processor)
            ->post(route('refunds.process', $refund))
            ->assertSessionHasErrors('refund');

        $this->actingAs($this->admin)
            ->post(route('refunds.process', $refund))
            ->assertRedirect();

        $refund->refresh();
        $payment->refresh();

        $this->assertSame(RefundStatus::Processed, $refund->status);
        $this->assertNotNull($refund->journal_entry_id);
        $this->assertSame(PaymentStatus::Reversed, $payment->status);

        $this->assertDatabaseHas('journal_entries', [
            'id' => $refund->journal_entry_id,
            'source_type' => 'refunds',
            'source_id' => $refund->id,
        ]);
    }

    private function group(): EqubGroup
    {
        $group = EqubGroup::create([
            'name' => 'Complaint Refund Group',
            'group_code' => 'EQB-2026-CR1',
            'status' => GroupStatus::Active,
            'max_members' => 10,
            'created_by_user_id' => $this->admin->id,
        ]);

        $group->staffUsers()->attach($this->admin->id, [
            'role' => GroupRole::Organizer->value,
            'is_active' => true,
        ]);

        return $group;
    }

    private function activeRule(EqubGroup $group): void
    {
        $group->rules()->create([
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
     * @return array{user: User, profile: MemberProfile, membership: EqubMembership}
     */
    private function memberUser(EqubGroup $group, string $number, string $phone): array
    {
        $user = User::factory()->create();
        $user->assignRole('member');

        $profile = MemberProfile::create([
            'member_number' => $number,
            'user_id' => $user->id,
            'first_name' => 'Test',
            'middle_name' => 'Complaint',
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

        return ['user' => $user, 'profile' => $profile, 'membership' => $membership];
    }
}
