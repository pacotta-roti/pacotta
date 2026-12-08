<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Penyelesaian kasus rekonsiliasi (FR-35).
 */
class SelesaikanRekonsiliasiRequest extends FormRequest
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
            'keputusan' => ['required', 'string', 'max:1000'],
            'nominal_refund' => ['nullable', 'numeric', 'min:0'],
            'keterangan' => ['nullable', 'string', 'max:255'],
            'bukti_penyelesaian' => ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'keputusan.required' => 'Keputusan wajib diisi.',
            'keputusan.max' => 'Keputusan maksimal 1000 karakter.',
            'nominal_refund.numeric' => 'Nominal refund harus berupa angka.',
            'nominal_refund.min' => 'Nominal refund minimal 0.',
            'keterangan.max' => 'Keterangan maksimal 255 karakter.',
            'bukti_penyelesaian.file' => 'Bukti penyelesaian harus berupa berkas.',
            'bukti_penyelesaian.mimes' => 'Bukti penyelesaian harus berupa JPG, PNG, atau PDF.',
            'bukti_penyelesaian.max' => 'Ukuran bukti penyelesaian maksimal 5 MB.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'keputusan' => 'keputusan',
            'nominal_refund' => 'nominal refund',
            'keterangan' => 'keterangan',
            'bukti_penyelesaian' => 'bukti penyelesaian',
        ];
    }
}
