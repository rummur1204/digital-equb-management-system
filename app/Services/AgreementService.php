<?php

namespace App\Services;

use App\Enums\MembershipStatus;
use App\Models\AgreementAcceptance;
use App\Models\EqubGroup;
use App\Models\GroupAgreement;
use App\Models\MemberProfile;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AgreementService
{
    public function __construct(protected AuditService $auditService) {}

    /**
     * Publish a new version of a group's terms and retire the previous one.
     */
    public function publish(EqubGroup $group, array $data, User $actor): GroupAgreement
    {
        return DB::transaction(function () use ($group, $data, $actor) {
            $version = ($group->agreements()->max('version') ?? 0) + 1;

            $group->agreements()->where('is_active', true)->update(['is_active' => false]);

            $agreement = $group->agreements()->create([
                'title' => $data['title'],
                'version' => $version,
                'terms' => $data['terms'],
                'is_active' => true,
                'published_by_user_id' => $actor->id,
                'published_at' => now(),
            ]);

            $this->auditService->log(
                event: 'agreement.published',
                auditable: $agreement,
                after: ['agreement_id' => $agreement->id, 'version' => $version],
                equbGroupId: $group->id,
            );

            return $agreement;
        });
    }

    /**
     * Record an in-app acceptance by the acting user's member profile.
     */
    public function accept(GroupAgreement $agreement, User $actor): AgreementAcceptance
    {
        $profile = $actor->memberProfile;

        if (! $profile) {
            throw ValidationException::withMessages([
                'agreement' => 'A registered member profile is required to accept this agreement.',
            ]);
        }

        return DB::transaction(function () use ($agreement, $actor, $profile) {
            $isMember = $agreement->group->memberships()
                ->where('member_profile_id', $profile->id)
                ->where('status', MembershipStatus::Active->value)
                ->exists();

            if (! $isMember) {
                throw ValidationException::withMessages([
                    'agreement' => 'Only active members of this group can accept its agreement.',
                ]);
            }

            $acceptance = AgreementAcceptance::firstOrCreate(
                [
                    'equb_group_agreement_id' => $agreement->id,
                    'member_profile_id' => $profile->id,
                ],
                [
                    'user_id' => $actor->id,
                    'method' => 'in_app',
                    'accepted_at' => now(),
                ],
            );

            if ($acceptance->wasRecentlyCreated) {
                $this->auditService->log(
                    event: 'agreement.accepted',
                    auditable: $acceptance,
                    after: [
                        'agreement_id' => $agreement->id,
                        'member_profile_id' => $profile->id,
                    ],
                    equbGroupId: $agreement->equb_group_id,
                );
            }

            return $acceptance;
        });
    }

    /**
     * Enrollment implies acceptance of the currently published agreement.
     */
    public function recordEnrollmentAcceptance(EqubGroup $group, MemberProfile $profile, ?User $actor): void
    {
        $agreement = $group->agreements()->where('is_active', true)->first();

        if (! $agreement) {
            return;
        }

        AgreementAcceptance::firstOrCreate(
            [
                'equb_group_agreement_id' => $agreement->id,
                'member_profile_id' => $profile->id,
            ],
            [
                'user_id' => $actor?->id,
                'method' => 'enrollment',
                'accepted_at' => now(),
            ],
        );
    }

    public function acceptanceFor(GroupAgreement $agreement, MemberProfile $profile): ?AgreementAcceptance
    {
        return $agreement->acceptances()
            ->where('member_profile_id', $profile->id)
            ->first();
    }
}
