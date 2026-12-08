<?php

namespace Tests\Feature\Pembayaran;

use App\Models\Pembayaran;
use Inertia\Testing\AssertableInertia;

class PaymentAttemptSerializationTest extends PembayaranTestCase
{
    public function test_admin_menerima_semua_attempt_tanpa_raw_file_bukti_nominal_atau_referensi(): void
    {
        [$pesanan, $pembayaran] = $this->pesananMenungguValidasi($this->pembeli());

        Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Tidak Valid',
            'catatan_validasi' => 'Foto buram.',
        ]);

        $response = $this->actingAs($this->admin())
            ->get(route('admin.daftar-pesanan.show', $pesanan->pesanan_id))
            ->assertOk();

        $response->assertInertia(
            fn (AssertableInertia $page) => $page
                ->component('admin/daftar-pesanan')
                ->has('order.pembayaran', 2)
                ->where('order.pembayaran.0.status_validasi', 'Tidak Valid')
                ->where('order.pembayaran.0.catatan_validasi', 'Foto buram.')
                ->where('order.pembayaran.1.status_validasi', 'Menunggu')
                ->where('order.pembayaran.1.metode_bayar', 'QRIS')
                ->where('order.pembayaran.1.bukti_url', route('admin.pembayaran.bukti', $pembayaran->pembayaran_id))
                ->missing('order.pembayaran.1.file_bukti')
                ->missing('order.pembayaran.1.nominal_pembayaran')
                ->missing('order.pembayaran.1.referensi_transaksi'),
        );
    }
}
