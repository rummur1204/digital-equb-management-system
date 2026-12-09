<?php

namespace Tests\Feature\Discovery;

use App\Enums\GroupStatus;
use App\Enums\GroupVisibility;
use App\Models\EqubGroup;
use App\Models\EqubGroupRule;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GroupDiscoveryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    protected function createGroup(array $attributes = []): EqubGroup
    {
        $creator = User::factory()->create();

        $group = EqubGroup::create(array_merge([
            'name' => 'Bole Public Equb',
            'group_code' => 'EQB-TEST-'.uniqid(),
            'invite_code' => 'INV-'.uniqid(),
            'status' => GroupStatus::Registration,
            'visibility' => GroupVisibility::Public,
            'location' => 'Addis Ababa',
            'max_members' => 10,
            'created_by_user_id' => $creator->id,
        ], $attributes));

        EqubGroupRule::create([
            'equb_group_id' => $group->id,
            'contribution_amount' => 1000.00,
            'contribution_frequency' => 'monthly',
            'expected_members' => 10,
            'initial_deposit_rounds' => 2,
            'initial_deposit_amount' => 500.00,
            'initial_deposit_treatment' => 'retained',
            'membership_mode' => 'approval_required',
            'payout_commencement_rule' => 'deposit_completion_and_date',
            'rotation_method' => 'lottery',
            'is_active' => true,
            'version' => 1,
            'configured_by_user_id' => $creator->id,
        ]);

        return $group;
    }

    public function test_guests_can_discover_public_groups_on_the_single_groups_page(): void
    {
        $group = $this->createGroup();

        $response = $this->get('/groups');

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page->component('groups')
            ->where('view', 'index')
            ->where('canManage', false)
            ->where('isAuthenticated', false)
            ->where('groups.data.0.id', $group->id)
            ->missing('groups.data.0.invite_code')
        );
    }

    public function test_private_groups_are_hidden_from_public_discovery(): void
    {
        $public = $this->createGroup(['name' => 'Public One']);
        $this->createGroup([
            'name' => 'Secret Circle',
            'visibility' => GroupVisibility::Private,
        ]);
        $this->createGroup([
            'name' => 'Invite Only Circle',
            'visibility' => GroupVisibility::InviteOnly,
        ]);

        $this->get('/groups')->assertInertia(fn ($page) => $page->component('groups')
            ->where('view', 'index')
            ->where('groups.data.0.id', $public->id)
            ->where('groups.total', 1)
        );
    }

    public function test_draft_groups_are_not_listed_even_when_public(): void
    {
        $this->createGroup(['status' => GroupStatus::Draft]);

        $this->get('/groups')->assertInertia(fn ($page) => $page
            ->where('groups.total', 0)
        );
    }

    public function test_completed_groups_are_not_listed(): void
    {
        $this->createGroup(['status' => GroupStatus::Completed]);

        $this->get('/groups')->assertInertia(fn ($page) => $page
            ->where('groups.total', 0)
        );
    }

    public function test_location_filter_narrows_results(): void
    {
        $bole = $this->createGroup(['name' => 'Bole Group', 'location' => 'Bole, Addis Ababa']);
        $this->createGroup(['name' => 'Hawassa Group', 'location' => 'Hawassa']);

        $this->get('/groups?location=Bole')
            ->assertInertia(fn ($page) => $page->where('groups.total', 1)
                ->where('groups.data.0.id', $bole->id)
            );
    }

    public function test_frequency_filter_narrows_results(): void
    {
        $monthly = $this->createGroup(['name' => 'Monthly Group']);
        $this->createGroup(['name' => 'Weekly Group']);

        EqubGroup::where('name', 'Weekly Group')->first()
            ->activeRule->update(['contribution_frequency' => 'weekly']);

        $this->get('/groups?frequency=monthly')
            ->assertInertia(fn ($page) => $page->where('groups.total', 1)
                ->where('groups.data.0.id', $monthly->id)
            );
    }

    public function test_only_groups_with_free_slots_can_be_filtered(): void
    {
        $openGroup = $this->createGroup(['name' => 'Open Group']);
        $this->createGroup(['name' => 'Full Group']);

        EqubGroup::where('name', 'Full Group')->firstOrFail()->update(['max_members' => 0]);

        $this->get('/groups?has_slots=1')
            ->assertInertia(fn ($page) => $page->where('groups.total', 1)
                ->where('groups.data.0.id', $openGroup->id)
            );
    }

    public function test_public_group_detail_is_viewable_by_guests_without_sensitive_data(): void
    {
        $group = $this->createGroup();

        $this->get("/groups/{$group->id}")
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('groups')
                ->where('view', 'show')
                ->where('group.id', $group->id)
                ->where('canManage', false)
                ->where('isAuthenticated', false)
                ->where('canJoin', false)
                ->has('group.active_rule')
                ->missing('group.invite_code')
                ->missing('group.memberships')
                ->missing('group.requests')
                ->missing('group.staff_users')
                ->missing('group.created_by')
            );
    }

    public function test_authenticated_non_manager_receives_join_state_without_sensitive_data(): void
    {
        $group = $this->createGroup();
        $member = User::factory()->create();

        $this->actingAs($member)->get("/groups/{$group->id}")
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('groups')
                ->where('view', 'show')
                ->where('canManage', false)
                ->where('isAuthenticated', true)
                ->where('canJoin', true)
                ->missing('group.invite_code')
            );
    }

    public function test_private_group_detail_is_not_exposed_to_guests(): void
    {
        $group = $this->createGroup(['visibility' => GroupVisibility::Private]);

        $this->get("/groups/{$group->id}")->assertNotFound();
    }

    public function test_authorized_manager_sees_all_groups_and_invite_codes(): void
    {
        $group = $this->createGroup(['visibility' => GroupVisibility::Private]);
        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $this->actingAs($admin)->get('/groups')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('groups')
                ->where('view', 'index')
                ->where('canManage', true)
                ->where('isAuthenticated', true)
                ->where('groups.data.0.id', $group->id)
                ->has('groups.data.0.invite_code')
            );
    }

    public function test_authorized_manager_sees_the_group_workspace_data(): void
    {
        $group = $this->createGroup();
        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $this->actingAs($admin)->get("/groups/{$group->id}")
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('groups')
                ->where('view', 'show')
                ->where('canManage', true)
                ->where('isAuthenticated', true)
                ->has('group.invite_code')
                ->has('group.memberships')
                ->has('group.requests')
            );
    }

    public function test_legacy_explore_urls_redirect_to_the_single_groups_page(): void
    {
        $group = $this->createGroup();

        $this->get('/explore')->assertRedirect('/groups');
        $this->get("/explore/{$group->id}")->assertRedirect("/groups/{$group->id}");
    }
}
