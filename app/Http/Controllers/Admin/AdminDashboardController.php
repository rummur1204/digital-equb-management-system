<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\ComplaintStatus;
use App\Enums\GroupStatus;
use App\Enums\PaymentStatus;
use App\Enums\RefundStatus;
use App\Enums\UserStatus;
use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Complaint;
use App\Models\EqubGroup;
use App\Models\MemberProfile;
use App\Models\MembershipRequest;
use App\Models\Payment;
use App\Models\Refund;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminDashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

        $equbTypeBreakdown = [
            'item' => EqubGroup::where('equb_type', 'item')->count(),
            'company' => EqubGroup::where('equb_type', 'company')->count(),
            'work_type' => EqubGroup::where('equb_type', 'work_type')->count(),
            'custom' => EqubGroup::where('equb_type', 'custom')->count(),
        ];

        $stats = [
            'total_groups' => EqubGroup::count(),
            'active_groups' => EqubGroup::where('status', GroupStatus::Active)->count(),
            'total_members' => MemberProfile::count(),
            'active_users' => User::where('status', UserStatus::Active)->count(),
            'pending_requests' => MembershipRequest::where('status', 'pending')->count(),
            'open_complaints' => Complaint::whereIn('status', [
                ComplaintStatus::Open->value,
                ComplaintStatus::InReview->value,
            ])->count(),
            'pending_refunds' => Refund::where('status', RefundStatus::Pending->value)->count(),
            'verified_payments_total' => (float) Payment::where('status', PaymentStatus::Verified->value)->sum('amount'),
        ];

        $groups = EqubGroup::query()
            ->with(['activeRule'])
            ->withCount(['activeMemberships'])
            ->latest('id')
            ->limit(15)
            ->get()
            ->map(fn (EqubGroup $group): array => [
                'id' => $group->id,
                'name' => $group->name,
                'group_code' => $group->group_code,
                'equb_type' => $group->equb_type,
                'equb_subtype' => $group->equb_subtype,
                'category' => $group->category,
                'status' => $group->status->value,
                'status_label' => $group->status->label(),
                'leader_name' => $group->leader_name,
                'leader_phone' => $group->leader_phone,
                'leader_title' => $group->leader_title,
                'duration_value' => $group->duration_value,
                'duration_unit' => $group->duration_unit,
                'max_members' => $group->max_members,
                'active_memberships_count' => $group->active_memberships_count,
                'contribution_amount' => $group->activeRule ? (float) $group->activeRule->contribution_amount : 0,
                'contribution_frequency' => $group->activeRule ? $group->activeRule->contribution_frequency->value : 'monthly',
                'created_at' => $group->created_at?->toDateString(),
            ]);

        $recentAudits = $user->can('audit.view')
            ? AuditLog::query()
                ->with('user:id,name')
                ->latest('id')
                ->limit(8)
                ->get()
                ->map(fn (AuditLog $log): array => [
                    'id' => $log->id,
                    'event' => $log->event,
                    'actor_name' => $log->user?->name ?? 'System',
                    'created_at' => $log->created_at?->diffForHumans() ?? 'just now',
                ])
            : [];

        return Inertia::render('admin/index', [
            'stats' => $stats,
            'equbTypeBreakdown' => $equbTypeBreakdown,
            'groups' => $groups,
            'recentAudits' => $recentAudits,
        ]);
    }
}
