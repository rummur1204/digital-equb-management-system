<?php

namespace App\Http\Controllers;

use App\Enums\GroupRole;
use App\Models\EqubGroup;
use App\Models\User;
use App\Services\GroupLifecycleService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class GroupLifecycleController extends Controller
{
    public function __construct(protected GroupLifecycleService $lifecycle) {}

    public function suspend(Request $request, EqubGroup $group): RedirectResponse
    {
        $this->authorize('suspend', $group);

        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);

        $this->lifecycle->suspend($group, $request->user(), $data['reason'] ?? null);

        return $this->flash('Group operations are paused.');
    }

    public function resume(Request $request, EqubGroup $group): RedirectResponse
    {
        $this->authorize('resume', $group);

        $this->lifecycle->resume($group, $request->user());

        return $this->flash('Group operations have resumed.');
    }

    public function close(Request $request, EqubGroup $group): RedirectResponse
    {
        $this->authorize('close', $group);

        $data = $request->validate([
            'note' => ['nullable', 'string', 'max:1000'],
        ]);

        $this->lifecycle->close($group, $request->user(), $data['note'] ?? null);

        return $this->flash('Group closed with a frozen settlement statement.');
    }

    public function assignStaff(Request $request, EqubGroup $group): RedirectResponse
    {
        $this->authorize('assignStaff', $group);

        $data = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'role' => ['required', Rule::enum(GroupRole::class)],
        ]);

        $staff = User::findOrFail($data['user_id']);

        if (! $staff instanceof User) {
            abort(404);
        }

        $this->lifecycle->assignStaff(
            $group,
            $staff,
            GroupRole::from($data['role']),
            $request->user(),
        );

        return $this->flash('Staff assignment saved.');
    }

    public function removeStaff(Request $request, EqubGroup $group, User $user): RedirectResponse
    {
        $this->authorize('assignStaff', $group);

        $this->lifecycle->removeStaff($group, $user, $request->user());

        return $this->flash('Staff assignment removed.');
    }

    public function rotateInviteCode(Request $request, EqubGroup $group): RedirectResponse
    {
        $this->authorize('manageInviteCode', $group);

        $this->lifecycle->rotateInviteCode($group, $request->user());

        return $this->flash('Invite code rotated. The previous code no longer works.');
    }

    public function revokeInviteCode(Request $request, EqubGroup $group): RedirectResponse
    {
        $this->authorize('manageInviteCode', $group);

        $this->lifecycle->revokeInviteCode($group, $request->user());

        return $this->flash('Invite code revoked.');
    }

    private function flash(string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return redirect()->back();
    }
}
