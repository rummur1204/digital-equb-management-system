<?php

namespace App\Http\Controllers;

use App\Enums\ComplaintCategory;
use App\Enums\ComplaintPriority;
use App\Enums\ComplaintStatus;
use App\Models\Complaint;
use App\Models\EqubGroup;
use App\Models\User;
use App\Services\ComplaintService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ComplaintController extends Controller
{
    public function __construct(protected ComplaintService $complaints) {}

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Complaint::class);

        $filters = [
            'search' => $request->string('search')->trim()->toString(),
            'status' => $request->string('status')->trim()->toString(),
        ];

        $canManage = $request->user()->can('complaints.manage');

        $complaints = Complaint::query()
            ->with(['group', 'submitter', 'assignee'])
            ->when(! $canManage, fn ($query) => $query->where('user_id', $request->user()->id))
            ->when($filters['search'] !== '', fn ($query) => $query->where(function ($query) use ($filters) {
                $query->where('reference', 'like', "%{$filters['search']}%")
                    ->orWhere('subject', 'like', "%{$filters['search']}%");
            }))
            ->when($filters['status'] !== '', fn ($query) => $query->where('status', $filters['status']))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('complaints', [
            'view' => 'index',
            'complaints' => $complaints,
            'filters' => $filters,
            'canManage' => $canManage,
        ]);
    }

    public function create(): Response
    {
        $this->authorize('create', Complaint::class);

        return Inertia::render('complaints', [
            'view' => 'create',
            'groups' => EqubGroup::query()->orderBy('name')->get(['id', 'name']),
            'categories' => array_map(
                fn (ComplaintCategory $category) => ['value' => $category->value, 'label' => $category->label()],
                ComplaintCategory::cases(),
            ),
            'priorities' => array_map(
                fn (ComplaintPriority $priority) => ['value' => $priority->value, 'label' => $priority->label()],
                ComplaintPriority::cases(),
            ),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorize('create', Complaint::class);

        $data = $request->validate([
            'equb_group_id' => ['nullable', 'exists:equb_groups,id'],
            'subject' => ['required', 'string', 'max:180'],
            'category' => ['required', Rule::enum(ComplaintCategory::class)],
            'priority' => ['required', Rule::enum(ComplaintPriority::class)],
            'description' => ['required', 'string', 'max:10000'],
            'evidence_reference' => ['nullable', 'string', 'max:255'],
        ]);

        $complaint = $this->complaints->create($data, $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => "Complaint {$complaint->reference} submitted."]);

        return redirect()->route('complaints.show', $complaint);
    }

    public function show(Complaint $complaint): Response
    {
        $this->authorize('view', $complaint);

        $canManage = auth()->user()->can('complaints.manage');

        $relations = ['group', 'submitter', 'assignee'];
        if ($canManage) {
            $relations = ['group', 'submitter', 'memberProfile', 'assignee', 'resolver', 'refunds'];
        }

        return Inertia::render('complaints', [
            'view' => 'show',
            'complaint' => $complaint->load($relations),
            'canManage' => $canManage,
            'assignees' => $canManage
                ? User::query()->orderBy('name')->limit(200)->get(['id', 'name'])
                : [],
            'statuses' => array_map(
                fn (ComplaintStatus $status) => ['value' => $status->value, 'label' => $status->label()],
                ComplaintStatus::cases(),
            ),
        ]);
    }

    public function assign(Request $request, Complaint $complaint): RedirectResponse
    {
        $this->authorize('manage', $complaint);

        $data = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
        ]);

        $assignee = User::findOrFail($data['user_id']);

        if (! $assignee instanceof User) {
            abort(404);
        }

        $this->complaints->assign($complaint, $assignee, $request->user());

        return $this->flash('Complaint assigned for review.');
    }

    public function resolve(Request $request, Complaint $complaint): RedirectResponse
    {
        $this->authorize('manage', $complaint);

        $data = $request->validate([
            'resolution_note' => ['required', 'string', 'max:5000'],
        ]);

        $this->complaints->resolve($complaint, $request->user(), $data['resolution_note']);

        return $this->flash('Complaint resolved.');
    }

    public function reject(Request $request, Complaint $complaint): RedirectResponse
    {
        $this->authorize('manage', $complaint);

        $data = $request->validate([
            'resolution_note' => ['required', 'string', 'max:5000'],
        ]);

        $this->complaints->reject($complaint, $request->user(), $data['resolution_note']);

        return $this->flash('Complaint rejected.');
    }

    private function flash(string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return redirect()->back();
    }
}
