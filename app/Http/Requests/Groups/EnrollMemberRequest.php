<?php

namespace App\Http\Requests\Groups;

use App\Enums\GroupRole;
use App\Models\EqubGroup;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class EnrollMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        $group = $this->route('group');

        // A group creator's staff-scoped organizer role is enough to enroll
        // members, matching the group.permission middleware on the route.
        return $group instanceof EqubGroup
            && $this->user()->hasGroupPermission($group, 'memberships.approve');
    }

    public function rules(): array
    {
        return [
            'member_profile_id' => ['required', 'exists:member_profiles,id'],
            'role' => ['required', 'string', Rule::enum(GroupRole::class)],
            'payout_order_number' => ['nullable', 'integer', 'min:1'],
            'share_units' => ['nullable', 'numeric', 'min:0.25', 'max:50'],
        ];
    }
}
