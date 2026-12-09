<?php

namespace App\Http\Controllers;

use App\Enums\MembershipStatus;
use App\Models\EqubGroup;
use App\Models\GroupAgreement;
use App\Models\User;
use App\Services\AgreementService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AgreementController extends Controller
{
    public function __construct(protected AgreementService $agreements) {}

    public function index(Request $request, EqubGroup $group): Response
    {
        $this->authorize('viewAny', GroupAgreement::class);

        $actor = $request->user();
        $profile = $actor->memberProfile;
        $canManage = $this->canManage($actor, $group);
        $active = $group->agreements()->where('is_active', true)->first();

        $isActiveMember = $profile !== null && $group->memberships()
            ->where('member_profile_id', $profile->id)
            ->where('status', MembershipStatus::Active->value)
            ->exists();

        $alreadyAccepted = $active && $profile && $active->acceptances()
            ->where('member_profile_id', $profile->id)
            ->exists();

        $agreements = $group->agreements()
            ->when(! $canManage, fn ($query) => $query->where('is_active', true))
            ->with('publisher')
            ->get()
            ->map(function (GroupAgreement $agreement) use ($canManage) {
                $data = [
                    'id' => $agreement->id,
                    'title' => $agreement->title,
                    'version' => $agreement->version,
                    'terms' => $agreement->terms,
                    'is_active' => $agreement->is_active,
                    'published_at' => $agreement->published_at?->toISOString(),
                ];

                if ($canManage) {
                    $data['published_by'] = $agreement->publisher?->only(['id', 'name']);
                    $data['accepted_count'] = $agreement->acceptances()->count();
                }

                return $data;
            });

        return Inertia::render('groups', [
            'view' => 'agreements',
            'group' => $group->only(['id', 'name', 'group_code', 'status']),
            'agreements' => $agreements,
            'activeAgreement' => $active?->only(['id', 'title', 'version', 'terms']),
            'canManage' => $canManage,
            'canAccept' => $active !== null && $isActiveMember && ! $alreadyAccepted,
        ]);
    }

    public function store(Request $request, EqubGroup $group): RedirectResponse
    {
        abort_unless($this->canManage($request->user(), $group), 403);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'terms' => ['required', 'string', 'max:20000'],
        ]);

        $this->agreements->publish($group, $data, $request->user());

        return $this->flash('Agreement published and previous version retired.', $group);
    }

    public function publish(Request $request, EqubGroup $group, GroupAgreement $agreement): RedirectResponse
    {
        abort_unless($this->canManage($request->user(), $group), 403);
        abort_unless($agreement->equb_group_id === $group->id, 404);

        if (! $agreement->is_active) {
            $group->agreements()->where('is_active', true)->update(['is_active' => false]);
            $agreement->update([
                'is_active' => true,
                'published_by_user_id' => $request->user()->id,
                'published_at' => now(),
            ]);
        }

        return $this->flash('Agreement version is now active.', $group);
    }

    public function accept(Request $request, EqubGroup $group, GroupAgreement $agreement): RedirectResponse
    {
        $this->authorize('accept', $agreement);
        abort_unless($agreement->equb_group_id === $group->id && $agreement->is_active, 404);

        $this->agreements->accept($agreement, $request->user());

        return $this->flash('Agreement accepted.', $group);
    }

    private function canManage(User $actor, EqubGroup $group): bool
    {
        return $actor->can('agreements.manage')
            || $actor->hasGroupPermission($group, 'agreements.manage');
    }

    private function flash(string $message, EqubGroup $group): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return redirect()->route('groups.agreements.index', $group);
    }
}
