<?php

namespace Tests\Feature;

use App\Models\ItemPesanan;
use App\Models\Menu;
use App\Models\Pesanan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class LacakPesananTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_ditolak_dari_lacak_pesanan(): void
    {
        $this->get(route('lacak-pesanan'))
            ->assertRedirect(route('login'));
    }

    public function test_hanya_pesanan_milik_auth_user_yang_dikirim(): void
    {
        $pembeli = User::factory()->create();
        $lain = User::factory()->create();

        $milikSendiri = $this->buatPesanan($pembeli, 'PCT-MINE001');
        $this->buatPesanan($lain, 'PCT-LAIN001');

        $this->actingAs($pembeli)
            ->get(route('lacak-pesanan'))
            ->assertOk()
            ->assertInertia(
                fn (AssertableInertia $page) => $page
                    ->component('lacak-pesanan')
                    ->has('orders', 1)
                    ->where('orders.0.orderNumber', $milikSendiri->nomor_pesanan)
                    ->where('orders.0.nomorPesanan', 'PCT-MINE001')
                    ->where('orders.0.customerName', $milikSendiri->nama_pembeli)
                    ->where('orders.0.status', 'Dibuat')
                    ->has('orders.0.items')
                    ->has('highlightNomorPesanan'),
            );
    }

    public function test_item_pesanan_diserialisasi(): void
    {
        $pembeli = User::factory()->create();
        $pesanan = $this->buatPesanan($pembeli, 'PCT-ITEM001');

        $menu = Menu::create([
            'nama_menu' => 'Strawberry Shortcake',
            'deskripsi' => 'Kue stroberi',
            'harga_dasar' => 200000,
            'kategori' => 'Cake',
            'tersedia' => true,
        ]);

        ItemPesanan::create([
            'pesanan_id' => $pesanan->pesanan_id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 2,
            'catatan_item' => 'tanpa kuetapao',
            'harga_satuan' => 200000,
            'nama_menu_snapshot' => 'Strawberry Shortcake',
        ]);

        $this->actingAs($pembeli)
            ->get(route('lacak-pesanan'))
            ->assertInertia(
                fn (AssertableInertia $page) => $page
                    ->component('lacak-pesanan')
                    ->has('orders.0.items', 1)
                    ->where('orders.0.items.0.namaMenu', 'Strawberry Shortcake')
                    ->where('orders.0.items.0.jumlah', 2)
                    ->where('orders.0.items.0.hargaSatuan', 200000)
                    ->where('orders.0.items.0.catatanItem', 'tanpa kuetapao')
                    ->where('orders.0.items.0.subtotal', 400000)
                    ->where('orders.0.items.0.additionalItems', []),
            );
    }

    public function test_payment_attempts_cancel_status_and_payment_methods_diserialisasi(): void
    {
        config([
            'pacotta.payment_methods.qris_image_path' => 'images/qris.png',
            'pacotta.payment_methods.bca_account_name' => 'Pacotta',
            'pacotta.payment_methods.bca_account_number' => '1234567890',
            'pacotta.payment_methods.bca_instructions' => 'Transfer sesuai nominal.',
        ]);

        $pembeli = User::factory()->create();
        $pesanan = $this->buatPesanan($pembeli, 'PCT-PAYMENT');
        $pesanan->update(['status' => 'Diterima', 'total_harga' => 150000]);
        $pesanan->pembayaran()->create([
            'metode_bayar' => 'QRIS',
            'file_bukti' => 'bukti-pembayaran/1/bukti.png',
            'status_validasi' => 'Tidak Valid',
            'diunggah_pada' => now(),
            'divalidasi_pada' => now(),
            'catatan_validasi' => 'Bukti tidak terbaca.',
        ]);

        $response = $this->actingAs($pembeli)->get(route('lacak-pesanan'));

        $response->assertInertia(
            fn (AssertableInertia $page) => $page
                ->where('orders.0.id', (string) $pesanan->pesanan_id)
                ->where('orders.0.status', 'Diterima')
                ->where('orders.0.total', 150000)
                ->where('orders.0.canCancel', false)
                ->has('orders.0.paymentAttempts', 1)
                ->where('orders.0.paymentAttempts.0.statusValidasi', 'Tidak Valid')
                ->where('orders.0.paymentAttempts.0.catatanValidasi', 'Bukti tidak terbaca.')
                ->where('paymentMethods.0.metode_bayar', 'QRIS')
                ->where('paymentMethods.1.metode_bayar', 'BCA_TRANSFER'),
        );
    }

    public function test_highlight_nomor_pesanan_dari_query(): void
    {
        $pembeli = User::factory()->create();
        $this->buatPesanan($pembeli, 'PCT-AAA111');
        $this->buatPesanan($pembeli, 'PCT-BBB222');

        $this->actingAs($pembeli)
            ->get(route('lacak-pesanan').'?nomor_pesanan=PCT-BBB222')
            ->assertInertia(
                fn (AssertableInertia $page) => $page
                    ->component('lacak-pesanan')
                    ->where('highlightNomorPesanan', 'PCT-BBB222'),
            );
    }

    public function test_highlight_nomor_pesanan_dari_flash_session(): void
    {
        $pembeli = User::factory()->create();
        $this->buatPesanan($pembeli, 'PCT-FLASH99');

        $this->actingAs($pembeli)
            ->withSession(['nomor_pesanan' => 'PCT-FLASH99'])
            ->get(route('lacak-pesanan'))
            ->assertInertia(
                fn (AssertableInertia $page) => $page
                    ->component('lacak-pesanan')
                    ->where('highlightNomorPesanan', 'PCT-FLASH99'),
            );
    }

    public function test_tanpa_pesanan_orders_kosong_dan_highlight_null(): void
    {
        $pembeli = User::factory()->create();

        $this->actingAs($pembeli)
            ->get(route('lacak-pesanan'))
            ->assertInertia(
                fn (AssertableInertia $page) => $page
                    ->component('lacak-pesanan')
                    ->has('orders', 0)
                    ->where('highlightNomorPesanan', null),
            );
    }

    private function buatPesanan(User $pembeli, string $nomorPesanan): Pesanan
    {
        return Pesanan::create([
            'pembeli_id' => $pembeli->id,
            'nomor_pesanan' => $nomorPesanan,
            'nama_pembeli' => $pembeli->name,
            'kontak_pembeli' => $pembeli->no_whatsapp ?? '6281234567890',
            'metode_pengambilan' => 'delivery',
            'alamat_pengiriman' => 'Jl. Contoh No. 1',
            'tanggal_pelaksanaan' => now('Asia/Jakarta')->addDays(3)->toDateString(),
            'biaya_pengiriman' => 0,
            'total_harga' => 0,
            'status' => 'Dibuat',
            'batas_pembayaran_pada' => now('Asia/Jakarta')->addDays(2)->toDateTimeString(),
        ]);
    }
}
