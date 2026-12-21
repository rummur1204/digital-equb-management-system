<?php

namespace App\Http\Requests\Membership;

use Illuminate\Foundation\Http\FormRequest;

class JoinByCodeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user();
    }

    public function rules(): array
    {
        return [
            'invite_code' => ['required', 'string', 'max:32'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'requested_share_units' => ['nullable', 'numeric', 'min:0.01', 'max:50'],
            'preferred_contribution_amount' => ['nullable', 'numeric', 'min:1'],
            'schedule_preference' => ['nullable', 'string', 'max:255'],
            'accepted_rules' => ['sometimes', 'accepted'],
        ];
    }
}
