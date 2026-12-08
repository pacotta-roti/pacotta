<?php

namespace Tests\Feature\Pembayaran;

use App\Models\Pembayaran;
use App\Models\RiwayatStatusPesanan;
use App\Services\PembatalanOtomatisService;
use App\Support\BatasPembayaran;
use App\Support\Waktu;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Artisan;

class PembatalanOtomatisTest extends PembayaranTestCase
{
    public function test_perintah_membatalkan_dibuat_diterima_tanpa_proof_tanpa_kedaluwarsa_attempt(): void
    {
        $pembeli = $this->pembeli();
        $kedaluwarsa = $this->tanggalHariIni();

        $statuses = ['Dibuat', 'Diterima'];
        $pesananList = [];

        foreach ($statuses as $status) {
            $pesananList[$status] = $this->pesanan($pembeli, [
                'status' => $status,
                'tanggal_pelaksanaan' => $kedaluwarsa,
                'total_harga' => 100000,
            ]);
        }

        Artisan::call('pembayaran:batalkan-kedaluwarsa');

        foreach ($pesananList as $status => $pesanan) {
            $segar = $pesanan->fresh();

            $this->assertSame('Dibatalkan', $segar->status, "Status {$status} harus dibatalkan.");
            $this->assertSame('Sistem', $segar->dibatalkan_oleh);
            $this->assertNotNull($segar->dibatalkan_pada);
        }
    }

    public function test_bukti_menunggu_tepat_waktu_tidak_dibatalkan(): void
    {
        $pesanan = $this->pesanan($this->pembeli(), [
            'status' => 'Diterima',
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
            'total_harga' => 100000,
        ]);

        $deadline = BatasPembayaran::untukPesanan($pesanan);

        Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Menunggu',
            'diunggah_pada' => $deadline,
        ]);

        // Simulasikan scheduler/admin terlambat; proof tepat waktu dilindungi.
        CarbonImmutable::setTestNow($deadline->addMinute());

        try {
            Artisan::call('pembayaran:batalkan-kedaluwarsa');

            $this->assertSame('Diterima', $pesanan->fresh()->status);
            $this->assertSame('Menunggu', Pembayaran::query()->firstOrFail()->status_validasi);
            $this->assertNotSame('Kedaluwarsa', Pembayaran::query()->firstOrFail()->status_validasi);
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_attempt_tidak_valid_setelah_deadline_dibatalkan_tanpa_mengubah_attempt(): void
    {
        $pesanan = $this->pesanan($this->pembeli(), [
            'status' => 'Diterima',
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
            'total_harga' => 100000,
        ]);

        $deadline = BatasPembayaran::untukPesanan($pesanan);

        $pembayaran = Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Tidak Valid',
            'diunggah_pada' => $deadline->subMinute(),
            'divalidasi_pada' => $deadline->subMinute(),
            'catatan_validasi' => 'Bukti tidak terbaca.',
        ]);

        CarbonImmutable::setTestNow($deadline->addMinute());

        try {
            Artisan::call('pembayaran:batalkan-kedaluwarsa');

            $this->assertSame('Dibatalkan', $pesanan->fresh()->status);
            $this->assertSame('Tidak Valid', $pembayaran->fresh()->status_validasi);
            $this->assertSame('Bukti tidak terbaca.', $pembayaran->fresh()->catatan_validasi);
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_proof_diunggah_terlambat_tidak_mengaman(): void
    {
        $pesanan = $this->pesanan($this->pembeli(), [
            'status' => 'Diterima',
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
            'total_harga' => 100000,
        ]);

        $deadline = BatasPembayaran::untukPesanan($pesanan);

        Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Menunggu',
            'diunggah_pada' => $deadline->addMinute(),
        ]);

        CarbonImmutable::setTestNow($deadline->addMinutes(2));

        try {
            Artisan::call('pembayaran:batalkan-kedaluwarsa');
            $this->assertSame('Dibatalkan', $pesanan->fresh()->status);
            $this->assertSame('Menunggu', Pembayaran::query()->firstOrFail()->status_validasi);
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_pesanan_diproses_tidak_dibatalkan(): void
    {
        $pesanan = $this->pesanan($this->pembeli(), [
            'status' => 'Diproses',
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
            'dibayar_pada' => Waktu::sekarang(),
            'total_harga' => 100000,
        ]);

        Artisan::call('pembayaran:batalkan-kedaluwarsa');

        $this->assertSame('Diproses', $pesanan->fresh()->status);
    }

    public function test_pesanan_yang_belum_kedaluwarsa_tidak_dibatalkan(): void
    {
        $pesanan = $this->pesanan($this->pembeli(), [
            'status' => 'Diterima',
            'tanggal_pelaksanaan' => $this->tanggalDepan(),
        ]);

        Artisan::call('pembayaran:batalkan-kedaluwarsa');

        $this->assertSame('Diterima', $pesanan->fresh()->status);
    }

    public function test_pemrosesan_berulang_idempoten(): void
    {
        $pesanan = $this->pesanan($this->pembeli(), [
            'status' => 'Diterima',
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
        ]);

        Artisan::call('pembayaran:batalkan-kedaluwarsa');
        Artisan::call('pembayaran:batalkan-kedaluwarsa');

        $this->assertSame(
            1,
            RiwayatStatusPesanan::query()
                ->where('pesanan_id', $pesanan->pesanan_id)
                ->where('status_baru', 'Dibatalkan')
                ->count(),
        );
    }

    public function test_layanan_hanya_memproses_pesanan_milik_pembeli_tertentu(): void
    {
        $pembeli = $this->pembeli();
        $lain = $this->pembeli();

        $milikPembeli = $this->pesanan($pembeli, [
            'status' => 'Diterima',
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
        ]);

        $milikLain = $this->pesanan($lain, [
            'status' => 'Diterima',
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
        ]);

        $jumlah = app(PembatalanOtomatisService::class)->batalkanKedaluwarsa($pembeli->id);

        $this->assertSame(1, $jumlah);
        $this->assertSame('Dibatalkan', $milikPembeli->fresh()->status);
        $this->assertSame('Diterima', $milikLain->fresh()->status);
    }

    public function test_membuka_halaman_pembayaran_membatalkan_pesanan_kedaluwarsa(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananDiterima($pembeli, [
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
        ]);

        $response = $this->actingAs($pembeli)
            ->getJson(route('pembayaran.show', $pesanan));

        $response->assertOk()
            ->assertJsonPath('pesanan.status', 'Dibatalkan')
            ->assertJsonPath('pesanan.kedaluwarsa', true)
            ->assertJsonPath('aksi.bisa_konfirmasi', false);

        $this->assertSame('Dibatalkan', $pesanan->fresh()->status);
    }
}
