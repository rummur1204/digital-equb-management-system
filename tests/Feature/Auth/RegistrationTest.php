<?php

namespace Tests\Feature\Auth;

use App\Enums\KycStatus;
use App\Models\MemberProfile;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

/**
 * Public self-registration: visitors create their own member account,
 * profile, identity record and guarantor, then request to join a group.
 */
class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_screen_is_available(): void
    {
        $response = $this->get('/register');

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page->component('auth/register'));
    }

    public function test_new_users_can_register_publicly(): void
    {
        $this->seed(RolesAndPermissionsSeeder::class);

        $response = $this->post('/register', $this->registrationPayload());

        $this->assertAuthenticated();
        $response->assertRedirect(route('dashboard', absolute: false));

        $dashResponse = $this->get('/dashboard');
        $dashResponse->assertOk();

        $user = User::where('email', 'test@example.com')->first();

        $this->assertNotNull($user);
        $this->assertTrue($user->hasRole('member'));
        $this->assertTrue($user->hasVerifiedEmail());

        $profile = MemberProfile::where('user_id', $user->id)->first();
        $this->assertNotNull($profile);
        $this->assertSame('Test', $profile->first_name);
        $this->assertSame('Test Middle User', $user->name);
        $this->assertSame('Addis Ababa', $profile->address_city);
        $this->assertSame('Engineer', $profile->occupation);
        $this->assertSame(KycStatus::Unverified, $profile->kyc_status);

        $this->assertDatabaseHas('member_identifications', [
            'member_profile_id' => $profile->id,
            'id_type' => 'national_id',
            'id_number' => '123456789',
            'is_primary' => 1,
        ]);

        $guarantor = $profile->guarantors()->first();
        $this->assertNotNull($guarantor);
        $this->assertSame('Guarantor', $guarantor->guarantor_first_name);
        $this->assertSame('Person', $guarantor->guarantor_last_name);
        $this->assertSame('Relative', $guarantor->guarantor_relationship);
        $this->assertTrue($guarantor->is_primary);
    }

    public function test_registration_can_store_an_optional_second_guarantor(): void
    {
        $this->seed(RolesAndPermissionsSeeder::class);

        $this->post('/register', $this->registrationPayload([
            'guarantor_2_first_name' => 'Second',
            'guarantor_2_last_name' => 'Guarantor',
            'guarantor_2_phone' => '0923456789',
            'guarantor_2_relationship' => 'Friend',
            'guarantor_2_address' => 'Bole, Addis Ababa',
            'guarantor_2_id_type' => 'kebele_id',
            'guarantor_2_id_number' => 'KEB-456',
        ]))->assertRedirect(route('dashboard', absolute: false));

        $profile = MemberProfile::where('user_id', User::where('email', 'test@example.com')->value('id'))->first();

        $this->assertNotNull($profile);
        $this->assertSame(2, $profile->guarantors()->count());
        $this->assertDatabaseHas('member_guarantors', [
            'member_profile_id' => $profile->id,
            'guarantor_first_name' => 'Second',
            'guarantor_last_name' => 'Guarantor',
            'is_primary' => 0,
        ]);
    }

    public function test_registration_allows_reusing_email_and_phone_for_multiple_members(): void
    {
        $this->seed(RolesAndPermissionsSeeder::class);

        User::factory()->create(['email' => 'shared@example.com', 'phone' => '0912345678']);

        $response = $this->post('/register', $this->registrationPayload([
            'email' => 'shared@example.com',
            'phone' => '0912345678',
        ]));

        $this->assertAuthenticated();
        $response->assertRedirect(route('dashboard', absolute: false));
        $this->assertSame(2, User::where('email', 'shared@example.com')->count());
        $this->assertSame(1, MemberProfile::where('email', 'shared@example.com')->count());
    }

    public function test_registration_requires_accepting_terms(): void
    {
        $this->seed(RolesAndPermissionsSeeder::class);

        $payload = $this->registrationPayload([
            'email' => 'noterms@example.com',
            'phone' => '0912345678',
        ]);
        unset($payload['terms']);

        $response = $this->post('/register', $payload);

        $response->assertSessionHasErrors(['terms']);
        $this->assertGuest();
    }

    public function test_registration_requires_a_primary_guarantor(): void
    {
        $this->seed(RolesAndPermissionsSeeder::class);

        $payload = $this->registrationPayload([
            'email' => 'noguarantor@example.com',
            'phone' => '0912345678',
        ]);
        unset($payload['guarantor_1_first_name']);

        $response = $this->post('/register', $payload);

        $response->assertSessionHasErrors(['guarantor_1_first_name']);
        $this->assertGuest();
    }

    protected function setUp(): void
    {
        parent::setUp();

        // Avoid Spatie permission cache bleeding between tests.
        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function registrationPayload(array $overrides = []): array
    {
        return array_merge([
            'first_name' => 'Test',
            'middle_name' => 'Middle',
            'last_name' => 'User',
            'email' => 'test@example.com',
            'phone' => '0912345678',
            'alternative_phone' => '0911111111',
            'date_of_birth' => '1990-01-01',
            'gender' => 'male',
            'occupation' => 'Engineer',
            'address_city' => 'Addis Ababa',
            'address_subcity' => 'Bole',
            'address_woreda' => '03',
            'address_house_no' => '12',
            'id_type' => 'national_id',
            'id_number' => '123456789',
            'issuing_authority' => 'NID Authority',
            'guarantor_1_first_name' => 'Guarantor',
            'guarantor_1_middle_name' => 'Middle',
            'guarantor_1_last_name' => 'Person',
            'guarantor_1_phone' => '0912345679',
            'guarantor_1_relationship' => 'Relative',
            'guarantor_1_address' => 'Bole, Addis Ababa',
            'guarantor_1_id_type' => 'national_id',
            'guarantor_1_id_number' => '987654321',
            'guarantor_1_occupation' => 'Teacher',
            'password' => 'password',
            'password_confirmation' => 'password',
            'terms' => '1',
        ], $overrides);
    }
}
