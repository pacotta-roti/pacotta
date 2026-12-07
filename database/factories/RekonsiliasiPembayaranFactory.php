<?php

namespace Database\Factories;

use App\Models\Pesanan;
use App\Models\RekonsiliasiPembayaran;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<RekonsiliasiPembayaran>
 */
class RekonsiliasiPembayaranFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'pesanan_id' => Pesanan::factory(),
            'admin_id' => User::factory()->admin(),
            'jenis_masalah' => 'Terlambat',
            'nominal_dana' => null,
            'referensi_transaksi' => null,
            'status_kasus' => 'Terbuka',
            'keputusan' => null,
            'nominal_refund' => null,
            'keterangan' => null,
            'bukti_penyelesaian' => null,
            'diselesaikan_pada' => null,
        ];
    }
}
