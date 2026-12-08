<?php

namespace Tests\Feature;

use App\Models\Pesanan;
use App\Models\User;
use App\Support\BatasPembayaran;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class ConvertOrderPaymentTimestampsToUtcTest extends TestCase
{
    use RefreshDatabase;

    public function test_migration_converts_known_wib_wall_clock_to_utc_and_is_reversible_without_touching_null_or_dates(): void
    {
        $pesanan = Pesanan::query()->create([
            'pembeli_id' => User::factory()->create()->id,
            'nomor_pesanan' => 'PCT-TIMEZONE',
            'nama_pembeli' => 'Timezone',
            'kontak_pembeli' => '6281234567890',
            'metode_pengambilan' => 'pick_up',
            'alamat_pengiriman' => null,
            'tanggal_pelaksanaan' => '2026-12-10',
            'catatan_custom' => null,
            'biaya_pengiriman' => 0,
            'total_harga' => '0.00',
            'status' => 'Dibuat',
            'batas_pembayaran_pada' => BatasPembayaran::untuk('2026-12-10'),
            'admin_finalisasi_id' => null,
        ]);

        // Migration already ran; insert a known WIB value after it, then run up.
        DB::table('pesanan')
            ->where('pesanan_id', $pesanan->pesanan_id)
            ->update(['batas_pembayaran_pada' => '2026-12-09 19:00:00']);

        DB::table('riwayat_status_pesanan')->insert([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_lama' => null,
            'status_baru' => 'Dibuat',
            'diubah_oleh' => 'Pembeli',
            'diubah_pada' => '2026-12-08 10:48:02',
        ]);

        $migration = require database_path('migrations/2026_12_08_000004_convert_order_payment_timestamps_to_utc.php');
        $migration->up();

        $this->assertSame(
            '2026-12-09 12:00:00',
            DB::table('pesanan')->where('pesanan_id', $pesanan->pesanan_id)->value('batas_pembayaran_pada'),
        );
        $this->assertSame(
            '2026-12-10',
            substr((string) DB::table('pesanan')->where('pesanan_id', $pesanan->pesanan_id)->value('tanggal_pelaksanaan'), 0, 10),
        );
        $this->assertSame(
            '2026-12-08 03:48:02',
            DB::table('riwayat_status_pesanan')->where('pesanan_id', $pesanan->pesanan_id)->value('diubah_pada'),
        );

        $migration->down();

        $this->assertSame(
            '2026-12-09 19:00:00',
            DB::table('pesanan')->where('pesanan_id', $pesanan->pesanan_id)->value('batas_pembayaran_pada'),
        );
    }
}
