<?php

namespace App\Http\Controllers;

use App\Enums\PaymentStatus;
use App\Models\Complaint;
use App\Models\EqubGroup;
use App\Models\MemberProfile;
use App\Models\Payment;
use App\Models\Refund;
use App\Services\RefundService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class RefundController extends Controller
{
    public function __construct(protected RefundService $refunds) {}

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Refund::class);

        $filters = [
            'search' => $request->string('search')->trim()->toString(),
            'status' => $request->string('status')->trim()->toString(),
        ];

        $refunds = Refund::query()
            ->with(['group', 'memberProfile', 'payment', 'requester', 'approver', 'processor'])
            ->when($filters['search'] !== '', fn ($query) => $query->where(function ($query) use ($filters) {
                $query->where('reference', 'like', "%{$filters['search']}%")
                    ->orWhere('reason', 'like', "%{$filters['search']}%");
            }))
            ->when($filters['status'] !== '', fn ($query) => $query->where('status', $filters['status']))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('refunds/index', [
            'refunds' => $refunds,
            'filters' => $filters,
            'canApprove' => $request->user()->can('adjustments.approve'),
            'canProcess' => $request->user()->can('refunds.process'),
        ]);
    }

    public function create(): Response
    {
        $this->authorize('request', Refund::class);

        return Inertia::render('refunds/create', [
            'groups' => EqubGroup::query()->orderBy('name')->get(['id', 'name']),
            'members' => MemberProfile::query()->where('status', 'active')
                ->orderBy('first_name')->limit(200)
                ->get(['id', 'member_number', 'first_name', 'middle_name', 'last_name']),
            'payments' => Payment::query()->where('status', PaymentStatus::Verified->value)
                ->with('memberProfile')
                ->latest()->limit(200)->get(['id', 'equb_group_id', 'member_profile_id', 'payment_type', 'reference', 'amount']),
            'complaints' => Complaint::query()->whereIn('status', ['open', 'in_review'])
                ->latest()->limit(100)->get(['id', 'reference', 'subject']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorize('request', Refund::class);

        $data = $request->validate([
            'equb_group_id' => ['required', 'exists:equb_groups,id'],
            'member_profile_id' => ['required', 'exists:member_profiles,id'],
            'payment_id' => ['nullable', 'exists:payments,id'],
            'payout_id' => ['nullable', 'exists:payouts,id'],
            'complaint_id' => ['nullable', 'exists:complaints,id'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'reason' => ['required', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $refund = $this->refunds->request($data, $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => "Refund {$refund->reference} requested."]);

        return redirect()->route('refunds.show', $refund);
    }

    public function show(Refund $refund): Response
    {
        $this->authorize('view', $refund);

        return Inertia::render('refunds/show', [
            'refund' => $refund->load([
                'group',
                'memberProfile',
                'payment',
                'payout',
                'complaint',
                'requester',
                'approver',
                'processor',
                'journalEntry.lines.account',
            ]),
            'canApprove' => auth()->user()->can('adjustments.approve'),
            'canProcess' => auth()->user()->can('refunds.process'),
            'currentUserId' => auth()->id(),
            'isSuperAdmin' => auth()->user()->isSuperAdmin(),
        ]);
    }

    public function approve(Request $request, Refund $refund): RedirectResponse
    {
        $this->authorize('approve', $refund);

        $this->refunds->approve($refund, $request->user());

        return $this->flash('Refund approved. A different user must process it.');
    }

    public function reject(Request $request, Refund $refund): RedirectResponse
    {
        $this->authorize('approve', $refund);

        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);

        $this->refunds->reject($refund, $request->user(), $data['reason'] ?? null);

        return $this->flash('Refund rejected.');
    }

    public function process(Request $request, Refund $refund): RedirectResponse
    {
        $this->authorize('process', $refund);

        $this->refunds->process($refund, $request->user());

        return $this->flash('Refund processed with a compensating ledger entry.');
    }

    private function flash(string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return redirect()->back();
    }
}
