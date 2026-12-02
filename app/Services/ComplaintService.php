<?php

namespace App\Services;

use App\Enums\ComplaintPriority;
use App\Enums\ComplaintStatus;
use App\Models\Complaint;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ComplaintService
{
    public function __construct(protected AuditService $auditService) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, User $actor): Complaint
    {
        return DB::transaction(function () use ($data, $actor) {
            $complaint = Complaint::create([
                'reference' => $this->generateReference(),
                'equb_group_id' => $data['equb_group_id'] ?: null,
                'user_id' => $actor->id,
                'member_profile_id' => $actor->memberProfile?->id,
                'subject' => $data['subject'],
                'category' => $data['category'],
                'description' => $data['description'],
                'evidence_reference' => $data['evidence_reference'] ?? null,
                'status' => ComplaintStatus::Open,
                'priority' => $data['priority'] ?? ComplaintPriority::Normal,
            ]);

            $this->auditService->log(
                event: 'complaint.created',
                auditable: $complaint,
                after: ['reference' => $complaint->reference],
                equbGroupId: $complaint->equb_group_id,
            );

            return $complaint;
        });
    }

    public function assign(Complaint $complaint, User $assignee, User $actor): void
    {
        DB::transaction(function () use ($complaint, $assignee) {
            $this->assertOpen($complaint);

            $before = ['assigned_to_user_id' => $complaint->assigned_to_user_id];

            $complaint->update([
                'assigned_to_user_id' => $assignee->id,
                'status' => ComplaintStatus::InReview,
            ]);

            $this->auditService->log(
                event: 'complaint.assigned',
                auditable: $complaint,
                before: $before,
                after: ['assigned_to_user_id' => $assignee->id],
                equbGroupId: $complaint->equb_group_id,
            );
        });
    }

    public function resolve(Complaint $complaint, User $actor, string $resolutionNote): void
    {
        DB::transaction(function () use ($complaint, $actor, $resolutionNote) {
            $this->assertOpen($complaint);

            $before = ['status' => $complaint->status->value];

            $complaint->update([
                'status' => ComplaintStatus::Resolved,
                'resolution_note' => $resolutionNote,
                'resolved_by_user_id' => $actor->id,
                'resolved_at' => now(),
            ]);

            $this->auditService->log(
                event: 'complaint.resolved',
                auditable: $complaint,
                before: $before,
                after: ['status' => ComplaintStatus::Resolved->value],
                equbGroupId: $complaint->equb_group_id,
            );
        });
    }

    public function reject(Complaint $complaint, User $actor, string $resolutionNote): void
    {
        DB::transaction(function () use ($complaint, $actor, $resolutionNote) {
            $this->assertOpen($complaint);

            $before = ['status' => $complaint->status->value];

            $complaint->update([
                'status' => ComplaintStatus::Rejected,
                'resolution_note' => $resolutionNote,
                'resolved_by_user_id' => $actor->id,
                'resolved_at' => now(),
            ]);

            $this->auditService->log(
                event: 'complaint.rejected',
                auditable: $complaint,
                before: $before,
                after: ['status' => ComplaintStatus::Rejected->value],
                equbGroupId: $complaint->equb_group_id,
            );
        });
    }

    private function assertOpen(Complaint $complaint): void
    {
        if (in_array($complaint->status, [ComplaintStatus::Resolved, ComplaintStatus::Rejected], true)) {
            throw ValidationException::withMessages([
                'complaint' => 'This complaint is already closed.',
            ]);
        }
    }

    private function generateReference(): string
    {
        do {
            $reference = sprintf('CMP-%s-%s', date('Y'), Str::upper(Str::random(6)));
        } while (Complaint::where('reference', $reference)->exists());

        return $reference;
    }
}
