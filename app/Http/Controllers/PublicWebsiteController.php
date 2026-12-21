<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\MembershipStatus;
use App\Enums\PayoutStatus;
use App\Models\EqubGroup;
use App\Models\EqubMembership;
use App\Models\Payout;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class PublicWebsiteController extends Controller
{
    public function home(): Response
    {
        return Inertia::render('welcome', [
            'stats' => $this->publicStats(),
            'featuredGroups' => $this->featuredGroups(),
        ]);
    }

    public function about(): Response
    {
        return Inertia::render('public/about', [
            'stats' => $this->publicStats(),
        ]);
    }

    public function services(): Response
    {
        return Inertia::render('public/services');
    }

    public function howToStart(): Response
    {
        return Inertia::render('public/how-to-start', [
            'stats' => $this->publicStats(),
            'featuredGroups' => $this->featuredGroups(),
        ]);
    }

    /**
     * Aggregate public counts only — never expose private group data or member PII.
     *
     * @return array{public_groups: int, active_members: int, completed_payouts: int}
     */
    private function publicStats(): array
    {
        return [
            'public_groups' => EqubGroup::query()->discoverable()->count(),
            'active_members' => EqubMembership::query()
                ->where('status', MembershipStatus::Active->value)
                ->whereHas('group', fn ($query) => $query->discoverable())
                ->count(),
            'completed_payouts' => Payout::query()
                ->whereIn('status', [
                    PayoutStatus::Disbursed->value,
                    PayoutStatus::Completed->value,
                ])
                ->whereHas('group', fn ($query) => $query->discoverable())
                ->count(),
        ];
    }

    /**
     * Up to 3 discoverable public Equb groups with sensitive attributes hidden.
     *
     * @return Collection<int, EqubGroup>
     */
    private function featuredGroups(): Collection
    {
        return EqubGroup::query()
            ->discoverable()
            ->with(['activeRule'])
            ->withCount(['activeMemberships'])
            ->latest('id')
            ->limit(3)
            ->get()
            ->each(fn (EqubGroup $group) => $group->makeHidden([
                'invite_code',
                'leader_phone',
                'leader_phone_normalized',
                'leader_id_number',
                'leader_address',
            ]));
    }
}
