<?php

namespace Tests\Feature\Pembayaran;

use App\Models\Pembayaran;
use App\Models\RiwayatStatusPesanan;
use App\Support\BatasPembayaran;
use App\Support\Waktu;
use Carbon\CarbonImmutable;

class ValidasiPembayaranTest extends PembayaranTestCase
{
    public function test_admin_dapat_menerima_bukti_valid_dan_order_langsung_diproses_dalam_satu_aksi(): void
    {
        [$pesanan, $pembayaran] = $this->pesananMenungguValidasi($this->pembeli());
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('admin.pembayaran.validasi', $pembayaran), [
                'catatan_validasi' => 'Dana diterima sesuai total.',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $pembayaran->refresh();
        $pesanan->refresh();

        $this->assertSame('Valid', $pembayaran->status_validasi);
        $this->assertSame($admin->id, $pembayaran->admin_id);
        $this->assertNotNull($pembayaran->divalidasi_pada);
        $this->assertSame('Dana diterima sesuai total.', $pembayaran->catatan_validasi);
        $this->assertNull($pembayaran->nominal_pembayaran);
        $this->assertNull($pembayaran->referensi_transaksi);

        $this->assertSame('Diproses', $pesanan->status);
        $this->assertNotNull($pesanan->dibayar_pada);
        $this->assertNotSame('Dibayar', $pesanan->status);

        $this->assertSame(
            1,
            RiwayatStatusPesanan::query()
                ->where('pesanan_id', $pesanan->pesanan_id)
                ->where('status_lama', 'Diterima')
                ->where('status_baru', 'Diproses')
                ->where('diubah_oleh', 'Admin')
                ->where('admin_id', $admin->id)
                ->count(),
        );
    }

    public function test_attempt_terbaru_menunggu_dapat_diterima_walaupun_admin_terlambat_jika_proof_tepat_waktu(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesananDiterima($pembeli, [
            'tanggal_pelaksanaan' => Waktu::sekarang()->toDateString(),
        ]);
        $deadline = BatasPembayaran::untukPesanan($pesanan);

        $pembayaran = Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Menunggu',
            'diunggah_pada' => $deadline->subMinute(),
        ]);

        CarbonImmutable::setTestNow($deadline->addDay());

        try {
            $this->actingAs($this->admin())
                ->post(route('admin.pembayaran.validasi', $pembayaran))
                ->assertSessionHasNoErrors();

            $this->assertSame('Diproses', $pesanan->fresh()->status);
            $this->assertSame('Valid', $pembayaran->fresh()->status_validasi);
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_admin_dapat_menolak_bukti_dengan_alasan_dan_order_tetap_diterima_tanpa_order_history(): void
    {
        [$pesanan, $pembayaran] = $this->pesananMenungguValidasi($this->pembeli());
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('admin.pembayaran.tolak', $pembayaran), [
                'alasan' => 'Nominal transfer kurang.',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $pembayaran->refresh();

        $this->assertSame('Tidak Valid', $pembayaran->status_validasi);
        $this->assertSame('Nominal transfer kurang.', $pembayaran->catatan_validasi);
        $this->assertSame($admin->id, $pembayaran->admin_id);
        $this->assertNotNull($pembayaran->divalidasi_pada);
        $this->assertSame('Diterima', $pesanan->fresh()->status);
        $this->assertSame(
            0,
            RiwayatStatusPesanan::query()
                ->where('pesanan_id', $pesanan->pesanan_id)
                ->count(),
        );
    }

    public function test_admin_dapat_menolak_bukti_setelah_deadline_dan_order_dibatalkan_tanpa_retry(): void
    {
        $pesanan = $this->pesananDiterima($this->pembeli(), [
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
        ]);
        $deadline = BatasPembayaran::untukPesanan($pesanan);

        $pembayaran = Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Menunggu',
            'diunggah_pada' => $deadline->subMinute(),
        ]);

        CarbonImmutable::setTestNow($deadline->addMinute());

        try {
            $this->actingAs($this->admin())
                ->post(route('admin.pembayaran.tolak', $pembayaran), [
                    'alasan' => 'Bukti tidak cocok.',
                ])
                ->assertSessionHasNoErrors();

            $this->assertSame('Dibatalkan', $pesanan->fresh()->status);
            $this->assertSame('Sistem', $pesanan->fresh()->dibatalkan_oleh);
            $this->assertSame('Tidak Valid', $pembayaran->fresh()->status_validasi);
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_penolakan_wajib_menyertakan_alasan(): void
    {
        [, $pembayaran] = $this->pesananMenungguValidasi($this->pembeli());

        $this->actingAs($this->admin())
            ->post(route('admin.pembayaran.tolak', $pembayaran), ['alasan' => '   '])
            ->assertSessionHasErrors('alasan');

        $this->assertSame('Menunggu', $pembayaran->fresh()->status_validasi);
    }

    public function test_bukti_yang_sudah_diputuskan_tidak_dapat_divalidasi_ulang(): void
    {
        [$pesanan, $pembayaran] = $this->pesananMenungguValidasi($this->pembeli());
        $pembayaran->update(['status_validasi' => 'Valid']);

        $this->actingAs($this->admin())
            ->post(route('admin.pembayaran.validasi', $pembayaran))
            ->assertSessionHasErrors('pembayaran');

        $this->assertSame('Diterima', $pesanan->fresh()->status);
    }

    public function test_attempt_bukan_terbaru_tidak_dapat_diputuskan(): void
    {
        [$pesanan, $pembayaran] = $this->pesananMenungguValidasi($this->pembeli());

        Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Menunggu',
            'diunggah_pada' => Waktu::sekarang(),
        ]);

        $this->actingAs($this->admin())
            ->post(route('admin.pembayaran.validasi', $pembayaran))
            ->assertSessionHasErrors('pembayaran');

        $this->assertSame('Menunggu', $pembayaran->fresh()->status_validasi);
        $this->assertSame('Diterima', $pesanan->fresh()->status);
    }

