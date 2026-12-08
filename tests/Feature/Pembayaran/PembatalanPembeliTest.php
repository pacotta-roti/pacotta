<?php

namespace Tests\Feature\Pembayaran;

use App\Models\RiwayatStatusPesanan;

class PembatalanPembeliTest extends PembayaranTestCase
{
    public function test_pembeli_dapat_membatalkan_pesanan_dibuat(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesanan($pembeli, [
            'status' => 'Dibuat',
            'tanggal_pelaksanaan' => $this->tanggalDepan(),
        ]);

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.batal', $pesanan),
                ['alasan' => 'Rencana berubah.'],
                ['Accept' => 'application/json'],
            )
            ->assertOk();

        $pesanan->refresh();

        $this->assertSame('Dibatalkan', $pesanan->status);
        $this->assertSame('Pembeli', $pesanan->dibatalkan_oleh);
        $this->assertSame('Rencana berubah.', $pesanan->alasan_pembatalan);
        $this->assertNotNull($pesanan->dibatalkan_pada);

        $this->assertSame(
            1,
            RiwayatStatusPesanan::query()
                ->where('pesanan_id', $pesanan->pesanan_id)
                ->where('status_baru', 'Dibatalkan')
                ->where('diubah_oleh', 'Pembeli')
                ->count(),
        );
    }

    public function test_pembeli_dapat_membatalkan_pesanan_diterima_sebelum_konfirmasi(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananDiterima($pembeli);

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.batal', $pesanan),
                [],
                ['Accept' => 'application/json'],
            )
            ->assertOk();

        $this->assertSame('Dibatalkan', $pesanan->fresh()->status);
        $this->assertSame('Dibatalkan oleh pembeli.', $pesanan->fresh()->alasan_pembatalan);
    }

    public function test_konfirmasi_tanpa_proof_tidak_menghalangi_pembatalan(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananSiapUnggah($pembeli);

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.batal', $pesanan),
                [],
                ['Accept' => 'application/json'],
            )
            ->assertOk();

        $this->assertSame('Dibatalkan', $pesanan->fresh()->status);
    }

    public function test_pembatalan_tidak_tersedia_setelah_proof_ditolak(): void
    {
        [$pesanan] = $this->pesananBuktiTidakValid($this->pembeli());

        $this->actingAs($pesanan->pembeli)
            ->post(
                route('pembayaran.batal', $pesanan),
                [],
                ['Accept' => 'application/json'],
            )
            ->assertStatus(422);

        $this->assertSame('Diterima', $pesanan->fresh()->status);
    }

    public function test_pembatalan_tidak_tersedia_saat_proof_menunggu(): void
    {
        [$pesanan] = $this->pesananMenungguValidasi($this->pembeli());

        $this->actingAs($pesanan->pembeli)
            ->post(
                route('pembayaran.batal', $pesanan),
                [],
                ['Accept' => 'application/json'],
            )
            ->assertStatus(422);

        $this->assertSame('Diterima', $pesanan->fresh()->status);
    }

    public function test_pembatalan_tidak_tersedia_setelah_proof_valid(): void
    {
        [$pesanan] = $this->pesananMenungguValidasi($this->pembeli());
        $pesanan->pembayaran()->update(['status_validasi' => 'Valid']);
        $pesanan->update(['status' => 'Diproses']);

        $this->actingAs($pesanan->pembeli)
            ->post(
                route('pembayaran.batal', $pesanan),
                [],
                ['Accept' => 'application/json'],
            )
            ->assertStatus(422);

        $this->assertSame('Diproses', $pesanan->fresh()->status);
    }

    public function test_pembeli_lain_tidak_dapat_membatalkan(): void
    {
        $pesanan = $this->pesananDiterima($this->pembeli());

        $this->actingAs($this->pembeli())
            ->post(
                route('pembayaran.batal', $pesanan),
                [],
                ['Accept' => 'application/json'],
            )
            ->assertForbidden();
    }

    public function test_pembatalan_setelah_batas_menjadi_pembatalan_sistem(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananDiterima($pembeli, [
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
        ]);

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.batal', $pesanan),
                ['alasan' => 'Terlambat.'],
                ['Accept' => 'application/json'],
            )
            ->assertStatus(422);

        $pesanan->refresh();

        $this->assertSame('Dibatalkan', $pesanan->status);
        $this->assertSame('Sistem', $pesanan->dibatalkan_oleh);
        $this->assertStringContainsString('Batas waktu', (string) $pesanan->alasan_pembatalan);
    }

    public function test_alasan_pembatalan_dibatasi_255_karakter(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananDiterima($pembeli);

        $this->actingAs($pembeli)
            ->post(
                route('pembayaran.batal', $pesanan),
                ['alasan' => str_repeat('a', 256)],
                ['Accept' => 'application/json'],
            )
            ->assertStatus(422)
            ->assertJsonValidationErrors('alasan');

        $this->assertSame('Diterima', $pesanan->fresh()->status);
    }
}
