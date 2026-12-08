<?php

namespace Database\Factories;

use App\Models\Pembayaran;
use App\Models\Pesanan;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Pembayaran>
 */
class PembayaranFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'pesanan_id' => Pesanan::factory(),
            'metode_bayar' => 'QRIS',
            'file_bukti' => 'bukti-pembayaran/contoh/bukti.jpg',
            'status_validasi' => 'Menunggu',
            'nominal_pembayaran' => null,
            'referensi_transaksi' => null,
            'diunggah_pada' => now('Asia/Jakarta'),
            'divalidasi_pada' => null,
            'catatan_validasi' => null,
            'admin_id' => null,
            'detail_pembayaran_snapshot' => null,
        ];
    }
}
