<?php

namespace Tests\Feature\Pembayaran;

use App\Models\Pembayaran;
use App\Models\RiwayatStatusPesanan;
use App\Support\Waktu;

class ValidasiPembayaranTest extends PembayaranTestCase
{
    public function test_admin_dapat_memvalidasi_pembayaran_yang_sesuai(): void
    {
        [$pesanan, $pembayaran] = $this->pesananMenungguValidasi($this->pembeli());
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('admin.pembayaran.validasi', $pembayaran), [
                'nominal_pembayaran' => 150000,
                'referensi_transaksi' => 'TRX-001',
                'catatan_validasi' => 'Dana masuk sesuai.',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $pembayaran->refresh();
        $pesanan->refresh();

        $this->assertSame('Valid', $pembayaran->status_validasi);
        $this->assertSame('TRX-001', $pembayaran->referensi_transaksi);
        $this->assertSame($admin->id, $pembayaran->admin_id);
        $this->assertNotNull($pembayaran->divalidasi_pada);
        $this->assertSame('Dibayar', $pesanan->status);
        $this->assertNotNull($pesanan->dibayar_pada);

        $this->assertSame(
            1,
            RiwayatStatusPesanan::query()
                ->where('pesanan_id', $pesanan->pesanan_id)
                ->where('status_baru', 'Dibayar')
                ->where('diubah_oleh', 'Admin')
                ->count(),
        );
    }

    public function test_nominal_tidak_sesuai_ditolak(): void
    {
        [$pesanan, $pembayaran] = $this->pesananMenungguValidasi($this->pembeli());

        $this->actingAs($this->admin())
            ->post(route('admin.pembayaran.validasi', $pembayaran), [
                'nominal_pembayaran' => 100000,
                'referensi_transaksi' => 'TRX-002',
            ])
            ->assertSessionHasErrors('nominal_pembayaran');

        $this->assertSame('Menunggu', $pembayaran->fresh()->status_validasi);
        $this->assertSame('Menunggu Validasi', $pesanan->fresh()->status);
    }

    public function test_referensi_transaksi_ganda_ditolak(): void
    {
        [$pesanan, $pembayaran] = $this->pesananMenungguValidasi($this->pembeli());

        $lain = $this->pesananMenungguValidasi($this->pembeli());
        $lain[1]->update([
            'status_validasi' => 'Valid',
            'referensi_transaksi' => 'TRX-SAMA',
        ]);

        $this->actingAs($this->admin())
            ->post(route('admin.pembayaran.validasi', $pembayaran), [
                'nominal_pembayaran' => 150000,
                'referensi_transaksi' => 'TRX-SAMA',
            ])
            ->assertSessionHasErrors('referensi_transaksi');

        $this->assertSame('Menunggu', $pembayaran->fresh()->status_validasi);
        $this->assertSame('Menunggu Validasi', $pesanan->fresh()->status);
    }

    public function test_bukan_admin_tidak_dapat_memvalidasi(): void
    {
        [, $pembayaran] = $this->pesananMenungguValidasi($this->pembeli());

        $this->actingAs($this->pembeli())
            ->post(route('admin.pembayaran.validasi', $pembayaran), [
                'nominal_pembayaran' => 150000,
                'referensi_transaksi' => 'TRX-003',
            ])
            ->assertForbidden();
    }

    public function test_admin_dapat_menolak_bukti_dengan_alasan(): void
    {
        [$pesanan, $pembayaran] = $this->pesananMenungguValidasi($this->pembeli());

        $this->actingAs($this->admin())
            ->post(route('admin.pembayaran.tolak', $pembayaran), [
                'alasan' => 'Nominal transfer kurang.',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $pembayaran->refresh();

        $this->assertSame('Tidak Valid', $pembayaran->status_validasi);
        $this->assertSame('Nominal transfer kurang.', $pembayaran->catatan_validasi);
        $this->assertSame('Bukti Tidak Valid', $pesanan->fresh()->status);
        $this->assertSame(
            1,
            RiwayatStatusPesanan::query()
                ->where('pesanan_id', $pesanan->pesanan_id)
                ->where('status_baru', 'Bukti Tidak Valid')
                ->count(),
        );
    }

    public function test_penolakan_wajib_menyertakan_alasan(): void
    {
        [, $pembayaran] = $this->pesananMenungguValidasi($this->pembeli());

        $this->actingAs($this->admin())
            ->post(route('admin.pembayaran.tolak', $pembayaran), [])
            ->assertSessionHasErrors('alasan');

        $this->assertSame('Menunggu', $pembayaran->fresh()->status_validasi);
    }

    public function test_bukti_yang_sudah_diputuskan_tidak_dapat_divalidasi_lagi(): void
    {
        [$pesanan, $pembayaran] = $this->pesananMenungguValidasi($this->pembeli());

        $pembayaran->update(['status_validasi' => 'Valid']);

        $this->actingAs($this->admin())
            ->post(route('admin.pembayaran.validasi', $pembayaran), [
                'nominal_pembayaran' => 150000,
                'referensi_transaksi' => 'TRX-004',
            ])
            ->assertSessionHasErrors('pembayaran');

        $this->assertSame('Menunggu Validasi', $pesanan->fresh()->status);
    }

    public function test_validasi_setelah_batas_ditolak_dan_pesanan_dibatalkan(): void
    {
        $pembeli = $this->pembeli();

        $pesanan = $this->pesanan($pembeli, [
            'status' => 'Menunggu Validasi',
            'konfirmasi_bayar_pada' => Waktu::sekarang(),
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
            'total_harga' => 150000,
        ]);

        $pembayaran = Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Menunggu',
        ]);

        $this->actingAs($this->admin())
            ->post(route('admin.pembayaran.validasi', $pembayaran), [
                'nominal_pembayaran' => 150000,
                'referensi_transaksi' => 'TRX-005',
            ])
            ->assertSessionHasErrors('pesanan');

        $this->assertSame('Dibatalkan', $pesanan->fresh()->status);
        $this->assertSame('Sistem', $pesanan->fresh()->dibatalkan_oleh);
        $this->assertSame('Kedaluwarsa', $pembayaran->fresh()->status_validasi);
    }
}
