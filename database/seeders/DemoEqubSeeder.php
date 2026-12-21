<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\ContributionFrequency;
use App\Enums\GroupRole;
use App\Enums\GroupVisibility;
use App\Enums\KycStatus;
use App\Enums\MemberStatus;
use App\Enums\RotationMethod;
use App\Enums\UserStatus;
use App\Models\EqubGroup;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\EqubGroupService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoEqubSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(RolesAndPermissionsSeeder::class);

        $admin = User::updateOrCreate(
            ['email' => 'admin@gmail.com'],
            [
                'name' => 'System Administrator',
                'phone' => '+251911000001',
                'password' => Hash::make('password'),
                'status' => UserStatus::Active,
                'email_verified_at' => now(),
                'must_change_password' => false,
            ],
        );
        $admin->syncRoles(['super-admin']);

        $demoMemberUser = User::firstOrCreate(
            ['email' => 'abebe@equb.local'],
            [
                'name' => 'Abebe Kebede Tadesse',
                'phone' => '+251911223344',
                'password' => Hash::make('Password@123'),
                'status' => UserStatus::Active,
                'email_verified_at' => now(),
                'must_change_password' => false,
            ],
        );
        $demoMemberUser->assignRole('member');

        MemberProfile::firstOrCreate(
            ['phone_normalized' => '+251911223344'],
            [
                'user_id' => $demoMemberUser->id,
                'member_number' => 'DEMO-M-000',
                'first_name' => 'Abebe',
                'middle_name' => 'Kebede',
                'last_name' => 'Tadesse',
                'phone' => '+251911223344',
                'email' => 'abebe@equb.local',
                'status' => MemberStatus::Active,
                'kyc_status' => KycStatus::Verified,
                'address_city' => 'Addis Ababa',
                'created_by_user_id' => $admin->id,
            ],
        );

        $groupService = app(EqubGroupService::class);

        $demos = [
            [
                'name' => 'Bole Home Refrigerator Equb',
                'description' => 'Monthly item Equb helping families acquire modern refrigerators without interest.',
                'equb_type' => 'item',
                'equb_subtype' => 'Refrigerator',
                'category' => 'Item: Refrigerator',
                'location' => 'Bole, Addis Ababa',
                'max_members' => 10,
                'amount' => 6000,
                'frequency' => ContributionFrequency::Monthly->value,
                'round_length_days' => 30,
                'duration_value' => 10,
                'duration_unit' => 'months',
                'rotation_method' => RotationMethod::Lottery->value,
                'leader_name' => 'Dawit Tesfaye',
                'leader_phone' => '+251911223340',
                'leader_title' => 'Equb Leader',
                'members' => [
                    ['Dawit Tesfaye', '+251911223340'],
                    ['Tigist Bekele', '+251911223345'],
                    ['Yohannes Girma', '+251911223346'],
                    ['Hanna Mulugeta', '+251911223347'],
                    ['Biniyam Haile', '+251911223348'],
                ],
            ],
            [
                'name' => 'Ethio Tech Staff Unity Equb',
                'description' => 'Workplace company Equb for office staff savings and emergency capital.',
                'equb_type' => 'company',
                'equb_subtype' => 'Company Staff Equb',
                'category' => 'Company: Company Staff Equb',
                'location' => 'Kazanchis, Addis Ababa',
                'max_members' => 12,
                'amount' => 10000,
                'frequency' => ContributionFrequency::Monthly->value,
                'round_length_days' => 30,
                'duration_value' => 12,
                'duration_unit' => 'months',
                'rotation_method' => RotationMethod::Lottery->value,
                'leader_name' => 'Selamawit Bekele',
                'leader_phone' => '+251922334455',
                'leader_title' => 'HR & Equb Leader',
                'members' => [
                    ['Selamawit Bekele', '+251922334455'],
                    ['Bereket Solomon', '+251922334456'],
                    ['Rahel Alemayehu', '+251922334457'],
                    ['Natnael Desta', '+251922334458'],
                    ['Eyerusalem Tsegaye', '+251922334459'],
                    ['Samuel Fikadu', '+251922334460'],
                ],
            ],
            [
                'name' => 'Addis Drivers Unity Equb',
                'description' => 'Weekly Equb circle tailored for taxi, ride-share, and commercial drivers.',
                'equb_type' => 'work_type',
                'equb_subtype' => 'Driver (Taxi / Ride / Truck)',
                'category' => 'Work: Driver (Taxi / Ride / Truck)',
                'location' => 'Megenagna, Addis Ababa',
                'max_members' => 16,
                'amount' => 2500,
                'frequency' => ContributionFrequency::Weekly->value,
                'round_length_days' => 7,
                'duration_value' => 16,
                'duration_unit' => 'weeks',
                'rotation_method' => RotationMethod::Lottery->value,
                'leader_name' => 'Getachew Tadesse',
                'leader_phone' => '+251933445566',
                'leader_title' => 'Drivers Coordinator',
                'members' => [
                    ['Getachew Tadesse', '+251933445566'],
                    ['Mekonnen Chala', '+251933445567'],
                    ['Teshale Lema', '+251933445568'],
                    ['Birhanu Gemechu', '+251933445569'],
                    ['Tariku Melaku', '+251933445570'],
                    ['Fikru Assefa', '+251933445571'],
                ],
            ],
            [
                'name' => 'Mercato Traders Capital Equb',
                'description' => 'Custom merchant Equb built for shop restocking and inventory expansion every 15 days.',
                'equb_type' => 'custom',
                'equb_subtype' => 'Merchant Expansion Equb',
                'category' => 'Merchant Expansion Equb',
                'location' => 'Mercato, Addis Ababa',
                'max_members' => 12,
                'amount' => 15000,
                'frequency' => ContributionFrequency::FifteenDays->value,
                'round_length_days' => 15,
                'duration_value' => 12,
                'duration_unit' => 'rounds',
                'rotation_method' => RotationMethod::Predetermined->value,
                'leader_name' => 'Kedija Muhidin',
                'leader_phone' => '+251944556677',
                'leader_title' => 'Circle Leader',
                'members' => [
                    ['Kedija Muhidin', '+251944556677'],
                    ['Abdurazak Ahmed', '+251944556678'],
                    ['Seid Mohamed', '+251944556679'],
                    ['Zeynel Shawil', '+251944556680'],
                    ['Mersha Hussen', '+251944556681'],
                ],
            ],
        ];

        $memberCounter = 1;

        foreach ($demos as $demo) {
            if (EqubGroup::where('name', $demo['name'])->exists()) {
                continue;
            }

            $group = $groupService->createGroup(
                groupData: [
                    'name' => $demo['name'],
                    'description' => $demo['description'],
                    'category' => $demo['category'],
                    'location' => $demo['location'],
                    'visibility' => GroupVisibility::Public->value,
                    'max_members' => $demo['max_members'],
                ],
                ruleData: [
                    'contribution_amount' => $demo['amount'],
                    'contribution_frequency' => $demo['frequency'],
                    'round_length_days' => $demo['round_length_days'],
                    'expected_members' => $demo['max_members'],
                    'initial_deposit_rounds' => 0,
                    'initial_deposit_amount' => 0,
                    'rotation_method' => $demo['rotation_method'],
                    'share_based' => true,
                    'allow_partial_contributions' => true,
                ],
                creator: $admin,
            );

            $group->update([
                'equb_type' => $demo['equb_type'],
                'equb_subtype' => $demo['equb_subtype'],
                'duration_value' => $demo['duration_value'],
                'duration_unit' => $demo['duration_unit'],
                'leader_name' => $demo['leader_name'],
                'leader_phone' => $demo['leader_phone'],
                'leader_phone_normalized' => $demo['leader_phone'],
                'leader_title' => $demo['leader_title'],
            ]);

            foreach ($demo['members'] as $index => [$fullName, $phone]) {
                $parts = preg_split('/\s+/', trim($fullName)) ?: [$fullName];
                $firstName = $parts[0] ?? 'Member';
                $middleName = $parts[1] ?? '';
                $lastName = isset($parts[2]) ? implode(' ', array_slice($parts, 2)) : 'Equb';

                $profile = MemberProfile::firstOrCreate(
                    ['phone_normalized' => $phone],
                    [
                        'member_number' => sprintf('DEMO-M-%03d', $memberCounter++),
                        'first_name' => $firstName,
                        'middle_name' => $middleName,
                        'last_name' => $lastName,
                        'phone' => $phone,
                        'status' => MemberStatus::Active,
                        'kyc_status' => KycStatus::Verified,
                        'address_city' => 'Addis Ababa',
                        'created_by_user_id' => $admin->id,
                    ],
                );

                $groupService->enrollMember(
                    group: $group,
                    profile: $profile,
                    role: $phone === $demo['leader_phone'] ? GroupRole::Organizer : GroupRole::Member,
                    payoutOrder: $demo['rotation_method'] === RotationMethod::Predetermined->value ? $index + 1 : null,
                    actor: $admin,
                );
            }
        }
    }
}
