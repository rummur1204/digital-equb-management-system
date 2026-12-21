<?php

namespace Tests\Feature;

use App\Enums\GroupRole;
use App\Enums\MembershipStatus;
use App\Models\EqubGroup;
use App\Models\MemberProfile;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MyEqubTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_equb_creator_is_redirected_to_single_my_equb_control_page(): void
    {
        $creator = User::factory()->create([
            'name' => 'Dawit Alemu',
            'phone' => '+251911000111',
        ]);
        $creator->assignRole('member');

        $response = $this->actingAs($creator)->post(route('join-equb.store'), [
            'equb_type' => 'item',
            'equb_subtype' => 'Refrigerator',
            'name' => 'Leader Control Equb',
            'contribution_amount' => 3000,
            'contribution_frequency' => 'monthly',
            'duration_value' => 10,
            'duration_unit' => 'months',
            'rotation_method' => 'lottery',
            'leader_name' => 'Dawit Alemu',
            'leader_phone_digits' => '911000111',
            'members' => [
                ['full_name' => 'Dawit Alemu', 'phone_digits' => '911000111'],
                ['full_name' => 'Hanna Mulugeta', 'phone_digits' => '922000222'],
            ],
        ]);

        $group = EqubGroup::where('name', 'Leader Control Equb')->firstOrFail();
        $response->assertRedirect(route('my-equb.show', $group));

        $this->actingAs($creator)
            ->get(route('my-equb.show', $group))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('public/my-equb')
                ->where('canControl', true)
                ->has('members', 2)
            );
    }

    public function test_equb_creator_can_add_member_record_payment_and_suspend_on_my_equb_page(): void
    {
        $creator = User::factory()->create(['phone' => '+251911000111']);
        $creator->assignRole('member');

        $this->actingAs($creator)->post(route('join-equb.store'), [
            'equb_type' => 'work_type',
            'equb_subtype' => 'Driver',
            'name' => 'Drivers Circle',
            'contribution_amount' => 1000,
            'contribution_frequency' => 'weekly',
            'duration_value' => 8,
            'duration_unit' => 'weeks',
            'rotation_method' => 'lottery',
            'leader_name' => 'Creator Leader',
            'leader_phone_digits' => '911000111',
            'members' => [
                ['full_name' => 'Creator Leader', 'phone_digits' => '911000111'],
                ['full_name' => 'First Driver', 'phone_digits' => '922000222'],
            ],
        ]);

        $group = EqubGroup::where('name', 'Drivers Circle')->firstOrFail();

        // Add another member by phone directly on /my-equb
        $this->actingAs($creator)
            ->post(route('my-equb.members.store', $group), [
                'full_name' => 'Second Driver',
                'phone_digits' => '933000333',
            ])
            ->assertRedirect();

        $this->assertSame(3, $group->activeMemberships()->count());

        $memberProfile = MemberProfile::where('phone_normalized', '+251933000333')->firstOrFail();
        $membership = $group->memberships()->where('member_profile_id', $memberProfile->id)->firstOrFail();
        $this->assertSame(GroupRole::Member, $membership->role);

        // Mark member paid
        $this->actingAs($creator)
            ->post(route('my-equb.memberships.pay', [$group, $membership]), [
                'method' => 'mobile_money',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('contribution_obligations', [
            'equb_membership_id' => $membership->id,
            'status' => 'verified',
        ]);

        // Suspend and reinstate
        $this->actingAs($creator)
            ->post(route('my-equb.memberships.toggle', [$group, $membership]))
            ->assertRedirect();

        $this->assertSame(MembershipStatus::Suspended, $membership->fresh()->status);

        $this->actingAs($creator)
            ->post(route('my-equb.memberships.toggle', [$group, $membership]))
            ->assertRedirect();

        $this->assertSame(MembershipStatus::Active, $membership->fresh()->status);
    }
}
