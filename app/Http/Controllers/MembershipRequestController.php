<?php

namespace App\Http\Controllers;

use App\Http\Requests\Membership\JoinByCodeRequest;
use App\Http\Requests\Membership\JoinGroupRequest;
use App\Http\Requests\Membership\ReviewMembershipRequest;
use App\Models\EqubGroup;
use App\Models\MembershipRequest;
use App\Services\MembershipRequestService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;

class MembershipRequestController extends Controller
{
    public function __construct(
        protected MembershipRequestService $service,
    ) {}

    /**
     * Request to join a public group.
     */
    public function store(JoinGroupRequest $request, EqubGroup $group): RedirectResponse
    {
        $this->service->requestToJoin(
            $group,
            $request->user(),
            $request->validated('notes'),
            $request->filled('requested_share_units') ? (float) $request->validated('requested_share_units') : null,
            $request->filled('preferred_contribution_amount') ? (float) $request->validated('preferred_contribution_amount') : null,
            $request->validated('schedule_preference'),
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'You have joined the Equb group!',
        ]);

        return redirect()->back();
    }

    /**
     * Join a private/invite-only group via invite code.
     */
    public function joinByCode(JoinByCodeRequest $request): RedirectResponse
    {
        $membershipRequest = $this->service->joinByCode(
            $request->validated('invite_code'),
            $request->user(),
            $request->validated('notes'),
            $request->filled('requested_share_units') ? (float) $request->validated('requested_share_units') : null,
            $request->filled('preferred_contribution_amount') ? (float) $request->validated('preferred_contribution_amount') : null,
            $request->validated('schedule_preference'),
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'You have joined the Equb group!',
        ]);

        return redirect()->route('groups.show', $membershipRequest->group);
    }

    /**
     * Approve a pending membership request (enrolls the member).
     */
    public function approve(ReviewMembershipRequest $request, EqubGroup $group, MembershipRequest $membershipRequest): RedirectResponse
    {
        $this->service->approve($membershipRequest, $request->user());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Membership request approved; the member was enrolled.',
        ]);

        return redirect()->back();
    }

    /**
     * Reject a pending membership request.
     */
    public function reject(ReviewMembershipRequest $request, EqubGroup $group, MembershipRequest $membershipRequest): RedirectResponse
    {
        $this->service->reject($membershipRequest, $request->user(), $request->validated('reason'));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Membership request rejected.',
        ]);

        return redirect()->back();
    }
}
