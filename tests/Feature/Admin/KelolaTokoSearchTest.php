<?php

namespace Tests\Feature\Admin;

use App\Models\Menu;
use App\Models\Pesanan;
use App\Models\User;
use App\Support\BatasPembayaran;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class KelolaTokoSearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_wb_admrev_006_dan_wb_srch_003_pencarian_kelola_toko_mencocokkan_nomor_nama_dan_whatsapp_ternormalisasi_hanya_status_dibuat(): void
    {
        $admin = User::factory()->admin()->create();
        $pembeli = User::factory()->create();

        $cocok = $this->buatPesanan($pembeli, 'Dibuat', 'Budi Santoso', '6281234567890', 'PCT-CARI01');
        $statusLain = $this->buatPesanan($pembeli, 'Diterima', 'Budi Santoso', '6281234567890', 'PCT-CARI02');

        foreach (['PCT-CARI01', 'Budi', '0812-3456-7890', '+62 812 3456 7890'] as $search) {
            $this->actingAs($admin)
                ->get(route('admin.kelola-toko', ['search' => $search]))
                ->assertOk()
                ->assertInertia(fn (AssertableInertia $page) => $page
                    ->component('admin/kelola-toko')
                    ->has('orders', 1)
                    ->where('orders.0.id', (string) $cocok->pesanan_id)
                    ->where('orders.0.status', 'Dibuat'));
        }

        $this->assertSame('Diterima', $statusLain->fresh()->status);
    }

    private function buatPesanan(User $pembeli, string $status, string $nama, string $kontak, string $nomor): Pesanan
    {
        $tanggal = CarbonImmutable::now('Asia/Jakarta')->addDays(3)->toDateString();

        $pesanan = Pesanan::create([
            'pembeli_id' => $pembeli->id,
            'nomor_pesanan' => $nomor,
            'nama_pembeli' => $nama,
            'kontak_pembeli' => $kontak,
            'metode_pengambilan' => 'pick_up',
            'alamat_pengiriman' => null,
            'tanggal_pelaksanaan' => $tanggal,
            'batas_pembayaran_pada' => BatasPembayaran::untuk($tanggal),
            'subtotal_produk' => 50000,
            'biaya_pengiriman' => 0,
            'biaya_tambahan' => 0,
            'total_harga' => 50000,
            'status' => $status,
        ]);

        $menu = Menu::create([
            'nama_menu' => 'Kue '.$nomor,
            'deskripsi' => 'desc',
            'harga_dasar' => 50000,
            'gambar_menu' => null,
            'kategori' => 'Cake',
            'tersedia' => true,
        ]);

        $pesanan->itemPesanan()->create([
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'catatan_item' => null,
            'harga_satuan' => 50000,
            'nama_menu_snapshot' => $menu->nama_menu,
        ]);

        return $pesanan;
    }
}
