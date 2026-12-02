<?php

namespace App\Policies;

use App\Models\EqubMembership;
use App\Models\User;

class EqubMembershipPolicy
{
    public function before(User $user, string $ability): ?bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        return null;
    }

    public function suspend(User $user, EqubMembership $membership): bool
    {
        return $user->can('memberships.suspend');
    }

    public function reinstate(User $user, EqubMembership $membership): bool
    {
        return $user->can('memberships.suspend');
    }

    public function expire(User $user, EqubMembership $membership): bool
    {
        return $user->can('memberships.suspend');
    }
}
