<?php

namespace App\Http\Requests\Admin;

use App\Models\Pesanan;
use Illuminate\Foundation\Http\FormRequest;

class KirimPesananRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null && (bool) $user->is_admin;
    }

    protected function prepareForValidation(): void
    {
        $tautanPengiriman = $this->input('tautan_pengiriman');

        if (is_string($tautanPengiriman)) {
            $this->merge([
                'tautan_pengiriman' => trim($tautanPengiriman),
            ]);
        }
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $pesanan = $this->route('pesanan');
        $pickUp = $pesanan instanceof Pesanan
            && $pesanan->metode_pengambilan === 'pick_up';

        return [
            'tautan_pengiriman' => $pickUp
                ? ['exclude']
                : ['required', 'string', 'url', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'tautan_pengiriman.required' => 'Link jasa pengiriman Shopee Instant wajib diisi.',
            'tautan_pengiriman.url' => 'Link jasa pengiriman harus berupa URL yang valid.',
            'tautan_pengiriman.max' => 'Link jasa pengiriman maksimal 255 karakter.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'tautan_pengiriman' => 'link jasa pengiriman',
        ];
    }
}
