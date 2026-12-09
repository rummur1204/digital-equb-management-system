<?php

namespace Tests\Feature\Membership;

use App\Enums\GroupStatus;
use App\Enums\GroupVisibility;
use App\Enums\MembershipStatus;
use App\Models\EqubGroup;
use App\Models\MembershipRequest;
use App\Models\User;
use App\Services\EqubGroupService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegisteredMemberJoinFlowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolesAndPermissionsSeeder::class);
    }

    public function test_registered_member_can_discover_and_join_a_public_group(): void
    {
        $creator = $this->createUserWithProfile('creator@example.com', '0913000001');
        $group = $this->createGroup($creator);
        $member = $this->createUserWithProfile('joiner@example.com', '0913000002');

        $this->actingAs($member)->get('/groups')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('groups')
                ->where('view', 'index')
                ->where('canManage', false)
                ->where('groups.total', 1)
                ->missing('groups.data.0.invite_code')
            );

        $this->actingAs($member)->get(route('groups.show', $group))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('groups')
                ->where('view', 'show')
                ->where('canManage', false)
                ->where('canJoin', true)
                ->where('myMembershipStatus', null)
                ->missing('group.invite_code')
                ->missing('group.memberships')
            );

        $this->actingAs($member)->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('nextAction.label', 'Find a group')
                ->where('nextAction.href', '/groups')
            );

        $this->actingAs($member)->post(route('groups.join', $group))
            ->assertRedirect();

        $this->assertDatabaseHas('membership_requests', [
            'equb_group_id' => $group->id,
            'member_profile_id' => $member->memberProfile->id,
            'status' => 'pending',
        ]);

        $this->actingAs($member)->get(route('groups.show', $group))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('myMembershipStatus', 'pending')
                ->where('canJoin', false)
            );

        $this->actingAs($member)->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('nextAction.label', 'Join request pending')
                ->where('nextAction.href', "/groups/{$group->id}")
            );
    }

    public function test_group_creator_can_approve_a_join_request(): void
    {
        $creator = $this->createUserWithProfile('owner@example.com', '0913000003');
        $group = $this->createGroup($creator);
        $member = $this->createUserWithProfile('approved@example.com', '0913000004');

        $this->actingAs($member)->post(route('groups.join', $group))->assertRedirect();

        $request = MembershipRequest::query()
            ->where('equb_group_id', $group->id)
            ->where('member_profile_id', $member->memberProfile->id)
            ->firstOrFail();

        $this->actingAs($creator)
            ->post(route('groups.requests.approve', [$group, $request]))
            ->assertRedirect();

        $this->assertDatabaseHas('equb_memberships', [
            'equb_group_id' => $group->id,
            'member_profile_id' => $member->memberProfile->id,
            'status' => MembershipStatus::Active->value,
        ]);

        $this->actingAs($member)->get(route('groups.show', $group))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('myMembershipStatus', 'active')
                ->where('canManage', false)
            );
    }

    public function test_invited_member_can_view_private_group_after_joining_by_code(): void
    {
        $creator = $this->createUserWithProfile('private-owner@example.com', '0913000005');
        $group = $this->createGroup($creator, GroupVisibility::Private->value);
        $member = $this->createUserWithProfile('invited@example.com', '0913000006');

        $this->get(route('groups.show', $group))->assertNotFound();

        $this->actingAs($member)->post('/groups/join-by-code', [
            'invite_code' => $group->invite_code,
        ])->assertRedirect(route('groups.show', $group, absolute: false));

        $this->actingAs($member)->get(route('groups.show', $group))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('myMembershipStatus', 'pending')
                ->where('canJoin', false)
                ->missing('group.invite_code')
            );
    }

    private function createUserWithProfile(string $email, string $phone): User
    {
        $user = User::factory()->create([
            'email' => $email,
            'phone' => $phone,
            'email_verified_at' => now(),
        ]);
        $user->assignRole('member');

        $user->memberProfile()->create([
            'member_number' => 'EQB-M-'.uniqid(),
            'first_name' => 'Test',
            'middle_name' => 'Member',
            'last_name' => 'User',
            'phone' => $phone,
            'phone_normalized' => User::normalizePhone($phone),
            'email' => $email,
        ]);

        return $user->refresh();
    }

    private function createGroup(User $creator, string $visibility = GroupVisibility::Public->value): EqubGroup
    {
        $group = app(EqubGroupService::class)->createGroup(
            groupData: [
                'name' => 'Joinable Equb',
                'description' => 'Open for new members.',
                'category' => 'Community',
                'visibility' => $visibility,
                'max_members' => 10,
            ],
            ruleData: [
                'contribution_amount' => 1000,
                'contribution_frequency' => 'monthly',
                'expected_members' => 10,
                'initial_deposit_rounds' => 0,
                'initial_deposit_amount' => 0,
                'payout_commencement_rule' => 'manual_admin_approval',
                'rotation_method' => 'predetermined',
            ],
            creator: $creator,
        );

        // Activation puts a group into a joinable state.
        $group->update(['status' => GroupStatus::Registration]);

        return $group->refresh();
    }
}
