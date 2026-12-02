<?php

namespace Tests\Feature\Admin;

use App\Models\PlatformSetting;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PlatformSettingTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_super_admin_can_update_platform_settings(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('super-admin');

        $response = $this->actingAs($admin)
            ->withSession(['auth.password_confirmed_at' => time()])
            ->put(route('admin.settings.update'), [
                'name' => 'Equb Platform',
                'support_email' => 'help@equb.test',
                'help_url' => 'https://help.equb.test',
                'default_currency' => 'ETB',
                'group_creation' => true,
            ]);

        $response->assertRedirect();

        $this->assertDatabaseHas('platform_settings', [
            'key' => 'platform.name',
            'value' => 'Equb Platform',
        ]);
        $this->assertDatabaseHas('platform_settings', [
            'key' => 'platform.support_email',
            'value' => 'help@equb.test',
        ]);
    }

    public function test_admin_cannot_update_platform_settings(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $this->actingAs($admin)
            ->withSession(['auth.password_confirmed_at' => time()])
            ->put(route('admin.settings.update'), [
                'name' => 'Should Fail',
                'support_email' => 'fail@equb.test',
                'help_url' => '',
                'default_currency' => 'ETB',
                'group_creation' => false,
            ])
            ->assertForbidden();

        $this->assertDatabaseMissing('platform_settings', [
            'key' => 'platform.name',
            'value' => 'Should Fail',
        ]);
    }

    public function test_platform_settings_are_seeded_with_defaults(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('super-admin');

        $this->actingAs($admin)
            ->get(route('admin.settings.index'))
            ->assertOk();

        $this->assertDatabaseHas('platform_settings', ['key' => 'platform.name']);
        $this->assertNotNull(PlatformSetting::where('key', 'platform.default_currency')->first());
    }
}
