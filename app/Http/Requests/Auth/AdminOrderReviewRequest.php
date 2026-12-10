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
            $rules['additional_selection'] = ['required', 'array'];
            $rules['additional_selection.*.item_id'] = ['required', 'integer', 'distinct'];
            $rules['additional_selection.*.additional_ids'] = ['present', 'array'];
            $rules['additional_selection.*.additional_ids.*'] = ['integer'];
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
            'additional_selection.required' => 'Pilihan additional wajib dikirim.',
            'additional_selection.array' => 'Pilihan additional harus berupa array.',
            'additional_selection.*.item_id.required' => 'Baris pesanan wajib dipilih.',
            'additional_selection.*.item_id.integer' => 'Baris pesanan tidak valid.',
            'additional_selection.*.item_id.distinct' => 'Pilihan additional per baris hanya boleh dikirim satu kali.',
            'additional_selection.*.additional_ids.present' => 'Pilihan additional per baris wajib dikirim.',
            'additional_selection.*.additional_ids.array' => 'Pilihan additional per baris harus berupa array.',
            'additional_selection.*.additional_ids.*.integer' => 'Jenis additional tidak valid.',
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
            'additional_selection' => 'pilihan additional',
            'additional_selection.*.item_id' => 'baris pesanan',
            'additional_selection.*.additional_ids' => 'pilihan additional',
            'additional_selection.*.additional_ids.*' => 'jenis additional',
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
