<?php

namespace Tests\Feature;

use App\Enums\GroupRole;
use App\Models\EqubGroup;
use App\Models\MemberProfile;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class JoinEqubTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_join_equb_page_renders_for_guests(): void
    {
        $this->get(route('join-equb'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('public/join-equb')
                ->where('selectedType', null)
                ->where('defaultTab', 'login'));

        $this->get(route('join-equb', ['type' => 'item', 'tab' => 'register']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('public/join-equb')
                ->where('selectedType', 'item')
                ->where('defaultTab', 'register'));
    }

    public function test_join_equb_page_forwards_selected_type_for_authenticated_users(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('join-equb', ['type' => 'company']))
            ->assertRedirect(route('join-equb.setup', ['type' => 'company']));
    }

    public function test_user_can_register_with_full_name_9_digit_phone_and_password(): void
    {
        $response = $this->post(route('join-equb.register'), [
            'full_name' => 'Abebe Kebede Tadesse',
            'phone_digits' => '911223344',
            'password' => 'SecretPass123!',
        ]);

        $response->assertRedirect(route('join-equb.setup'));
        $this->assertAuthenticated();

        $user = User::where('phone_normalized', '+251911223344')->first();
        $this->assertNotNull($user);
        $this->assertSame('Abebe Kebede Tadesse', $user->name);
        $this->assertTrue($user->hasRole('member'));

        $profile = MemberProfile::where('user_id', $user->id)->first();
        $this->assertNotNull($profile);
        $this->assertSame('+251911223344', $profile->phone_normalized);
    }

    public function test_registration_enforces_exact_9_digits_after_plus_251(): void
    {
        $this->post(route('join-equb.register'), [
            'full_name' => 'Short Phone',
            'phone_digits' => '91122334',
            'password' => 'SecretPass123!',
        ])->assertSessionHasErrors('phone_digits');

        $this->post(route('join-equb.register'), [
            'full_name' => 'Long Phone',
            'phone_digits' => '9112233445',
            'password' => 'SecretPass123!',
        ])->assertSessionHasErrors('phone_digits');

        $this->assertGuest();
    }

    public function test_user_can_login_with_phone_and_password(): void
    {
        $user = User::factory()->create([
            'phone' => '+251922334455',
            'password' => Hash::make('MySecret123!'),
        ]);

        $response = $this->post(route('join-equb.login'), [
            'phone_digits' => '922334455',
            'password' => 'MySecret123!',
        ]);

        $response->assertRedirect(route('join-equb.setup'));
        $this->assertAuthenticatedAs($user);
    }

    public function test_authenticated_user_can_create_equb_with_type_leader_and_phone_members(): void
    {
        $user = User::factory()->create([
            'name' => 'Dawit Alemu',
            'phone' => '+251911000111',
        ]);
        $user->assignRole('member');

        $response = $this->actingAs($user)->post(route('join-equb.store'), [
            'equb_type' => 'item',
            'equb_subtype' => 'Refrigerator',
            'name' => 'Bole Refrigerator Equb',
            'location' => 'Addis Ababa',
            'visibility' => 'public',
            'contribution_amount' => 5000,
            'contribution_frequency' => 'monthly',
            'duration_value' => 12,
            'duration_unit' => 'months',
            'rotation_method' => 'lottery',
            'leader_name' => 'Dawit Alemu',
            'leader_phone_digits' => '911000111',
            'leader_title' => 'Equb Leader',
            'members' => [
                ['full_name' => 'Dawit Alemu', 'phone_digits' => '911000111'],
                ['full_name' => 'Tigist Bekele', 'phone_digits' => '922000222'],
                ['full_name' => 'Yohannes Girma', 'phone_digits' => '933000333'],
            ],
        ]);

        $group = EqubGroup::where('name', 'Bole Refrigerator Equb')->first();
        $this->assertNotNull($group);
        $response->assertRedirect(route('my-equb.show', $group));

        $this->assertSame('item', $group->equb_type);
        $this->assertSame('Refrigerator', $group->equb_subtype);
        $this->assertSame(12, $group->duration_value);
        $this->assertSame('months', $group->duration_unit);
        $this->assertSame('Dawit Alemu', $group->leader_name);
        $this->assertSame('+251911000111', $group->leader_phone_normalized);
        $this->assertSame(3, $group->activeMemberships()->count());

        $leaderMembership = $group->memberships()
            ->whereHas('memberProfile', fn ($q) => $q->where('phone_normalized', '+251911000111'))
            ->first();
        $this->assertSame(GroupRole::Organizer, $leaderMembership?->role);
        $this->assertTrue($user->hasGroupPermission($group, 'groups.view_any'));
    }

    public function test_user_can_create_custom_equb_type_and_work_type(): void
    {
        $user = User::factory()->create(['phone' => '+251944000444']);
        $user->assignRole('member');

        $this->actingAs($user)->post(route('join-equb.store'), [
            'equb_type' => 'custom',
            'equb_subtype' => 'Wedding Celebration Equb',
            'name' => 'Selam Wedding Circle',
            'contribution_amount' => 2500,
            'contribution_frequency' => 'weekly',
            'duration_value' => 20,
            'duration_unit' => 'weeks',
            'rotation_method' => 'predetermined',
            'leader_name' => 'Selamawit Tadesse',
            'leader_phone_digits' => '944000444',
            'members' => [
                ['full_name' => 'Selamawit Tadesse', 'phone_digits' => '944000444'],
                ['full_name' => 'Mekdes Haile', 'phone_digits' => '955000555'],
            ],
        ])->assertRedirect();

        $group = EqubGroup::where('name', 'Selam Wedding Circle')->first();
        $this->assertNotNull($group);
        $this->assertSame('custom', $group->equb_type);
        $this->assertSame('Wedding Celebration Equb', $group->equb_subtype);
    }
}
