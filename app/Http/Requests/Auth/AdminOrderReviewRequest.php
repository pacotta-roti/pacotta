<?php

namespace App\Http\Requests\Auth;

use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AdminOrderReviewRequest extends FormRequest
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
        $rules = [
            'pesanan_id' => ['required', 'integer', 'exists:pesanan,pesanan_id'],
            'action' => ['required', Rule::in(['konfirmasi', 'tolak'])],
        ];

        if ($this->input('action') === 'konfirmasi') {
            $rules['biaya_pengiriman'] = ['required', 'numeric', 'min:0'];
            $rules['custom_harga'] = ['nullable', 'array'];
        }

        if ($this->input('action') === 'tolak') {
            $rules['alasan_penolakan'] = ['required', 'string', 'max:255'];
        }

        if ($this->input('action') === 'konfirmasi') {
            $customHarga = $this->input('custom_harga');

            if (is_array($customHarga)) {
                foreach (array_values($customHarga) as $index => $customHargaItem) {
                    if (! is_array($customHargaItem)) {
                        continue;
                    }

                    $rules['custom_harga.'.$index.'.item_id'] = ['required', 'integer'];
                    $rules['custom_harga.'.$index.'.harga_final'] = ['required', 'numeric', 'min:0'];
                }
            }
        }

        return $rules;
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'pesanan_id.required' => 'Pesanan wajib dipilih.',
            'pesanan_id.integer' => 'Pesanan tidak valid.',
            'pesanan_id.exists' => 'Pesanan tidak ditemukan.',
            'action.required' => 'Aksi wajib dipilih.',
            'action.in' => 'Aksi tidak valid.',
            'biaya_pengiriman.required' => 'Biaya pengiriman wajib diisi.',
            'biaya_pengiriman.numeric' => 'Biaya pengiriman harus berupa angka.',
            'biaya_pengiriman.min' => 'Biaya pengiriman minimal 0.',
            'custom_harga.array' => 'Harga custom harus berupa array.',
            'alasan_penolakan.required' => 'Alasan penolakan wajib diisi.',
            'alasan_penolakan.string' => 'Alasan penolakan harus berupa teks.',
            'alasan_penolakan.max' => 'Alasan penolakan maksimal 255 karakter.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'pesanan_id' => 'pesanan',
            'action' => 'aksi',
            'biaya_pengiriman' => 'biaya pengiriman',
            'custom_harga' => 'harga custom karakter',
            'alasan_penolakan' => 'alasan penolakan',
        ];
    }

    /**
     * Validasi dinamis untuk custom_harga dan alasan_penolakan.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function ($validator): void {
            // Jika aksi tolak, alasan_penolakan wajib diisi.
            if ($this->input('action') === 'tolak') {
                $validator->errors()->add(
                    'alasan_penolakan',
                    'Alasan penolakan wajib diisi.',
                );
            }

            // Setiap harga custom harus berupa angka >= 0.
            $customHarga = $this->input('custom_harga');

            if (is_array($customHarga)) {
                foreach ($customHarga as $customHargaItem) {
                    if (! is_array($customHargaItem)) {
                        continue;
                    }

                    $hargaFinal = $customHargaItem['harga_final'] ?? null;

                    if ($hargaFinal === null || ! is_numeric($hargaFinal) || (float) $hargaFinal < 0) {
                        $validator->errors()->add(
                            'custom_harga',
                            'Harga custom harus berupa angka >= 0.',
                        );

                        break;
                    }
                }
            }
        });
    }
}
