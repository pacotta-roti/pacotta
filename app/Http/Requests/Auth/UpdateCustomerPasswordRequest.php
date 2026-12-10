<?php

namespace App\Http\Requests\Auth;

class UpdateCustomerPasswordRequest extends UpdatePasswordRequest
{
    /**
     * Password customer hanya memerlukan password lama + password baru.
     *
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'current_password' => ['required', 'string', 'current_password'],
            'password' => ['required', 'string', 'min:8'],
        ];
    }
}
