<?php

namespace Tests\Feature\Membership;

use App\Enums\GroupStatus;
use App\Enums\GroupVisibility;
use App\Enums\MembershipMode;
use App\Enums\MembershipStatus;
use App\Models\EqubGroup;
use App\Models\MembershipRequest;
use App\Models\User;
use App\Services\EqubGroupService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class MembershipRequestTest extends TestCase
{
    use RefreshDatabase;

    protected User $creator;

    protected EqubGroupService $groupService;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $this->groupService = app(EqubGroupService::class);
        $this->creator = $this->createUserWithProfile('creator@example.com', '0911000001');
    }

    protected function createUserWithProfile(string $email, string $phone): User
    {
        $user = User::factory()->create([
            'email' => $email,
            'phone' => $phone,
            'email_verified_at' => now(),
        ]);
        $user->assignRole('member');

        // Self-registered users get a linked member profile (as CreateNewUser does).
        $profile = $user->memberProfile()->create([
            'member_number' => 'EQB-M-'.uniqid(),
            'first_name' => 'Test',
            'middle_name' => 'Middle',
            'last_name' => 'User',
            'phone' => $phone,
            'phone_normalized' => '+2519'.substr($phone, -8),
            'email' => $email,
        ]);
        $profile->refresh();

        return $user;
    }

    protected function createGroupWithRule(array $groupAttributes = [], array $ruleAttributes = []): EqubGroup
    {
        $group = $this->groupService->createGroup(
            groupData: array_merge([
                'name' => 'Uptown Equb',
                'category' => 'Community',
                'location' => 'Addis Ababa',
                'visibility' => GroupVisibility::Public->value,
                'max_members' => 10,
            ], $groupAttributes),
            ruleData: array_merge([
                'contribution_amount' => 1000.00,
                'contribution_frequency' => 'monthly',
                'expected_members' => 10,
                'initial_deposit_rounds' => 2,
                'initial_deposit_amount' => 500.00,
                'initial_deposit_treatment' => 'retained',
                'membership_mode' => MembershipMode::ApprovalRequired->value,
                'payout_commencement_rule' => 'deposit_completion_and_date',
                'rotation_method' => 'lottery',
            ], $ruleAttributes),
            creator: $this->creator,
        );

        // Move out of draft so the group accepts join requests.
        $group->update(['status' => GroupStatus::Registration]);

        return $group;
    }

    public function test_member_can_request_to_join_a_public_group(): void
    {
        $group = $this->createGroupWithRule();
        $user = $this->createUserWithProfile('joiner@example.com', '0911000002');

        $response = $this->actingAs($user)->post("/groups/{$group->id}/join", [
            'notes' => 'I would like to join.',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('membership_requests', [
            'equb_group_id' => $group->id,
            'member_profile_id' => $user->memberProfile->id,
            'status' => 'pending',
        ]);
    }

    public function test_duplicate_pending_request_is_prevented(): void
    {
        $group = $this->createGroupWithRule();
        $user = $this->createUserWithProfile('dup@example.com', '0911000003');

        $this->actingAs($user)->post("/groups/{$group->id}/join");
        $response = $this->actingAs($user)->post("/groups/{$group->id}/join");

        $response->assertSessionHasErrors('group');
        $this->assertSame(1, MembershipRequest::where('equb_group_id', $group->id)
            ->where('member_profile_id', $user->memberProfile->id)->count());
    }

    public function test_existing_member_cannot_join_again(): void
    {
        $group = $this->createGroupWithRule();
        $user = $this->createUserWithProfile('member@example.com', '0911000004');

        $this->groupService->enrollMember($group, $user->memberProfile, actor: $this->creator);

        $this->actingAs($user)->post("/groups/{$group->id}/join")
            ->assertSessionHasErrors('group');
    }

    public function test_private_group_rejects_direct_join_but_accepts_invite_code(): void
    {
        $group = $this->createGroupWithRule([
            'visibility' => GroupVisibility::Private->value,
        ]);
        $user = $this->createUserWithProfile('private@example.com', '0911000005');

        $this->actingAs($user)->post("/groups/{$group->id}/join")
            ->assertSessionHasErrors('group');

        $this->actingAs($user)->post('/groups/join-by-code', [
            'invite_code' => $group->invite_code,
        ])->assertRedirect(route('groups.show', $group, absolute: false));

        $this->assertDatabaseHas('membership_requests', [
            'equb_group_id' => $group->id,
            'status' => 'pending',
        ]);
    }

    public function test_invalid_invite_code_fails(): void
    {
        $user = $this->createUserWithProfile('code@example.com', '0911000006');

        $this->actingAs($user)->post('/groups/join-by-code', [
            'invite_code' => 'WRONGCODE',
        ])->assertSessionHasErrors('code');
    }

    public function test_auto_admit_group_enrolls_immediately(): void
    {
        $group = $this->createGroupWithRule(
            ruleAttributes: ['membership_mode' => MembershipMode::AutoAdmit->value],
        );
        $user = $this->createUserWithProfile('instant@example.com', '0911000007');

        $this->actingAs($user)->post("/groups/{$group->id}/join")
            ->assertRedirect();

        $this->assertDatabaseHas('equb_memberships', [
            'equb_group_id' => $group->id,
            'member_profile_id' => $user->memberProfile->id,
            'status' => MembershipStatus::Active->value,
        ]);

        $this->assertDatabaseHas('membership_requests', [
            'equb_group_id' => $group->id,
            'status' => 'approved',
        ]);
    }

    public function test_full_group_rejects_new_requests(): void
    {
        $group = $this->createGroupWithRule(['max_members' => 1]);
        $user = $this->createUserWithProfile('full@example.com', '0911000008');

        // Creator's enroll fills the single slot? No — creator isn't enrolled
        // by createGroup. Enroll one member to fill capacity.
        $other = $this->createUserWithProfile('other@example.com', '0911000009');
        $this->groupService->enrollMember($group, $other->memberProfile, actor: $this->creator);

        $this->actingAs($user)->post("/groups/{$group->id}/join")
            ->assertSessionHasErrors('group');
    }

    public function test_group_scoped_organizer_can_approve_without_global_role(): void
    {
        // Key self-service scenario: a plain member created the group, so the
        // staff pivot (not a global role) must confer the approval authority.
        $group = $this->createGroupWithRule();
        $requester = $this->createUserWithProfile('waitlist@example.com', '0911000010');
        $request = MembershipRequest::create([
            'equb_group_id' => $group->id,
            'member_profile_id' => $requester->memberProfile->id,
            'requested_role' => 'member',
            'status' => 'pending',
        ]);

        // Creator has only the global `member` role; they hold the organizer
        // staff pivot from createGroup.
        $this->assertTrue($this->creator->hasRole('member'));
        $this->assertFalse($this->creator->hasRole('organizer'));

        $response = $this->actingAs($this->creator)
            ->post("/groups/{$group->id}/requests/{$request->id}/approve");

        $response->assertRedirect();
        $this->assertDatabaseHas('equb_memberships', [
            'equb_group_id' => $group->id,
            'member_profile_id' => $requester->memberProfile->id,
            'status' => MembershipStatus::Active->value,
        ]);
        $this->assertDatabaseHas('membership_requests', [
            'id' => $request->id,
            'status' => 'approved',
            'reviewed_by_user_id' => $this->creator->id,
        ]);
    }

    public function test_non_staff_member_cannot_approve_requests(): void
    {
        $group = $this->createGroupWithRule();
        $requester = $this->createUserWithProfile('waiting@example.com', '0911000011');
        $outsider = $this->createUserWithProfile('outsider@example.com', '0911000012');

        $request = MembershipRequest::create([
            'equb_group_id' => $group->id,
            'member_profile_id' => $requester->memberProfile->id,
            'requested_role' => 'member',
            'status' => 'pending',
        ]);

        $this->actingAs($outsider)
            ->post("/groups/{$group->id}/requests/{$request->id}/approve")
            ->assertForbidden();

        $this->assertDatabaseHas('membership_requests', [
            'id' => $request->id,
            'status' => 'pending',
        ]);
    }
}
