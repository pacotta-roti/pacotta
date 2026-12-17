<?php

namespace App\Http\Requests\Pembayaran;

use App\Services\MetodePembayaranService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Unggah / unggah ulang bukti pembayaran (FR-14, FR-17).
 */
class UnggahBuktiRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null && ! $user->is_admin;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'metode_bayar' => [
                'required',
                Rule::in([
                    MetodePembayaranService::QRIS,
                    MetodePembayaranService::BCA_TRANSFER,
                ]),
            ],
            'bukti' => [
                'required',
                'file',
                'mimes:jpg,jpeg,png,pdf',
                'mimetypes:image/jpeg,image/png,application/pdf',
                'max:5120',
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'metode_bayar.required' => 'Metode pembayaran wajib dipilih.',
            'metode_bayar.in' => 'Metode pembayaran tidak dikenal.',
            'bukti.required' => 'Bukti pembayaran wajib diunggah.',
            'bukti.file' => 'Bukti pembayaran harus berupa berkas.',
            'bukti.mimes' => 'Bukti pembayaran harus berupa JPG, PNG, atau PDF.',
            'bukti.mimetypes' => 'Isi berkas bukti pembayaran tidak valid. Unggah JPG, PNG, atau PDF yang benar.',
            'bukti.max' => 'Ukuran bukti pembayaran maksimal 5 MB.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'metode_bayar' => 'metode pembayaran',
            'bukti' => 'bukti pembayaran',
        ];
    }
}
