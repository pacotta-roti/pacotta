<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validasi dana oleh admin (FR-15).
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
            'nominal_pembayaran' => ['required', 'numeric', 'min:0'],
            'referensi_transaksi' => ['required', 'string', 'max:150'],
            'catatan_validasi' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'nominal_pembayaran.required' => 'Nominal dana yang masuk wajib diisi.',
            'nominal_pembayaran.numeric' => 'Nominal dana harus berupa angka.',
            'nominal_pembayaran.min' => 'Nominal dana minimal 0.',
            'referensi_transaksi.required' => 'Referensi transaksi wajib diisi.',
            'referensi_transaksi.max' => 'Referensi transaksi maksimal 150 karakter.',
            'catatan_validasi.max' => 'Catatan validasi maksimal 1000 karakter.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'nominal_pembayaran' => 'nominal pembayaran',
            'referensi_transaksi' => 'referensi transaksi',
            'catatan_validasi' => 'catatan validasi',
        ];
    }
}
