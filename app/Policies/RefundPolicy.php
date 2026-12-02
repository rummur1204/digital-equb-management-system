<?php

namespace App\Policies;

use App\Models\Refund;
use App\Models\User;

class RefundPolicy
{
    public function before(User $user, string $ability): ?bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool
    {
        return $user->can('ledger.view');
    }

    public function view(User $user, Refund $refund): bool
    {
        return $user->can('ledger.view');
    }

    public function request(User $user): bool
    {
        return $user->can('refunds.process');
    }

    public function approve(User $user, Refund $refund): bool
    {
        return $user->can('adjustments.approve');
    }

    public function process(User $user, Refund $refund): bool
    {
        return $user->can('refunds.process');
    }
}
