<?php

namespace Tests\Feature\Admin;

use App\Models\Pembayaran;
use App\Models\Pesanan;
use App\Models\User;
use App\Support\Waktu;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class DaftarPesananPhase4Test extends TestCase
{
    use RefreshDatabase;

    public function test_harus_segera_dikirim_hanya_diproses_hari_ini_wib(): void
    {
        CarbonImmutable::setTestNow(CarbonImmutable::parse('2026-12-08 12:00:00+07:00'));

        try {
            $pembeli = User::factory()->create();
            $admin = User::factory()->admin()->create();
            $hariIni = CarbonImmutable::now(Waktu::ZONA_WAKTU)->toDateString();
            $kemarin = CarbonImmutable::now(Waktu::ZONA_WAKTU)->subDay()->toDateString();
            $besok = CarbonImmutable::now(Waktu::ZONA_WAKTU)->addDay()->toDateString();

            $matching = $this->buatPesanan($pembeli, 'Diproses', $hariIni);
            $matching->update(['batas_pembayaran_pada' => CarbonImmutable::now(Waktu::ZONA_WAKTU)->subDays(3)]);

            $this->buatPesanan($pembeli, 'Dibuat', $hariIni);
            $this->buatPesanan($pembeli, 'Diterima', $hariIni);
            $this->buatPesanan($pembeli, 'Dikirim', $hariIni);
            $this->buatPesanan($pembeli, 'Diambil', $hariIni);
            $this->buatPesanan($pembeli, 'Selesai', $hariIni);
            $this->buatPesanan($pembeli, 'Ditolak', $hariIni);
            $this->buatPesanan($pembeli, 'Dibatalkan', $hariIni);
            $this->buatPesanan($pembeli, 'Diproses', $kemarin);
            $this->buatPesanan($pembeli, 'Diproses', $besok);

            // Bukti pembayaran tidak ikut menentukan `Harus segera dikirim`.
            Pembayaran::factory()->create([
                'pesanan_id' => $matching->pesanan_id,
                'status_validasi' => 'Valid',
            ]);

            $response = $this->actingAs($admin)
                ->get(route('admin.daftar-pesanan', [
                    'search' => 'query-yang-tidak-ada',
                    'status' => 'Selesai',
                ]))
                ->assertOk();

            $response->assertInertia(
                fn (AssertableInertia $page) => $page
                    ->component('admin/daftar-pesanan')
                    ->where('orders.data', [])
                    ->has('harusSegeraDikirim', 1)
                    ->where('harusSegeraDikirim.0.id', (string) $matching->pesanan_id)
                    ->where('harusSegeraDikirim.0.status', 'Diproses')
                    ->where('harusSegeraDikirim.0.tanggal_pelaksanaan', $hariIni),
            );
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_harus_segera_dikirim_boundary_asia_jakarta_hari_ini(): void
    {
        $pembeli = User::factory()->create();
        $admin = User::factory()->admin()->create();

        try {
            $this->buatPesanan($pembeli, 'Diproses', '2026-12-08');
            $this->buatPesanan($pembeli, 'Diproses', '2026-12-09');

            // 16:59:59 UTC = 23:59:59 WIB tanggal 8 Desember.
            CarbonImmutable::setTestNow(CarbonImmutable::parse('2026-12-08T16:59:59Z'));

            $this->actingAs($admin)
                ->get(route('admin.daftar-pesanan'))
                ->assertInertia(
                    fn (AssertableInertia $page) => $page
                        ->has('harusSegeraDikirim', 1)
                        ->where('harusSegeraDikirim.0.tanggal_pelaksanaan', '2026-12-08'),
                );

            // 17:00:00 UTC = 00:00:00 WIB tanggal 9 Desember.
            CarbonImmutable::setTestNow(CarbonImmutable::parse('2026-12-08T17:00:00Z'));

            $this->actingAs($admin)
                ->get(route('admin.daftar-pesanan'))
                ->assertInertia(
                    fn (AssertableInertia $page) => $page
                        ->has('harusSegeraDikirim', 1)
                        ->where('harusSegeraDikirim.0.tanggal_pelaksanaan', '2026-12-09'),
                );
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_detail_payment_shipping_proof_custom_dan_tracking_diserialisasi_tanpa_data_privat(): void
    {
        $pembeli = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $pesanan = $this->buatPesanan($pembeli, 'Diproses', CarbonImmutable::now(Waktu::ZONA_WAKTU)->toDateString());
        $pesanan->update([
            'total_harga' => 250000,
            'biaya_pengiriman' => 15000,
            'tautan_pengiriman' => 'https://s.shopee.co.id/tracking-123',
            'alasan_pembatalan' => 'Batas waktu pembayaran terlewat.',
        ]);

        $pembayaran = Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'metode_bayar' => 'QRIS',
            'status_validasi' => 'Valid',
            'file_bukti' => 'bukti-pembayaran/1/bukti.pdf',
            'catatan_validasi' => 'Dana diterima.',
            'admin_id' => $admin->id,
            'nominal_pembayaran' => 250000,
            'referensi_transaksi' => 'tidak-boleh-terkirim',
        ]);

        $this->actingAs($admin)
            ->get(route('admin.daftar-pesanan.show', $pesanan->pesanan_id))
            ->assertOk()
            ->assertInertia(
                fn (AssertableInertia $page) => $page
                    ->where('order.id', (string) $pesanan->pesanan_id)
                    ->where('order.order_number', $pesanan->nomor_pesanan)
                    ->where('order.total_harga', 250000)
                    ->where('order.biaya_pengiriman', 15000)
                    ->where('order.tautan_pengiriman', 'https://s.shopee.co.id/tracking-123')
                    ->where('order.alasan_pembatalan', 'Batas waktu pembayaran terlewat.')
                    ->where('order.pembayaran.0.pembayaran_id', (string) $pembayaran->pembayaran_id)
                    ->where('order.pembayaran.0.metode_bayar', 'QRIS')
                    ->where('order.pembayaran.0.status_validasi', 'Valid')
                    ->where('order.pembayaran.0.catatan_validasi', 'Dana diterima.')
                    ->where('order.pembayaran.0.bukti_url', route('admin.pembayaran.bukti', $pembayaran->pembayaran_id))
                    ->where('order.pembayaran.0.bukti_tersedia', false)
                    ->where('order.pembayaran.0.bukti_is_pdf', true)
                    ->missing('order.pembayaran.0.file_bukti')
                    ->missing('order.pembayaran.0.nominal_pembayaran')
                    ->missing('order.pembayaran.0.referensi_transaksi'),
            );
    }

    public function test_pencarian_nomor_whatsapp_dinormalisasi(): void
    {
        $pembeli = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $pesanan = $this->buatPesanan(
            $pembeli,
            'Diterima',
            CarbonImmutable::now(Waktu::ZONA_WAKTU)->addDays(2)->toDateString(),
        );
        $pesanan->update(['kontak_pembeli' => '6281234567890']);

        foreach ([
            '6281234567890',
            '081234567890',
            '+62 812-3456-7890',
        ] as $search) {
            $this->actingAs($admin)
                ->get(route('admin.daftar-pesanan', ['search' => $search]))
                ->assertInertia(
                    fn (AssertableInertia $page) => $page
                        ->has('orders.data', 1)
                        ->where('orders.data.0.id', (string) $pesanan->pesanan_id),
                );
        }

        $this->actingAs($admin)
            ->get(route('admin.daftar-pesanan', ['search' => 'zzz-tidak-ada']))
            ->assertInertia(
                fn (AssertableInertia $page) => $page->where('orders.data', []),
            );
    }

    public function test_pesanan_selesai_dipisah_ke_tabel_baru(): void
    {
        $pembeli = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $tanggal = CarbonImmutable::now(Waktu::ZONA_WAKTU)->toDateString();

        $this->buatPesanan($pembeli, 'Diterima', $tanggal);
        $this->buatPesanan($pembeli, 'Selesai', $tanggal);
        $this->buatPesanan($pembeli, 'Dibatalkan', $tanggal);
        $this->buatPesanan($pembeli, 'Ditolak', $tanggal);

        $this->actingAs($admin)
            ->get(route('admin.daftar-pesanan'))
            ->assertInertia(
                fn (AssertableInertia $page) => $page
                    ->component('admin/daftar-pesanan')
                    ->has('orders.data', 1)
                    ->where('orders.data.0.status', 'Diterima')
                    ->has('completedOrders.data', 3)
                    ->where('statusCounts.Selesai', 1)
                    ->where('statusCounts.Dibatalkan', 1)
                    ->where('statusCounts.Ditolak', 1),
            );

        $this->actingAs($admin)
            ->get(route('admin.daftar-pesanan', ['status' => 'Selesai']))
            ->assertInertia(
                fn (AssertableInertia $page) => $page
                    ->where('orders.data', [])
                    ->has('completedOrders.data', 1)
                    ->where('completedOrders.data.0.status', 'Selesai'),
            );
    }

    public function test_wb_srch_002_apply_order_filters_kombinasi_search_dan_status_valid(): void
    {
        $pembeli = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $tanggal = CarbonImmutable::now(Waktu::ZONA_WAKTU)->addDays(2)->toDateString();

        $cocok = $this->buatPesanan($pembeli, 'Diterima', $tanggal);
        $cocok->update(['nama_pembeli' => 'Siti Aminah', 'kontak_pembeli' => '628111222333']);

        $lainStatus = $this->buatPesanan($pembeli, 'Diproses', $tanggal);
        $lainStatus->update(['nama_pembeli' => 'Siti Aminah', 'kontak_pembeli' => '628111222333']);

        $this->actingAs($admin)
            ->get(route('admin.daftar-pesanan', ['search' => '0811-1222-333', 'status' => 'Diterima']))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('orders.data', 1)
                ->where('orders.data.0.id', (string) $cocok->pesanan_id)
                ->where('orders.data.0.status', 'Diterima'));
    }

    public function test_wb_srch_004_status_kosong_vs_tak_dikenal(): void
    {
        $pembeli = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $tanggal = CarbonImmutable::now(Waktu::ZONA_WAKTU)->toDateString();

        $this->buatPesanan($pembeli, 'Diterima', $tanggal);
        $this->buatPesanan($pembeli, 'Diproses', $tanggal);

        $this->actingAs($admin)
            ->get(route('admin.daftar-pesanan', ['status' => '']))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->has('orders.data', 2));

        $this->actingAs($admin)
            ->get(route('admin.daftar-pesanan', ['status' => 'TidakAda']))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->where('orders.data', []));
    }

    public function test_wb_srch_005_search_hanya_whitespace_menjadi_string_kosong_setelah_trim(): void
    {
        $pembeli = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $tanggal = CarbonImmutable::now(Waktu::ZONA_WAKTU)->toDateString();

        $a = $this->buatPesanan($pembeli, 'Diterima', $tanggal);
        $a->update(['nama_pembeli' => 'TanpaSpasi']);
        $b = $this->buatPesanan($pembeli, 'Diproses', $tanggal);
        $b->update(['nama_pembeli' => 'TanpaSpasi']);

        // filled('search') true untuk "   ", lalu trim() => '' sehingga LIKE '%%' cocok semua (perilaku aktual).
        $this->actingAs($admin)
            ->get(route('admin.daftar-pesanan', ['search' => '   ']))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->has('orders.data', 2));
    }

    private function buatPesanan(User $pembeli, string $status, string $tanggal): Pesanan
    {
        return Pesanan::factory()->for($pembeli, 'pembeli')->create([
            'status' => $status,
            'tanggal_pelaksanaan' => $tanggal,
            'total_harga' => 150000,
            'biaya_pengiriman' => 0,
        ]);
    }
}
