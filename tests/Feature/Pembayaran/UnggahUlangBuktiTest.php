<?php

namespace Tests\Feature\Pembayaran;

use App\Models\Pembayaran;
use App\Models\RiwayatStatusPesanan;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class UnggahUlangBuktiTest extends PembayaranTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('local');
    }

    public function test_pembeli_dapat_mengunggah_ulang_setelah_ditolak(): void
    {
        [$pesanan, $lama] = $this->pesananBuktiTidakValid($this->pembeli());

        $this->actingAs($pesanan->pembeli)
            ->post(
                route('pembayaran.bukti.ulang', $pesanan),
                [
                    'metode_bayar' => 'BCA_TRANSFER',
                    'bukti' => UploadedFile::fake()->create('bukti-baru.pdf', 200, 'application/pdf'),
                ],
                ['Accept' => 'application/json'],
            )
            ->assertOk();

        $baru = Pembayaran::query()
            ->where('pesanan_id', $pesanan->pesanan_id)
            ->where('pembayaran_id', '!=', $lama->pembayaran_id)
            ->firstOrFail();

        $this->assertSame('Menunggu', $baru->status_validasi);
        $this->assertSame('BCA_TRANSFER', $baru->metode_bayar);
        $this->assertSame('Menunggu Validasi', $pesanan->fresh()->status);
        $this->assertSame('BCA_TRANSFER', $baru->detail_pembayaran_snapshot['metode_bayar'] ?? null);
        Storage::disk('local')->assertExists($baru->file_bukti);

        $this->assertSame(
            1,
            RiwayatStatusPesanan::query()
                ->where('pesanan_id', $pesanan->pesanan_id)
                ->where('status_baru', 'Menunggu Validasi')
                ->where('keterangan', 'Pembeli mengunggah ulang bukti pembayaran.')
                ->count(),
        );
    }

    public function test_unggah_ulang_ditolak_bila_status_bukan_bukti_tidak_valid(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananSiapUnggah($pembeli);

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.bukti.ulang', $pesanan),
                [
                    'metode_bayar' => 'QRIS',
                    'bukti' => UploadedFile::fake()->create('bukti.png', 100, 'image/png'),
                ],
                ['Accept' => 'application/json'],
            )
            ->assertStatus(422)
            ->assertJsonValidationErrors('bukti');

        $this->assertSame(0, Pembayaran::query()->count());
    }

    public function test_unggah_ulang_ditolak_setelah_batas_dan_pesanan_dibatalkan(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananDiterima($pembeli, [
            'status' => 'Bukti Tidak Valid',
            'konfirmasi_bayar_pada' => now('Asia/Jakarta'),
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
        ]);

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.bukti.ulang', $pesanan),
                [
                    'metode_bayar' => 'QRIS',
                    'bukti' => UploadedFile::fake()->create('bukti.png', 100, 'image/png'),
                ],
                ['Accept' => 'application/json'],
            )
            ->assertStatus(422);

        $this->assertSame('Dibatalkan', $pesanan->fresh()->status);
        $this->assertSame(0, Pembayaran::query()->count());
    }

    public function test_pembeli_lain_tidak_dapat_mengunggah_ulang(): void
    {
        [$pesanan] = $this->pesananBuktiTidakValid($this->pembeli());

        $this->actingAs($this->pembeli())
            ->post(
                route('pembayaran.bukti.ulang', $pesanan),
                [
                    'metode_bayar' => 'QRIS',
                    'bukti' => UploadedFile::fake()->create('bukti.png', 100, 'image/png'),
                ],
                ['Accept' => 'application/json'],
            )
            ->assertForbidden();
    }
}
