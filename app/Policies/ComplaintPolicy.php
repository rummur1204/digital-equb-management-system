<?php

namespace App\Policies;

use App\Models\Complaint;
use App\Models\User;

class ComplaintPolicy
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
        return $user->can('complaints.view');
    }

    public function view(User $user, Complaint $complaint): bool
    {
        if ($user->can('complaints.manage')) {
            return true;
        }

        return $complaint->user_id === $user->id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function manage(User $user, Complaint $complaint): bool
    {
        return $user->can('complaints.manage');
    }
}
