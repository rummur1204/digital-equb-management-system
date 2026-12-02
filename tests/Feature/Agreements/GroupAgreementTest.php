<?php

namespace Tests\Feature\Agreements;

use App\Enums\GroupRole;
use App\Enums\GroupStatus;
use App\Enums\KycStatus;
use App\Enums\MemberStatus;
use App\Models\EqubGroup;
use App\Models\MemberProfile;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GroupAgreementTest extends TestCase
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

    public function test_admin_can_publish_group_agreement_and_retire_previous(): void
    {
        $group = $this->group();

        $this->actingAs($this->admin)
            ->post(route('groups.agreements.store', $group), [
                'title' => 'Terms v1',
                'terms' => 'First terms.',
            ])
            ->assertRedirect(route('groups.agreements.index', $group));

        $this->actingAs($this->admin)
            ->post(route('groups.agreements.store', $group), [
                'title' => 'Terms v2',
                'terms' => 'Updated terms.',
            ])
            ->assertRedirect(route('groups.agreements.index', $group));

        $this->assertDatabaseHas('equb_group_agreements', [
            'equb_group_id' => $group->id,
            'version' => 1,
            'is_active' => false,
        ]);

        $this->assertDatabaseHas('equb_group_agreements', [
            'equb_group_id' => $group->id,
            'version' => 2,
            'is_active' => true,
            'terms' => 'Updated terms.',
        ]);
    }

    public function test_active_member_can_accept_published_agreement(): void
    {
        $group = $this->group();
        $member = $this->activeMember($group);

        $this->actingAs($this->admin)
            ->post(route('groups.agreements.store', $group), [
                'title' => 'Group terms',
                'terms' => 'Members must contribute on time.',
            ]);

        $agreement = $group->agreements()->where('is_active', true)->firstOrFail();

        $this->actingAs($member['user'])
            ->post(route('groups.agreements.accept', [$group, $agreement]))
            ->assertRedirect(route('groups.agreements.index', $group));

        $this->assertDatabaseHas('equb_agreement_acceptances', [
            'equb_group_agreement_id' => $agreement->id,
            'member_profile_id' => $member['profile']->id,
            'user_id' => $member['user']->id,
            'method' => 'in_app',
        ]);
    }

    public function test_non_member_cannot_accept_group_agreement(): void
    {
        $group = $this->group();
        $outsider = User::factory()->create();
        $outsider->assignRole('member');

        MemberProfile::create([
            'member_number' => 'EQB-M-90001',
            'user_id' => $outsider->id,
            'first_name' => 'Outside',
            'middle_name' => 'No',
            'last_name' => 'Member',
            'phone' => '0911000999',
            'phone_normalized' => '+251911000999',
            'status' => MemberStatus::Active,
            'kyc_status' => KycStatus::Verified,
        ]);

        $this->actingAs($this->admin)
            ->post(route('groups.agreements.store', $group), [
                'title' => 'Group terms',
                'terms' => 'Members only.',
            ]);

        $agreement = $group->agreements()->where('is_active', true)->firstOrFail();

        $this->actingAs($outsider)
            ->post(route('groups.agreements.accept', [$group, $agreement]))
            ->assertSessionHasErrors('agreement');

        $this->assertDatabaseMissing('equb_agreement_acceptances', [
            'equb_group_agreement_id' => $agreement->id,
            'user_id' => $outsider->id,
        ]);
    }

    private function group(): EqubGroup
    {
        return EqubGroup::create([
            'name' => 'Agreement Group',
            'group_code' => 'EQB-2026-AG1',
            'status' => GroupStatus::Active,
            'max_members' => 10,
            'created_by_user_id' => $this->admin->id,
        ]);
    }

    /**
     * @return array{user: User, profile: MemberProfile}
     */
    private function activeMember(EqubGroup $group): array
    {
        $user = User::factory()->create();
        $user->assignRole('member');

        $profile = MemberProfile::create([
            'member_number' => 'EQB-M-90002',
            'user_id' => $user->id,
            'first_name' => 'Active',
            'middle_name' => 'Group',
            'last_name' => 'Member',
            'phone' => '0911000888',
            'phone_normalized' => '+251911000888',
            'status' => MemberStatus::Active,
            'kyc_status' => KycStatus::Verified,
        ]);

        $group->memberships()->create([
            'member_profile_id' => $profile->id,
            'role' => GroupRole::Member,
            'membership_number' => 'EQB-G-MEM1',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        return ['user' => $user, 'profile' => $profile];
    }
}
