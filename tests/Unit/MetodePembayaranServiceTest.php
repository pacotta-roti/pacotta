<?php

namespace Tests\Unit;

use App\Services\MetodePembayaranService;
use Tests\TestCase;

class MetodePembayaranServiceTest extends TestCase
{
    /**
     * @param  array<string, string|null>  $nilai
     */
    private function aturKonfigurasi(array $nilai): void
    {
        config(['pacotta.payment_methods' => array_merge([
            'qris_image_path' => null,
            'bca_account_name' => null,
            'bca_account_number' => null,
            'bca_instructions' => null,
        ], $nilai)]);
    }

    public function test_metode_lengkap_dikembalikan_berurutan(): void
    {
        $this->aturKonfigurasi([
            'qris_image_path' => 'images/qris.png',
            'bca_account_name' => 'Pacotta',
            'bca_account_number' => '1234567890',
            'bca_instructions' => 'Transfer sesuai nominal.',
        ]);

        $daftar = (new MetodePembayaranService)->daftar();

        $this->assertCount(2, $daftar);
        $this->assertSame('QRIS', $daftar[0]['metode_bayar']);
        $this->assertSame('images/qris.png', $daftar[0]['qr_image_path']);
        $this->assertSame('BCA_TRANSFER', $daftar[1]['metode_bayar']);
        $this->assertSame('1234567890', $daftar[1]['nomor_rekening']);
    }

    public function test_metode_tanpa_konfigurasi_tidak_ditampilkan(): void
    {
        $this->aturKonfigurasi([
            'qris_image_path' => 'images/qris.png',
        ]);

        $daftar = (new MetodePembayaranService)->daftar();

        $this->assertCount(1, $daftar);
        $this->assertSame('QRIS', $daftar[0]['metode_bayar']);
        $this->assertNull((new MetodePembayaranService)->instruksi('BCA_TRANSFER'));
    }

    public function test_tanpa_konfigurasi_semua_metode_kosong(): void
    {
        $this->aturKonfigurasi([]);

        $this->assertSame([], (new MetodePembayaranService)->daftar());
    }

    public function test_qris_dengan_berkas_gambar_hilang_tidak_ditampilkan(): void
    {
        $this->aturKonfigurasi([
            'qris_image_path' => 'images/qris-tidak-ada.png',
        ]);

        $this->assertSame([], (new MetodePembayaranService)->daftar());
        $this->assertNull((new MetodePembayaranService)->instruksi('QRIS'));
    }

    public function test_metode_tidak_dikenal_mengembalikan_null(): void
    {
        $this->aturKonfigurasi([
            'qris_image_path' => 'images/qris.png',
        ]);

        $this->assertNull((new MetodePembayaranService)->instruksi('TUNAI'));
    }
}
