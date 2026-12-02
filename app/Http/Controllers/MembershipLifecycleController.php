<?php

namespace App\Http\Controllers;

use App\Models\EqubGroup;
use App\Models\EqubMembership;
use App\Services\MembershipLifecycleService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;

class MembershipLifecycleController extends Controller
{
    public function __construct(protected MembershipLifecycleService $lifecycle) {}

    public function suspend(Request $request, EqubGroup $group, EqubMembership $membership): RedirectResponse
    {
        $this->authorize('suspend', $membership);
        abort_unless($membership->equb_group_id === $group->id, 404);

        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);

        $this->lifecycle->suspend($membership, $request->user(), $data['reason'] ?? null);

        return $this->flash('Membership suspended.');
    }

    public function reinstate(Request $request, EqubGroup $group, EqubMembership $membership): RedirectResponse
    {
        $this->authorize('reinstate', $membership);
        abort_unless($membership->equb_group_id === $group->id, 404);

        $this->lifecycle->reinstate($membership, $request->user());

        return $this->flash('Membership reinstated.');
    }

    public function expire(Request $request, EqubGroup $group, EqubMembership $membership): RedirectResponse
    {
        $this->authorize('expire', $membership);
        abort_unless($membership->equb_group_id === $group->id, 404);

        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);

        $this->lifecycle->expire($membership, $request->user(), $data['reason'] ?? null);

        return $this->flash('Membership marked as expired.');
    }

    private function flash(string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return redirect()->back();
    }
}
