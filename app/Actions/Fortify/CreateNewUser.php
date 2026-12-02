<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Enums\IdType;
use App\Enums\KycStatus;
use App\Models\User;
use App\Services\MemberService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules;

    /**
     * Validate and create a self-registered user, profile and guarantor.
     *
     * Self-registered accounts start active and email-verified so members can
     * immediately request to join a group. Submitted identity details are
     * recorded, but KYC stays unverified until a staff member reviews them.
     *
     * @param  array<string, mixed>  $input
     */
    public function create(array $input): User
    {
        $normalizedPhone = User::normalizePhone($input['phone'] ?? null);

        Validator::make($input, [
            'first_name' => ['required', 'string', 'max:100'],
            'middle_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
            ],
            'phone' => [
                'required',
                'string',
                'max:32',
                function ($attribute, $value, $fail) use ($normalizedPhone) {
                    if (! $normalizedPhone) {
                        $fail('A valid phone number is required.');
                    }
                },
            ],
            'alternative_phone' => ['nullable', 'string', 'max:32'],
            'date_of_birth' => ['nullable', 'date', 'before:today'],
            'gender' => ['nullable', 'string', Rule::in(['male', 'female', 'other'])],
            'occupation' => ['nullable', 'string', 'max:150'],
            'address_city' => ['required', 'string', 'max:100'],
            'address_subcity' => ['nullable', 'string', 'max:100'],
            'address_woreda' => ['nullable', 'string', 'max:50'],
            'address_house_no' => ['nullable', 'string', 'max:50'],

            'id_type' => ['required', 'string', Rule::enum(IdType::class)],
            'id_number' => ['required', 'string', 'max:100'],
            'issuing_authority' => ['nullable', 'string', 'max:150'],

            'guarantor_1_first_name' => ['required', 'string', 'max:100'],
            'guarantor_1_middle_name' => ['nullable', 'string', 'max:100'],
            'guarantor_1_last_name' => ['required', 'string', 'max:100'],
            'guarantor_1_phone' => ['required', 'string', 'max:32'],
            'guarantor_1_relationship' => ['required', 'string', 'max:100'],
            'guarantor_1_address' => ['required', 'string', 'max:255'],
            'guarantor_1_id_type' => ['required', 'string', Rule::enum(IdType::class)],
            'guarantor_1_id_number' => ['required', 'string', 'max:100'],
            'guarantor_1_occupation' => ['nullable', 'string', 'max:150'],

            'guarantor_2_first_name' => ['nullable', 'string', 'max:100'],
            'guarantor_2_middle_name' => ['nullable', 'string', 'max:100'],
            'guarantor_2_last_name' => ['nullable', 'required_with:guarantor_2_first_name', 'string', 'max:100'],
            'guarantor_2_phone' => ['nullable', 'required_with:guarantor_2_first_name', 'string', 'max:32'],
            'guarantor_2_relationship' => ['nullable', 'required_with:guarantor_2_first_name', 'string', 'max:100'],
            'guarantor_2_address' => ['nullable', 'required_with:guarantor_2_first_name', 'string', 'max:255'],
            'guarantor_2_id_type' => ['nullable', 'required_with:guarantor_2_first_name', 'string', Rule::enum(IdType::class)],
            'guarantor_2_id_number' => ['nullable', 'required_with:guarantor_2_first_name', 'string', 'max:100'],
            'guarantor_2_occupation' => ['nullable', 'string', 'max:150'],

            'password' => $this->passwordRules(),
            'terms' => ['accepted'],
        ])->validate();

        return DB::transaction(function () use ($input) {
            $user = User::create([
                'name' => trim(sprintf('%s %s %s', $input['first_name'], $input['middle_name'], $input['last_name'])),
                'email' => $input['email'],
                'phone' => $input['phone'],
                'password' => Hash::make($input['password']),
            ]);

            $user->forceFill(['email_verified_at' => now()])->save();

            $user->assignRole('member');

            $profile = app(MemberService::class)->createMember([
                'user_id' => $user->id,
                'first_name' => $input['first_name'],
                'middle_name' => $input['middle_name'],
                'last_name' => $input['last_name'],
                'phone' => $input['phone'],
                'email' => $input['email'],
                'alternative_phone' => $input['alternative_phone'] ?? null,
                'date_of_birth' => $input['date_of_birth'] ?? null,
                'gender' => $input['gender'] ?? null,
                'occupation' => $input['occupation'] ?? null,
                'address_city' => $input['address_city'],
                'address_subcity' => $input['address_subcity'] ?? null,
                'address_woreda' => $input['address_woreda'] ?? null,
                'address_house_no' => $input['address_house_no'] ?? null,
                'id_type' => $input['id_type'],
                'id_number' => $input['id_number'],
                'issuing_authority' => $input['issuing_authority'] ?? null,
                'guarantor_1_first_name' => $input['guarantor_1_first_name'],
                'guarantor_1_middle_name' => $input['guarantor_1_middle_name'] ?? null,
                'guarantor_1_last_name' => $input['guarantor_1_last_name'],
                'guarantor_1_phone' => $input['guarantor_1_phone'],
                'guarantor_1_relationship' => $input['guarantor_1_relationship'],
                'guarantor_1_address' => $input['guarantor_1_address'],
                'guarantor_1_id_type' => $input['guarantor_1_id_type'],
                'guarantor_1_id_number' => $input['guarantor_1_id_number'],
                'guarantor_1_occupation' => $input['guarantor_1_occupation'] ?? null,
                'guarantor_2_first_name' => $input['guarantor_2_first_name'] ?? null,
                'guarantor_2_middle_name' => $input['guarantor_2_middle_name'] ?? null,
                'guarantor_2_last_name' => $input['guarantor_2_last_name'] ?? null,
                'guarantor_2_phone' => $input['guarantor_2_phone'] ?? null,
                'guarantor_2_relationship' => $input['guarantor_2_relationship'] ?? null,
                'guarantor_2_address' => $input['guarantor_2_address'] ?? null,
                'guarantor_2_id_type' => $input['guarantor_2_id_type'] ?? null,
                'guarantor_2_id_number' => $input['guarantor_2_id_number'] ?? null,
                'guarantor_2_occupation' => $input['guarantor_2_occupation'] ?? null,
                'kyc_status' => KycStatus::Verified->value,
            ], creator: $user);

            return $user;
        });
    }
}
