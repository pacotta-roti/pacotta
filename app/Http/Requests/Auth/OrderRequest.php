<?php

namespace App\Http\Requests\Auth;

use App\Rules\CatatanValid;
use App\Support\BatasPembayaran;
use App\Support\Waktu;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class OrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null && ! $this->user()->is_admin;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $rules = [
            // Nama penerima opsional; fallback `$user->name`.
            'nama_pembeli' => ['nullable', 'string', 'max:100'],
            // Nomor WhatsApp opsional; fallback `$user->no_whatsapp`.
            'kontak_pembeli' => [
                'nullable',
                'string',
                'max:20',
                'regex:/^62[0-9]{8,13}$/',
            ],
            'metode_pengambilan' => ['required', Rule::in(['delivery', 'pick_up'])],
            'alamat_pengiriman' => [
                'nullable',
                'string',
                'required_if:metode_pengambilan,delivery',
            ],
            'tanggal_pelaksanaan' => [
                'required',
                'date_format:Y-m-d',
                'after_or_equal:tomorrow',
            ],
            'custom_karakter' => ['nullable', 'array'],
            'custom_karakter.*.item_id' => ['nullable', 'integer'],
            'custom_karakter.*.foto_referensi_path' => [
                'nullable',
                'string',
                'max:255',
            ],
            'custom_karakter.*.catatan' => [
                'nullable',
                'string',
                new CatatanValid,
            ],
        ];

        return $rules;
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'kontak_pembeli.regex' => 'Nomor WhatsApp harus memakai format internasional, contoh 6281234567890.',
            'metode_pengambilan.required' => 'Cara menerima pesanan wajib dipilih.',
            'alamat_pengiriman.required_if' => 'Alamat pengiriman wajib diisi untuk pengiriman.',
            'tanggal_pelaksanaan.required' => 'Tanggal pelaksanaan wajib diisi.',
            'tanggal_pelaksanaan.date_format' => 'Tanggal pelaksanaan harus format YYYY-MM-DD.',
            'tanggal_pelaksanaan.after_or_equal' => 'Tanggal pelaksanaan minimal H+1 (hari berikutnya).',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'nama_pembeli' => 'nama penerima',
            'kontak_pembeli' => 'nomor WhatsApp',
            'metode_pengambilan' => 'cara menerima pesanan',
            'alamat_pengiriman' => 'alamat pengiriman',
            'tanggal_pelaksanaan' => 'tanggal pelaksanaan',
            'custom_karakter' => 'custom karakter',
            'custom_karakter.*.item_id' => 'item kue',
            'custom_karakter.*.foto_referensi_path' => 'foto referensi',
            'custom_karakter.*.catatan' => 'catatan',
        ];
    }

    protected function prepareForValidation(): void
    {
        $kontak = $this->input('kontak_pembeli');

        if (is_string($kontak) || $kontak === null) {
            $this->merge([
                'kontak_pembeli' => $this->normalizeWhatsApp($kontak),
            ]);
        }

        // Frontend memakai `pick_up`; terima alias `pickup`.
        if ($this->input('metode_pengambilan') === 'pickup') {
            $this->merge(['metode_pengambilan' => 'pick_up']);
        }

        $nama = $this->input('nama_pembeli');
        if (is_string($nama)) {
            $this->merge(['nama_pembeli' => trim($nama)]);
        }
    }

    private function normalizeWhatsApp(mixed $value): mixed
    {
        if (! is_string($value)) {
            return $value;
        }

        $digits = preg_replace('/\D+/', '', $value) ?? '';

        if (str_starts_with($digits, '0')) {
            $digits = '62'.substr($digits, 1);
        } elseif (str_starts_with($digits, '8')) {
            $digits = '62'.$digits;
        }

        return $digits;
    }

    /**
     * Validasi tambahan: tanggal pelaksanaan tidak boleh menyebabkan
     * batas pembayaran (H-1 19:00 WIB) sudah terlewat.
     */
    public function withValidator(
        Validator $validator
    ): void {
        $validator->after(function ($validator) {
            $tanggal = $this->input('tanggal_pelaksanaan');

            if (! $tanggal) {
                return;
            }

            $tanggalPelaksanaan = \DateTime::createFromFormat('Y-m-d', $tanggal);
            if (! $tanggalPelaksanaan) {
                return;
            }

            // Batas pembayaran = H-1 pukul 19:00:00 WIB; dikembalikan sebagai UTC.
            $batasPembayaran = BatasPembayaran::untuk(
                $tanggalPelaksanaan->format('Y-m-d')
            );

            $now = Waktu::sekarang()->setTimezone(BatasPembayaran::ZONA_WAKTU);

            if ($now->getTimestamp() > $batasPembayaran->getTimestamp()) {
                $validator->errors()->add(
                    'tanggal_pelaksanaan',
                    'Tanggal pelaksanaan tidak valid: batas pembayaran (H-1 pukul 19.00 WIB) sudah terlewat. Pilih tanggal berikutnya.'
                );
            }

            // Aturan H+1: pemesanan besok hanya sebelum pukul 19:00 WIB hari ini
            $besok = clone $now;
            $besok = $besok->modify('+1 day');
            $besok = $besok->setTime(0, 0, 0);

            if ($tanggalPelaksanaan->format('Y-m-d') === $besok->format('Y-m-d')) {
                $cutoffBespok = clone $now;
                $cutoffBespok = $cutoffBespok->setTime(19, 0, 0);

                if ($now >= $cutoffBespok) {
                    $validator->errors()->add(
                        'tanggal_pelaksanaan',
                        'Pemesanan untuk besok hanya dapat dibuat sebelum pukul 19.00 WIB. Pilih tanggal lusa atau berikutnya.'
                    );
                }
            }
        });
    }
}
