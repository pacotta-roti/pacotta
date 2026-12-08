<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validasi bukti pembayaran oleh admin (FR-15).
 *
 * Baseline tidak memakai nominal aktual atau referensi transaksi.
 * Admin memverifikasi total final + dana masuk secara independen.
 */
class ValidasiPembayaranRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null && (bool) $user->is_admin;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'catatan_validasi' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'catatan_validasi.max' => 'Catatan validasi maksimal 1000 karakter.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'catatan_validasi' => 'catatan validasi',
        ];
    }
}
