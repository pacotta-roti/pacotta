<?php

namespace Tests\Feature\Pembayaran;

use App\Models\Pembayaran;
use App\Models\Pesanan;
use App\Models\User;
use App\Support\Waktu;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Dasar pengujian modul pembayaran.
 *
 * Data QRIS/BCA pada environment pengujian tidak diisi, jadi konfigurasi
 * fallback diisi di sini agar perilaku "metode tersedia" dapat diuji tanpa
 * menyentuh berkas konfigurasi repo.
 */
abstract class PembayaranTestCase extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'pacotta.payment_methods.qris_image_path' => 'images/qris.png',
            'pacotta.payment_methods.bca_account_name' => 'Pacotta',
            'pacotta.payment_methods.bca_account_number' => '1234567890',
            'pacotta.payment_methods.bca_instructions' => 'Transfer sesuai nominal final.',
        ]);
    }

    protected function pembeli(): User
    {
        return User::factory()->create();
    }

    protected function admin(): User
    {
        return User::factory()->admin()->create();
    }

    protected function tanggalDepan(int $hari = 3): string
    {
        return Waktu::sekarang()->addDays($hari)->toDateString();
    }

    protected function tanggalHariIni(): string
    {
        return Waktu::sekarang()->toDateString();
    }

    /**
     * @param  array<string, mixed>  $atribut
     */
    protected function pesanan(
        User $pembeli,
        array $atribut = [],
    ): Pesanan {
        return Pesanan::factory()
            ->for($pembeli, 'pembeli')
            ->create($atribut);
    }

    /**
     * Pesanan berstatus Diterima dan siap dibayar.
     *
     * @param  array<string, mixed>  $atribut
     */
    protected function pesananDiterima(
        User $pembeli,
        array $atribut = [],
        float $total = 150000,
    ): Pesanan {
        return $this->pesanan($pembeli, [
            'status' => 'Diterima',
            'total_harga' => $total,
            'tanggal_pelaksanaan' => $this->tanggalDepan(),
            ...$atribut,
        ]);
    }

    /**
     * Pesanan Diterima yang sudah dikonfirmasi pembeli.
     */
    protected function pesananSiapUnggah(
        User $pembeli,
        float $total = 150000,
    ): Pesanan {
        return $this->pesananDiterima($pembeli, [
            'konfirmasi_bayar_pada' => Waktu::sekarang(),
        ], $total);
    }

    /**
     * Pesanan dengan bukti menunggu validasi admin.
     *
     * @return array{0: Pesanan, 1: Pembayaran}
     */
    protected function pesananMenungguValidasi(
        User $pembeli,
        float $total = 150000,
    ): array {
        $pesanan = $this->pesananDiterima($pembeli, [
            'status' => 'Menunggu Validasi',
            'konfirmasi_bayar_pada' => Waktu::sekarang(),
        ], $total);

        $pembayaran = Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'metode_bayar' => 'QRIS',
            'file_bukti' => 'bukti-pembayaran/'.$pesanan->pesanan_id.'/bukti.png',
            'status_validasi' => 'Menunggu',
        ]);

        return [$pesanan, $pembayaran];
    }

    /**
     * Pesanan dengan bukti yang sudah ditolak admin (bisa unggah ulang).
     *
     * @return array{0: Pesanan, 1: Pembayaran}
     */
    protected function pesananBuktiTidakValid(
        User $pembeli,
        float $total = 150000,
    ): array {
        $pesanan = $this->pesananDiterima($pembeli, [
            'status' => 'Bukti Tidak Valid',
            'konfirmasi_bayar_pada' => Waktu::sekarang(),
        ], $total);

        $pembayaran = Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'metode_bayar' => 'QRIS',
            'file_bukti' => 'bukti-pembayaran/'.$pesanan->pesanan_id.'/bukti-lama.png',
            'status_validasi' => 'Tidak Valid',
            'catatan_validasi' => 'Nominal tidak sesuai.',
        ]);

        return [$pesanan, $pembayaran];
    }
}
