<?php

namespace Database\Factories;

use App\Models\Pesanan;
use App\Models\User;
use App\Support\BatasPembayaran;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Pesanan>
 */
class PesananFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $tanggalPelaksanaan = now('Asia/Jakarta')->addDays(3)->toDateString();

        return [
            'pembeli_id' => User::factory(),
            'nomor_pesanan' => 'PCT-'.Str::upper(Str::random(8)),
            'nama_pembeli' => fake()->name(),
            'kontak_pembeli' => '628'.fake()->numerify('##########'),
            'metode_pengambilan' => 'delivery',
            'alamat_pengiriman' => fake()->address(),
            'tanggal_pelaksanaan' => $tanggalPelaksanaan,
            'catatan_custom' => null,
            'biaya_pengiriman' => 0,
            'total_harga' => 0,
            'status' => 'Dibuat',
            'batas_pembayaran_pada' => BatasPembayaran::untuk($tanggalPelaksanaan)
                ->setTimezone(BatasPembayaran::ZONA_WAKTU)
                ->format('Y-m-d H:i:s'),
            'admin_finalisasi_id' => null,
        ];
    }

    /**
     * Pesanan yang sudah disetujui admin dan menunggu pembayaran (Diterima).
     */
    public function diterima(): static
    {
        return $this->state(fn (): array => [
            'status' => 'Diterima',
            'difinalisasi_pada' => now('Asia/Jakarta'),
        ]);
    }

    /**
     * Pesanan dengan bukti pembayaran menunggu validasi admin.
     */
    public function menungguValidasi(): static
    {
        return $this->state(fn (): array => [
            'status' => 'Menunggu Validasi',
            'konfirmasi_bayar_pada' => now('Asia/Jakarta'),
        ]);
    }
}