    public function test_attempt_tidak_valid_tidak_dapat_diputuskan_ulang(): void
    {
        [, $pembayaran] = $this->pesananBuktiTidakValid($this->pembeli());

        $this->actingAs($this->admin())
            ->post(route('admin.pembayaran.tolak', $pembayaran), [
                'alasan' => 'Tetap tidak valid.',
            ])
            ->assertSessionHasErrors('pembayaran');
    }

    public function test_validasi_attempt_menggunakan_order_dari_database_bukan_payload(): void
    {
        [$pesanan, $pembayaran] = $this->pesananMenungguValidasi($this->pembeli());
        $otherOrder = $this->pesananDiterima($this->pembeli());

        $this->actingAs($this->admin())
            ->post(route('admin.pembayaran.validasi', $pembayaran), [
                'pesanan_id' => $otherOrder->pesanan_id,
                'status' => 'Diproses',
                'dibayar_pada' => Waktu::sekarang(),
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame('Diproses', $pesanan->fresh()->status);
        $this->assertSame('Diterima', $otherOrder->fresh()->status);
    }

    public function test_order_diterima_tanpa_attempt_tidak_dapat_divalidasi(): void
    {
        $pesanan = $this->pesananDiterima($this->pembeli());

        // Order lain tidak pernah mengubah order `Diterima` ini;
        // query latest attempt per pesanan_id di-lock server.
        $other = $this->pesananMenungguValidasi($this->pembeli())[1];

        $this->actingAs($this->admin())
            ->post(route('admin.pembayaran.validasi', $other))
            ->assertSessionHasNoErrors();

        $this->assertSame('Diterima', $pesanan->fresh()->status);
    }

    public function test_bukan_admin_tidak_dapat_memvalidasi_atau_menolak(): void
    {
        [, $pembayaran] = $this->pesananMenungguValidasi($this->pembeli());

        $this->actingAs($this->pembeli())
            ->post(route('admin.pembayaran.validasi', $pembayaran))
            ->assertForbidden();

        $this->actingAs($this->pembeli())
            ->post(route('admin.pembayaran.tolak', $pembayaran), ['alasan' => 'x'])
            ->assertForbidden();
    }

    public function test_validasi_setelah_batas_tanpa_proof_dibatalkan_dan_pesanan_dibatalkan(): void
    {
        $pesanan = $this->pesananDiterima($this->pembeli(), [
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
        ]);

        // Attempt `Menunggu` pada test ini sengaja diunggah setelah deadline;
        // order `Diterima` + no timely proof → expiry.
        $pembayaran = Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Menunggu',
            'diunggah_pada' => BatasPembayaran::untukPesanan($pesanan)->addMinute(),
        ]);

        CarbonImmutable::setTestNow(BatasPembayaran::untukPesanan($pesanan)->addMinutes(2));

        try {
            $this->actingAs($this->admin())
                ->post(route('admin.pembayaran.validasi', $pembayaran))
                ->assertSessionHasErrors();

            $this->assertSame('Dibatalkan', $pesanan->fresh()->status);
            $this->assertSame('Sistem', $pesanan->fresh()->dibatalkan_oleh);
            $this->assertSame('Menunggu', $pembayaran->fresh()->status_validasi);
        } finally {
            CarbonImmutable::setTestNow();
        }
    }
}
