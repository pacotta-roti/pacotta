<?php

namespace Tests\Feature\Pembayaran;

use App\Support\BatasPembayaran;

class KonfirmasiPembayaranTest extends PembayaranTestCase
{
    public function test_pembeli_dapat_konfirmasi_pesanan_diterima(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananDiterima($pembeli);

        $this->actingAs($pembeli)
            ->postJson(route('pembayaran.konfirmasi', $pesanan))
            ->assertOk();

        $this->assertNotNull($pesanan->fresh()->konfirmasi_bayar_pada);
    }

    public function test_konfirmasi_ditolak_untuk_status_dibuat(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesanan($pembeli, ['status' => 'Dibuat']);

        $this->actingAs($pembeli)
            ->postJson(route('pembayaran.konfirmasi', $pesanan))
            ->assertStatus(422);

        $this->assertNull($pesanan->fresh()->konfirmasi_bayar_pada);
    }

    public function test_pembeli_lain_tidak_dapat_konfirmasi(): void
    {
        $pembeli = $this->pembeli();
        $lain = $this->pembeli();
        $pesanan = $this->pesananDiterima($pembeli);

        $this->actingAs($lain)
            ->postJson(route('pembayaran.konfirmasi', $pesanan))
            ->assertForbidden();
    }

    public function test_konfirmasi_setelah_batas_ditolak_dan_pesanan_dibatalkan(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananDiterima($pembeli, [
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
        ]);

        $this->actingAs($pembeli)
            ->postJson(route('pembayaran.konfirmasi', $pesanan))
            ->assertStatus(422);

        $this->assertSame('Dibatalkan', $pesanan->fresh()->status);
    }

    public function test_show_mengirim_batas_pembayaran_wib_dan_aksi(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananDiterima($pembeli);

        $response = $this->actingAs($pembeli)
            ->getJson(route('pembayaran.show', $pesanan));

        $response->assertOk()
            ->assertJsonPath('pesanan.status', 'Diterima')
            ->assertJsonPath('pesanan.kedaluwarsa', false)
            ->assertJsonPath('aksi.bisa_konfirmasi', true)
            ->assertJsonPath('aksi.bisa_unggah', false);

        $batas = (string) $response->json('pesanan.batas_pembayaran_pada');

        $this->assertStringEndsWith('+07:00', $batas);
        $this->assertSame(
            BatasPembayaran::untuk($this->tanggalDepan())
                ->setTimezone(BatasPembayaran::ZONA_WAKTU)
                ->toIso8601String(),
            $batas,
        );
    }

    public function test_show_ditolak_untuk_bukan_pemilik(): void
    {
        $pembeli = $this->pembeli();
        $lain = $this->pembeli();
        $pesanan = $this->pesananDiterima($pembeli);

        $this->actingAs($lain)
            ->getJson(route('pembayaran.show', $pesanan))
            ->assertForbidden();
    }
}
