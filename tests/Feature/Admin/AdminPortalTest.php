<?php

namespace Tests\Feature\Admin;

use App\Models\EqubGroup;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminPortalTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_guests_visiting_admin_are_redirected_to_admin_login(): void
    {
        $this->get('/admin')->assertRedirect(route('admin.login'));
        $this->get('/admin/users')->assertRedirect(route('admin.login'));
    }

    public function test_admin_login_page_renders(): void
    {
        $this->get(route('admin.login'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('admin/login'));
    }

    public function test_member_role_cannot_access_admin_portal_or_login_at_admin(): void
    {
        $member = User::factory()->create([
            'email' => 'member@equb.test',
            'password' => Hash::make('Secret123!'),
        ]);
        $member->assignRole('member');

        $this->actingAs($member)->get('/admin')->assertForbidden();

        $this->post(route('admin.login.store'), [
            'identifier' => 'member@equb.test',
            'password' => 'Secret123!',
        ])->assertSessionHasErrors('identifier');
    }

    public function test_admin_can_sign_in_via_admin_login_and_view_admin_control_center(): void
    {
        $admin = User::factory()->create([
            'email' => 'super@equb.test',
            'password' => Hash::make('AdminPass123!'),
        ]);
        $admin->assignRole('super-admin');

        EqubGroup::create([
            'name' => 'Test Item Equb',
            'group_code' => 'EQB-ADM-01',
            'equb_type' => 'item',
            'equb_subtype' => 'Refrigerator',
            'leader_name' => 'Kebede Alemu',
            'leader_phone' => '+251911223344',
            'duration_value' => 12,
            'duration_unit' => 'months',
            'max_members' => 10,
            'created_by_user_id' => $admin->id,
        ]);

        $this->post(route('admin.login.store'), [
            'identifier' => 'super@equb.test',
            'password' => 'AdminPass123!',
        ])->assertRedirect(route('admin.dashboard'));

        $this->get('/admin')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('admin/index')
                ->where('stats.total_groups', 1)
                ->where('equbTypeBreakdown.item', 1)
                ->where('groups.0.leader_name', 'Kebede Alemu')
            );
    }
}
