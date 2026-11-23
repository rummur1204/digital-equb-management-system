<?php

namespace Tests\Feature\Administration;

use App\Enums\UserStatus;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class UserCrudTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_an_administrator_can_view_a_user_profile(): void
    {
        $actor = $this->superAdmin();
        $target = User::factory()->create(['name' => 'Dawit Tesfaye']);

        $this->actingAs($actor)
            ->get(route('admin.users.show', $target))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/users/show')
                ->where('managedUser.id', $target->id)
                ->where('managedUser.name', 'Dawit Tesfaye'),
            );
    }

    public function test_an_administrator_can_archive_and_restore_a_user(): void
    {
        $actor = $this->superAdmin();
        $target = User::factory()->create();

        $this->actingAs($actor)
            ->withSession(['auth.password_confirmed_at' => time()])
            ->delete(route('admin.users.destroy', $target))
            ->assertRedirect(route('admin.users.index'));

        $this->assertSoftDeleted('users', ['id' => $target->id]);

        $archived = User::withTrashed()->findOrFail($target->id);
        $this->assertSame(UserStatus::Inactive, $archived->status);

        $this->actingAs($actor)
            ->withSession(['auth.password_confirmed_at' => time()])
            ->post(route('admin.users.restore', $target->id))
            ->assertRedirect();

        $this->assertNotSoftDeleted('users', ['id' => $target->id]);
        $this->assertSame(
            UserStatus::Inactive,
            User::findOrFail($target->id)->status,
        );
    }

    public function test_a_new_account_can_reuse_an_archived_email(): void
    {
        $actor = $this->superAdmin();
        $archived = User::factory()->create(['email' => 'shared@example.com']);

        $this->actingAs($actor)
            ->withSession(['auth.password_confirmed_at' => time()])
            ->delete(route('admin.users.destroy', $archived))
            ->assertRedirect(route('admin.users.index'));

        $this->actingAs($actor)
            ->withSession(['auth.password_confirmed_at' => time()])
            ->post(route('admin.users.store'), [
                'name' => 'New Account',
                'email' => 'shared@example.com',
                'phone' => '',
                'roles' => ['member'],
            ])
            ->assertRedirect(route('admin.users.index'));

        $this->assertDatabaseCount('users', 3);
        $this->assertSame(1, User::where('email', 'shared@example.com')->count());
        $this->assertTrue(
            User::where('email', 'shared@example.com')->firstOrFail()->hasVerifiedEmail(),
        );
        $this->assertSoftDeleted('users', ['id' => $archived->id]);
    }

    public function test_an_archived_email_cannot_be_restored_while_an_active_account_uses_it(): void
    {
        $actor = $this->superAdmin();
        $archived = User::factory()->create(['email' => 'shared@example.com']);

        $this->actingAs($actor)
            ->withSession(['auth.password_confirmed_at' => time()])
            ->delete(route('admin.users.destroy', $archived))
            ->assertRedirect(route('admin.users.index'));

        User::factory()->create(['email' => 'shared@example.com']);

        $this->actingAs($actor)
            ->withSession(['auth.password_confirmed_at' => time()])
            ->post(route('admin.users.restore', $archived->id))
            ->assertSessionHasErrors('user');

        $this->assertSoftDeleted('users', ['id' => $archived->id]);
    }

    public function test_archived_users_require_the_archived_filter(): void
    {
        $actor = $this->superAdmin();
        $target = User::factory()->create();
        $target->delete();

        $this->actingAs($actor)
            ->get(route('admin.users.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/users/index')
                ->where('users.total', 1)
                ->where('users.data.0.id', $actor->id),
            );

        $this->actingAs($actor)
            ->get(route('admin.users.index', ['trashed' => 'archived']))
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/users/index')
                ->where('users.total', 1)
                ->where('users.data.0.id', $target->id),
            );
    }

    public function test_an_administrator_cannot_archive_their_own_account(): void
    {
        $actor = $this->superAdmin();

        $this->actingAs($actor)
            ->withSession(['auth.password_confirmed_at' => time()])
            ->delete(route('admin.users.destroy', $actor))
            ->assertForbidden();

        $this->assertNotSoftDeleted('users', ['id' => $actor->id]);
    }

    public function test_an_admin_cannot_archive_a_super_admin(): void
    {
        $actor = User::factory()->create();
        $actor->assignRole('admin');
        $target = $this->superAdmin();

        $this->actingAs($actor)
            ->withSession(['auth.password_confirmed_at' => time()])
            ->delete(route('admin.users.destroy', $target))
            ->assertForbidden();

        $this->assertNotSoftDeleted('users', ['id' => $target->id]);
    }

    private function superAdmin(): User
    {
        $user = User::factory()->create();
        $user->assignRole('super-admin');

        return $user;
    }
}
