<?php

namespace App\Services;

use App\Enums\PaymentStatus;
use App\Enums\RefundStatus;
use App\Models\Refund;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class RefundService
{
    public function __construct(
        protected AuditService $auditService,
        protected FinancialLedgerService $ledger,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function request(array $data, User $actor): Refund
    {
        return DB::transaction(function () use ($data, $actor) {
            $refund = Refund::create([
                'reference' => $this->generateReference(),
                'equb_group_id' => $data['equb_group_id'],
                'payment_id' => ($data['payment_id'] ?? null) ?: null,
                'payout_id' => ($data['payout_id'] ?? null) ?: null,
                'complaint_id' => ($data['complaint_id'] ?? null) ?: null,
                'member_profile_id' => $data['member_profile_id'],
                'amount' => $data['amount'],
                'reason' => $data['reason'],
                'status' => RefundStatus::Pending,
                'requested_by_user_id' => $actor->id,
                'notes' => $data['notes'] ?? null,
            ]);

            if ($refund->payment && (float) $refund->amount > (float) $refund->payment->amount) {
                throw ValidationException::withMessages([
                    'amount' => 'A refund cannot exceed the linked payment amount.',
                ]);
            }

            $this->auditService->log(
                event: 'refund.requested',
                auditable: $refund,
                after: ['reference' => $refund->reference, 'amount' => $refund->amount],
                equbGroupId: $refund->equb_group_id,
            );

            return $refund;
        });
    }

    public function approve(Refund $refund, User $actor): void
    {
        DB::transaction(function () use ($refund, $actor) {
            if ($refund->status !== RefundStatus::Pending) {
                throw ValidationException::withMessages(['refund' => 'Only a pending refund can be approved.']);
            }

            if (! $actor->isSuperAdmin() && $refund->requested_by_user_id === $actor->id) {
                throw ValidationException::withMessages([
                    'refund' => 'A different authorized user must approve a refund you requested.',
                ]);
            }

            $refund->update([
                'status' => RefundStatus::Approved,
                'approved_by_user_id' => $actor->id,
                'approved_at' => now(),
            ]);

            $this->auditService->log(
                event: 'refund.approved',
                auditable: $refund,
                after: ['reference' => $refund->reference],
                equbGroupId: $refund->equb_group_id,
            );
        });
    }

    public function reject(Refund $refund, User $actor, ?string $reason): void
    {
        DB::transaction(function () use ($refund, $actor, $reason) {
            if ($refund->status !== RefundStatus::Pending) {
                throw ValidationException::withMessages(['refund' => 'Only a pending refund can be rejected.']);
            }

            $refund->update([
                'status' => RefundStatus::Rejected,
                'notes' => $reason ?: $refund->notes,
                'approved_by_user_id' => $actor->id,
                'approved_at' => now(),
            ]);

            $this->auditService->log(
                event: 'refund.rejected',
                auditable: $refund,
                after: ['reference' => $refund->reference, 'reason' => $reason],
                equbGroupId: $refund->equb_group_id,
            );
        });
    }

    /**
     * Post a compensating journal entry. Original entries are never edited.
     */
    public function process(Refund $refund, User $actor): void
    {
        DB::transaction(function () use ($refund, $actor) {
            if ($refund->status !== RefundStatus::Approved) {
                throw ValidationException::withMessages(['refund' => 'Only an approved refund can be processed.']);
            }

            if (! $actor->isSuperAdmin() && $refund->approved_by_user_id === $actor->id) {
                throw ValidationException::withMessages([
                    'refund' => 'The approver cannot also process this refund.',
                ]);
            }

            $entry = $this->ledger->postRefund($refund, $actor);

            $refund->update([
                'status' => RefundStatus::Processed,
                'processed_by_user_id' => $actor->id,
                'processed_at' => now(),
                'journal_entry_id' => $entry->id,
            ]);

            if ($refund->payment) {
                $refund->payment->update(['status' => PaymentStatus::Reversed]);
            }

            $this->auditService->log(
                event: 'refund.processed',
                auditable: $refund,
                after: [
                    'reference' => $refund->reference,
                    'journal_entry' => $entry->entry_number,
                ],
                equbGroupId: $refund->equb_group_id,
            );
        });
    }

    private function generateReference(): string
    {
        do {
            $reference = sprintf('REF-%s-%s', date('Y'), Str::upper(Str::random(6)));
        } while (Refund::where('reference', $reference)->exists());

        return $reference;
    }
}
