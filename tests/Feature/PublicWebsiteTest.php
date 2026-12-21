<?php

namespace Tests\Feature;

use App\Enums\GroupStatus;
use App\Enums\GroupVisibility;
use App\Models\EqubGroup;
use App\Models\EqubGroupRule;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicWebsiteTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_public_website_pages_render_for_guests(): void
    {
        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('welcome')
                ->has('stats')
                ->has('featuredGroups')
            );

        $this->get(route('about'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('public/about')
                ->has('stats')
            );

        $this->get(route('services'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('public/services'));

        $this->get(route('how-to-start'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('public/how-to-start')
                ->has('featuredGroups')
            );
    }

    public function test_featured_groups_exclude_private_groups_and_hide_invite_codes(): void
    {
        $creator = User::factory()->create();

        $publicGroup = EqubGroup::create([
            'name' => 'Abren Enedeg Community',
            'group_code' => 'EQB-PUB-01',
            'invite_code' => 'SECRET-INV-1',
            'status' => GroupStatus::Active,
            'visibility' => GroupVisibility::Public,
            'location' => 'Addis Ababa',
            'max_members' => 25,
            'created_by_user_id' => $creator->id,
        ]);

        EqubGroupRule::create([
            'equb_group_id' => $publicGroup->id,
            'contribution_amount' => 5000,
            'contribution_frequency' => 'monthly',
            'expected_members' => 25,
            'initial_deposit_rounds' => 0,
            'initial_deposit_amount' => 0,
            'initial_deposit_treatment' => 'retained',
            'membership_mode' => 'auto_admit',
            'payout_commencement_rule' => 'deposit_completion_only',
            'rotation_method' => 'lottery',
            'is_active' => true,
            'version' => 1,
            'configured_by_user_id' => $creator->id,
        ]);

        EqubGroup::create([
            'name' => 'Hidden Private Circle',
            'group_code' => 'EQB-PRV-01',
            'invite_code' => 'SECRET-INV-2',
            'status' => GroupStatus::Active,
            'visibility' => GroupVisibility::Private,
            'location' => 'Addis Ababa',
            'max_members' => 10,
            'created_by_user_id' => $creator->id,
        ]);

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('welcome')
                ->where('stats.public_groups', 1)
                ->has('featuredGroups', 1)
                ->where('featuredGroups.0.id', $publicGroup->id)
                ->missing('featuredGroups.0.invite_code')
            );
    }

    public function test_authenticated_users_can_view_home_about_services_and_how_to_start(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->get(route('home'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('welcome'));
        $this->actingAs($user)->get(route('about'))->assertOk();
        $this->actingAs($user)->get(route('services'))->assertOk();
        $this->actingAs($user)->get(route('how-to-start'))->assertOk();
    }
}
