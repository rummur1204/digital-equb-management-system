<?php

namespace App\Policies;

use App\Models\GroupAgreement;
use App\Models\User;

class GroupAgreementPolicy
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
        return $user->can('agreements.view');
    }

    public function manage(User $user, GroupAgreement $agreement): bool
    {
        return $user->can('agreements.manage');
    }

    public function accept(User $user, GroupAgreement $agreement): bool
    {
        return $user->can('agreements.view');
    }
}
