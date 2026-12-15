<?php

namespace App\Http\Requests\Auth;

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
            // ID order canonical berasal dari route; body pesanan_id opsional match.
            'pesanan_id' => ['sometimes', 'nullable', 'integer'],
            'action' => ['required', Rule::in(['konfirmasi', 'tolak'])],
        ];

        if ($this->input('action') === 'konfirmasi') {
            $rules['biaya_pengiriman'] = ['required', 'numeric', 'min:0', 'decimal:0,2'];
            $rules['custom_harga'] = ['nullable', 'array'];
            $rules['custom_harga.*.item_id'] = ['required', 'integer', 'distinct'];
            $rules['custom_harga.*.harga_final'] = [
                'required',
                'numeric',
                'min:0',
                'decimal:0,2',
            ];
            $rules['biaya_tambahan'] = ['nullable', 'numeric', 'min:0', 'decimal:0,2'];
        }

        if ($this->input('action') === 'tolak') {
            $rules['alasan_penolakan'] = ['required', 'string', 'max:255'];
        }

        return $rules;
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'pesanan_id.integer' => 'Pesanan tidak valid.',
            'action.required' => 'Aksi wajib dipilih.',
            'action.in' => 'Aksi tidak valid.',
            'biaya_pengiriman.required' => 'Biaya pengiriman wajib diisi.',
            'biaya_pengiriman.numeric' => 'Biaya pengiriman harus berupa angka.',
            'biaya_pengiriman.min' => 'Biaya pengiriman minimal 0.',
            'biaya_pengiriman.decimal' => 'Biaya pengiriman maksimal 2 digit desimal.',
            'custom_harga.array' => 'Harga custom harus berupa array.',
            'custom_harga.*.item_id.required' => 'Baris custom wajib dipilih.',
            'custom_harga.*.item_id.integer' => 'Baris custom tidak valid.',
            'custom_harga.*.item_id.distinct' => 'Harga custom per baris hanya boleh diisi satu kali.',
            'custom_harga.*.harga_final.required' => 'Harga custom wajib diisi.',
            'custom_harga.*.harga_final.numeric' => 'Harga custom harus berupa angka.',
            'custom_harga.*.harga_final.min' => 'Harga custom minimal 0.',
            'custom_harga.*.harga_final.decimal' => 'Harga custom maksimal 2 digit desimal.',
            'biaya_tambahan.numeric' => 'Biaya tambahan harus berupa angka.',
            'biaya_tambahan.min' => 'Biaya tambahan minimal 0.',
            'biaya_tambahan.decimal' => 'Biaya tambahan maksimal 2 digit desimal.',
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
            'custom_harga.*.item_id' => 'baris custom',
            'custom_harga.*.harga_final' => 'harga custom',
            'biaya_tambahan' => 'biaya tambahan',
            'alasan_penolakan' => 'alasan penolakan',
        ];
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('alasan_penolakan'))) {
            $this->merge([
                'alasan_penolakan' => trim($this->input('alasan_penolakan')),
            ]);
        }
    }
}
