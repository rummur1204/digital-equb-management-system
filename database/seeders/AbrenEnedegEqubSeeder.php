<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\ContributionFrequency;
use App\Enums\GroupRole;
use App\Enums\GroupVisibility;
use App\Enums\KycStatus;
use App\Enums\MemberStatus;
use App\Enums\RotationMethod;
use App\Models\EqubGroup;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\EqubGroupService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AbrenEnedegEqubSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(RolesAndPermissionsSeeder::class);

        $organizer = User::firstOrCreate(
            ['email' => 'organizer@abrenenedeg.local'],
            [
                'name' => 'Abren Enedeg Organizer',
                'phone' => '+251911000000',
                'password' => Hash::make('Password@123'),
                'email_verified_at' => now(),
            ]
        );
        $organizer->assignRole('organizer');

        $existing = EqubGroup::where('name', 'Abren Enedeg Equb')->first();
        if ($existing) {
            $this->command?->info("Group 'Abren Enedeg Equb' already exists (ID: {$existing->id}).");

            return;
        }

        $groupService = app(EqubGroupService::class);

        $group = $groupService->createGroup(
            groupData: [
                'name' => 'Abren Enedeg Equb',
                'description' => 'Abren Enedeg community Equb with flexible member contribution amounts (base full share: 40,000 ETB).',
                'category' => 'Community',
                'location' => 'Addis Ababa',
                'visibility' => GroupVisibility::Public->value,
                'max_members' => 50,
            ],
            ruleData: [
                'contribution_amount' => 40000,
                'contribution_frequency' => ContributionFrequency::FifteenDays->value,
                'round_length_days' => 15,
                'share_based' => true,
                'min_share_units' => 0.25,
                'max_share_units' => 5.00,
                'expected_members' => 47,
                'initial_deposit_rounds' => 0,
                'initial_deposit_amount' => 0,
                'rotation_method' => RotationMethod::Lottery->value,
                'allow_partial_contributions' => true,
                'late_penalty_enabled' => true,
                'late_penalty_grace_days' => 2,
            ],
            creator: $organizer,
        );

        $members = [
            ['Jambo Abebe', 160000],
            ['Ebisa Abebe', 80000],
            ['Miki Abag', 40000],
            ['Abdurazak Muhidin', 80000],
            ['Tilahu Demese', 100000],
            ['Zeynel Shawil', 40000],
            ['Maru Gobeze', 120000],
            ['Simegn Sisay', 80000],
            ['Lemi Chala', 80000],
            ['Shafi Ahmedin', 80000],
            ['Rejeb Geremu', 200000],
            ['Gedion Zelalem', 80000],
            ['Kedija Muhidin', 40000],
            ['Seid Mohamed', 20000],
            ['Huseniya Birhanu', 20000],
            ['Selamawit Tulu', 40000],
            ['Kiya Negash', 40000],
            ['Fenan Tesfa', 40000],
            ['Mersha Mohamed', 20000],
            ['Ferede Melak', 20000],
            ['Anwer Adem', 20000],
            ['Sefina Deltamo', 20000],
            ['Molash Tadese', 40000],
            ['Ayelech Taye', 80000],
            ['Teshale Lema', 40000],
            ['Teshale Kebede', 20000],
            ['Debela Lema', 20000],
            ['Tigist Fikadu', 40000],
            ['Rome Adane', 20000],
            ['Simachew Terefa', 20000],
            ['Birhanu Gemechu', 40000],   
            ['Geremu Zegene', 10000],
            ['Wubalem Debebe', 10000],
            ['Esmael Ahmed', 10000],
            ['Abera Demena', 20000],
            ['Kidanu Gurmesa', 20000],
            ['Abebe Shawul', 20000],
            ['Abera Birhan', 20000],
            ['Ashenafi Geletu', 10000],
            ['Biranu Areb', 10000],
            ['Tesfaye Beshada', 40000],
            ['Melak Alem', 80000],
            ['Nursefa Geremu', 40000],
            ['Seid Shifa', 10000],
            ['Temesgen Merdasa', 10000],
            ['Zaki Nasir', 20000],
            ['Feleke Tesema', 40000],
        ];

        foreach ($members as $index => [$fullName, $amount]) {
            $num = $index + 1;
            $parts = preg_split('/\s+/', trim($fullName)) ?: [$fullName];
            $firstName = $parts[0] ?? 'Member';
            $lastName = $parts[1] ?? 'Equb';
            $phone = sprintf('0988%06d', $num);
            $phoneNormalized = '+251'.substr($phone, 1);

            $profile = MemberProfile::firstOrCreate(
                ['phone_normalized' => $phoneNormalized],
                [
                    'member_number' => sprintf('AE-M-%03d', $num),
                    'first_name' => $firstName,
                    'middle_name' => '',
                    'last_name' => $lastName,
                    'phone' => $phone,
                    'status' => MemberStatus::Active,
                    'kyc_status' => KycStatus::Verified,
                    'address_city' => 'Addis Ababa',
                    'created_by_user_id' => $organizer->id,
                ]
            );

            $groupService->enrollMember(
                group: $group,
                profile: $profile,
                role: GroupRole::Member,
                actor: $organizer,
                preferredContributionAmount: (float) $amount,
            );
        }

        $this->command?->info("Created & activated 'Abren Enedeg Equb' ({$group->group_code}) with 47 members.");
    }
}
