<?php

namespace Tests\Feature\Pembayaran;

use App\Models\Pembayaran;
use App\Models\RiwayatStatusPesanan;
use App\Services\PembatalanOtomatisService;
use App\Support\Waktu;
use Illuminate\Support\Facades\Artisan;

class PembatalanOtomatisTest extends PembayaranTestCase
{
    public function test_perintah_membatalkan_semua_status_yang_kedaluwarsa(): void
    {
        $pembeli = $this->pembeli();
        $kedaluwarsa = $this->tanggalHariIni();

        $statuses = [
            'Dibuat',
            'Diterima',
            'Menunggu Validasi',
            'Bukti Tidak Valid',
        ];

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

    public function test_bukti_yang_masih_menunggu_ditandai_kedaluwarsa(): void
    {
        $pembeli = $this->pembeli();

        $pesanan = $this->pesanan($pembeli, [
            'status' => 'Menunggu Validasi',
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
            'total_harga' => 100000,
        ]);

        $pembayaran = Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Menunggu',
        ]);

        Artisan::call('pembayaran:batalkan-kedaluwarsa');

        $pembayaran->refresh();

        $this->assertSame('Kedaluwarsa', $pembayaran->status_validasi);
        $this->assertNotNull($pembayaran->divalidasi_pada);
        $this->assertStringContainsString('Kedaluwarsa otomatis', (string) $pembayaran->catatan_validasi);
    }

    public function test_pesanan_dibayar_tidak_dibatalkan(): void
    {
        $pesanan = $this->pesanan($this->pembeli(), [
            'status' => 'Dibayar',
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
            'dibayar_pada' => Waktu::sekarang(),
            'total_harga' => 100000,
        ]);

        Artisan::call('pembayaran:batalkan-kedaluwarsa');

        $this->assertSame('Dibayar', $pesanan->fresh()->status);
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
