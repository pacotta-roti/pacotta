<?php

namespace App\Http\Requests\Admin;

use App\Models\RekonsiliasiPembayaran;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Pencatatan kasus rekonsiliasi pembayaran manual (FR-35).
 */
class RekonsiliasiPembayaranRequest extends FormRequest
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
            'pesanan_id' => ['required', 'integer', 'exists:pesanan,pesanan_id'],
            'jenis_masalah' => [
                'required',
                Rule::in(RekonsiliasiPembayaran::JENIS_MASALAH),
            ],
            'nominal_dana' => ['nullable', 'numeric', 'min:0'],
            'referensi_transaksi' => ['nullable', 'string', 'max:150'],
            'keputusan' => ['nullable', 'string', 'max:1000'],
            'keterangan' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'pesanan_id.required' => 'Pesanan wajib dipilih.',
            'pesanan_id.exists' => 'Pesanan tidak ditemukan.',
            'jenis_masalah.required' => 'Jenis masalah wajib dipilih.',
            'jenis_masalah.in' => 'Jenis masalah tidak dikenal.',
            'nominal_dana.numeric' => 'Nominal dana harus berupa angka.',
            'nominal_dana.min' => 'Nominal dana minimal 0.',
            'referensi_transaksi.max' => 'Referensi transaksi maksimal 150 karakter.',
            'keputusan.max' => 'Keputusan maksimal 1000 karakter.',
            'keterangan.max' => 'Keterangan maksimal 255 karakter.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'pesanan_id' => 'pesanan',
            'jenis_masalah' => 'jenis masalah',
            'nominal_dana' => 'nominal dana',
            'referensi_transaksi' => 'referensi transaksi',
            'keputusan' => 'keputusan',
            'keterangan' => 'keterangan',
        ];
    }
}
