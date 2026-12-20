<?php

namespace Tests\Feature\Pembayaran;

use App\Models\Pembayaran;
use App\Models\RiwayatStatusPesanan;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

class UnggahBuktiPembayaranTest extends PembayaranTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('local');
    }

    public function test_pembeli_dapat_mengunggah_bukti(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananSiapUnggah($pembeli);

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.bukti.store', $pesanan),
                [
                    'metode_bayar' => 'QRIS',
                    'bukti' => UploadedFile::fake()->create('bukti.png', 100, 'image/png'),
                ],
                ['Accept' => 'application/json'],
            )
            ->assertOk();

        $pembayaran = Pembayaran::query()->firstOrFail();

        $this->assertSame('Menunggu', $pembayaran->status_validasi);
        $this->assertSame('QRIS', $pembayaran->metode_bayar);
        $this->assertSame('Diterima', $pesanan->fresh()->status);
        $this->assertSame('QRIS', $pembayaran->detail_pembayaran_snapshot['metode_bayar'] ?? null);

        Storage::disk('local')->assertExists($pembayaran->file_bukti);

        $this->assertSame(
            0,
            RiwayatStatusPesanan::query()
                ->where('pesanan_id', $pesanan->pesanan_id)
                ->count(),
        );
    }

    public function test_upload_pertama_menyetel_konfirmasi_tanpa_konfirmasi_terpisah(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananDiterima($pembeli);
        $this->assertNull($pesanan->konfirmasi_bayar_pada);

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.bukti.store', $pesanan),
                [
                    'metode_bayar' => 'QRIS',
                    'bukti' => UploadedFile::fake()->create('bukti.png', 100, 'image/png'),
                ],
                ['Accept' => 'application/json'],
            )
            ->assertOk();

        $this->assertNotNull($pesanan->fresh()->konfirmasi_bayar_pada);
        $this->assertSame(1, Pembayaran::query()->count());
        $this->assertSame('Diterima', $pesanan->fresh()->status);
    }

    public function test_unggah_bukti_ditolak_untuk_status_dibuat(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesanan($pembeli, [
            'status' => 'Dibuat',
            'konfirmasi_bayar_pada' => now('Asia/Jakarta'),
        ]);

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.bukti.store', $pesanan),
                [
                    'metode_bayar' => 'QRIS',
                    'bukti' => UploadedFile::fake()->create('bukti.png', 100, 'image/png'),
                ],
                ['Accept' => 'application/json'],
            )
            ->assertStatus(422);
    }

    public function test_unggahan_ganda_saat_menunggu_ditolak(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananSiapUnggah($pembeli);

        Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Menunggu',
        ]);

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.bukti.store', $pesanan),
                [
                    'metode_bayar' => 'QRIS',
                    'bukti' => UploadedFile::fake()->create('bukti.png', 100, 'image/png'),
                ],
                ['Accept' => 'application/json'],
            )
            ->assertStatus(422);

        $this->assertSame(1, Pembayaran::query()->count());
    }

    public function test_unggah_bukti_setelah_batas_ditolak_dan_pesanan_dibatalkan(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananDiterima($pembeli, [
            'konfirmasi_bayar_pada' => now('Asia/Jakarta'),
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
        ]);

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.bukti.store', $pesanan),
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

    public function test_tipe_berkas_tidak_didukung_ditolak(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananSiapUnggah($pembeli);

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.bukti.store', $pesanan),
                [
                    'metode_bayar' => 'QRIS',
                    'bukti' => UploadedFile::fake()->create('bukti.txt', 10, 'text/plain'),
                ],
                ['Accept' => 'application/json'],
            )
            ->assertStatus(422)
            ->assertJsonValidationErrors('bukti');
    }

    public function test_berkas_lebih_dari_lima_mb_ditolak(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananSiapUnggah($pembeli);

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.bukti.store', $pesanan),
                [
                    'metode_bayar' => 'QRIS',
                    'bukti' => UploadedFile::fake()->create('bukti.pdf', 6000, 'application/pdf'),
                ],
                ['Accept' => 'application/json'],
            )
            ->assertStatus(422)
            ->assertJsonValidationErrors('bukti');
    }

    public function test_metode_tanpa_konfigurasi_tidak_dapat_dipilih(): void
    {
        config(['pacotta.payment_methods.qris_image_path' => null]);

        $pembeli = $this->pembeli();
        $pesanan = $this->pesananSiapUnggah($pembeli);

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.bukti.store', $pesanan),
                [
                    'metode_bayar' => 'QRIS',
                    'bukti' => UploadedFile::fake()->create('bukti.png', 100, 'image/png'),
                ],
                ['Accept' => 'application/json'],
            )
            ->assertStatus(422)
            ->assertJsonValidationErrors('metode_bayar');

        $this->assertSame(0, Pembayaran::query()->count());
    }

    public function test_pembeli_lain_tidak_dapat_mengunggah_bukti(): void
    {
        $pembeli = $this->pembeli();
        $lain = $this->pembeli();
        $pesanan = $this->pesananSiapUnggah($pembeli);

        $this->actingAs($lain)
            ->post(
                route('pembayaran.bukti.store', $pesanan),
                [
                    'metode_bayar' => 'QRIS',
                    'bukti' => UploadedFile::fake()->create('bukti.png', 100, 'image/png'),
                ],
                ['Accept' => 'application/json'],
            )
            ->assertForbidden();
    }

    public function test_metode_random_dan_mime_mismatch_ditolak(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananSiapUnggah($pembeli);

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.bukti.store', $pesanan),
                [
                    'metode_bayar' => 'CASH_PALSUE',
                    'bukti' => UploadedFile::fake()->create('bukti.png', 100, 'image/png'),
                ],
                ['Accept' => 'application/json'],
            )
            ->assertStatus(422)
            ->assertJsonValidationErrors('metode_bayar');

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.bukti.store', $pesanan),
                [
                    'metode_bayar' => 'QRIS',
                    // MIME text/plain tidak cocok dengan rule mimes/mimetypes image/pdf.
                    'bukti' => UploadedFile::fake()->create('bukti.png', 100, 'text/plain'),
                ],
                ['Accept' => 'application/json'],
            )
            ->assertStatus(422)
            ->assertJsonValidationErrors('bukti');

        $this->assertSame(0, Pembayaran::query()->count());
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_file_dibersihkan_jika_db_gagal_setelah_file_disimpan(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananSiapUnggah($pembeli);

        // Fault injection: paksa insert pembayaran gagal setelah file tersimpan.
        \App\Models\Pembayaran::creating(function (): void {
            throw new \RuntimeException('DB gagal saat simpan pembayaran.');
        });

        try {
            $this->actingAs($pembeli)
                ->post(
                    route('pembayaran.bukti.store', $pesanan),
                    [
                        'metode_bayar' => 'QRIS',
                        'bukti' => UploadedFile::fake()->create('bukti.png', 100, 'image/png'),
                    ],
                    ['Accept' => 'application/json'],
                );
            $this->fail('Request seharusnya gagal karena insert pembayaran dipaksa gagal.');
        } catch (\RuntimeException) {
            // Expected: DB gagal.
        }

        $files = Storage::disk('local')->allFiles('bukti-pembayaran/'.$pesanan->pesanan_id);
        $this->assertSame([], $files, 'File bukti harus dibersihkan saat DB gagal setelah store.');
    }
}

