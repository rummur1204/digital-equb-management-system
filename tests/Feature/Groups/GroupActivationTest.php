<?php

namespace Tests\Feature\Groups;

use App\Enums\GroupRole;
use App\Enums\GroupStatus;
use App\Enums\InitialDepositTreatment;
use App\Enums\KycStatus;
use App\Enums\MemberStatus;
use App\Models\EqubGroup;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\EqubGroupService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class GroupActivationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolesAndPermissionsSeeder::class);
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function test_admin_role_can_activate_groups(): void
    {
        $this->assertTrue(
            Role::findByName('admin', 'web')->hasPermissionTo('groups.activate'),
        );
    }

    public function test_admin_can_activate_group_created_by_ordinary_member(): void
    {
        $creator = User::factory()->create();
        $creator->assignRole('member');

        $group = $this->createGroup($creator);
        $this->enrollCreator($group, $creator, '0912000001');

        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $this->actingAs($admin)
            ->post(route('groups.activate', $group))
            ->assertRedirect();

        $this->assertSame(GroupStatus::Active, $group->fresh()->status);
    }

    public function test_creator_can_activate_own_group_with_group_scoped_permission(): void
    {
        $creator = User::factory()->create();
        $creator->assignRole('member');

        $group = $this->createGroup($creator);
        $this->enrollCreator($group, $creator, '0912000002');

        $this->actingAs($creator)
            ->post(route('groups.activate', $group))
            ->assertRedirect();

        $this->assertSame(GroupStatus::Active, $group->fresh()->status);
    }

    public function test_activation_without_members_returns_a_visible_validation_error(): void
    {
        $creator = User::factory()->create();
        $creator->assignRole('member');

        $group = $this->createGroup($creator);

        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $this->actingAs($admin)
            ->post(route('groups.activate', $group))
            ->assertSessionHasErrors('group');

        $this->assertSame(GroupStatus::Draft, $group->fresh()->status);
    }

    private function createGroup(User $creator): EqubGroup
    {
        return app(EqubGroupService::class)->createGroup(
            groupData: [
                'name' => 'Self Created Equb',
                'description' => 'Created by a registered member.',
                'category' => 'General',
                'visibility' => 'public',
                'max_members' => 20,
            ],
            ruleData: [
                'contribution_amount' => 1000,
                'contribution_frequency' => 'monthly',
                'expected_members' => 10,
                'initial_deposit_rounds' => 0,
                'initial_deposit_amount' => 0,
                'initial_deposit_treatment' => InitialDepositTreatment::Retained->value,
                'rotation_method' => 'predetermined',
                'payout_commencement_rule' => 'manual_admin_approval',
            ],
            creator: $creator,
        );
    }

    private function enrollCreator(EqubGroup $group, User $creator, string $phone): void
    {
        $profile = MemberProfile::create([
            'user_id' => $creator->id,
            'member_number' => 'EQB-M-'.$creator->id,
            'first_name' => 'Group',
            'middle_name' => 'Self',
            'last_name' => 'Creator',
            'phone' => $phone,
            'phone_normalized' => User::normalizePhone($phone),
            'status' => MemberStatus::Active,
            'kyc_status' => KycStatus::Unverified,
            'address_city' => 'Addis Ababa',
        ]);

        app(EqubGroupService::class)->enrollMember(
            $group,
            $profile,
            role: GroupRole::Organizer,
            actor: $creator,
        );
    }
}
