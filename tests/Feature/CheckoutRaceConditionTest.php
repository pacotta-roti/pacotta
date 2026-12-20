<?php

namespace Tests\Feature;

use App\Models\KeranjangItem;
use App\Models\Menu;
use App\Models\Pesanan;
use App\Models\RiwayatStatusPesanan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;

use Tests\TestCase;

class CheckoutRaceConditionTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkout_kedua_gagal_aman_jika_item_keranjang_sudah_terpakai(): void
    {
        $user = User::factory()->create();
        $menu = Menu::create([
            'nama_menu' => 'Kue Uji',
            'deskripsi' => 'desc',
            'harga_dasar' => 10000,
            'gambar_menu' => null,
            'kategori' => 'Cake',
            'tersedia' => true,
        ]);

        $item = KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
        ]);

        $payload = [
            'items' => [[
                'id' => (string) $item->keranjang_item_id,
                'menu_id' => $menu->menu_id,
                'jumlah' => 1,
                'catatan_item' => null,
            ]],
            'nama_penerima' => 'Budi',
            'nomor_telepon' => '08123456789',
            'metode_pengambilan' => 'pick_up',
            'alamat_pengiriman' => null,
            'tanggal_pelaksanaan' => now()->addDays(3)->toDateString(),
        ];

        $this->actingAs($user)->post(route('pemesanan.store'), $payload)
            ->assertSessionHasNoErrors()
            ->assertSessionHas('nomor_pesanan');

        $this->assertSame(1, Pesanan::query()->count());
        $this->assertSame(1, RiwayatStatusPesanan::query()->count());
        $this->assertDatabaseMissing('keranjang_item', ['keranjang_item_id' => $item->keranjang_item_id]);

        // Simulasi request ganda setelah row cart sudah hilang/dipakai request pertama.
        $this->actingAs($user)->post(route('pemesanan.store'), $payload)
            ->assertSessionHasErrors('items');

        $this->assertSame(1, Pesanan::query()->count(), 'Checkout ganda tidak boleh membuat pesanan kedua.');
        $this->assertSame(1, RiwayatStatusPesanan::query()->count());
    }

    public function test_checkout_gagal_atomik_jika_insert_riwayat_gagal_setelah_pesanan_dibuat(): void
    {
        $user = User::factory()->create();
        $menu = Menu::create([
            'nama_menu' => 'Kue Uji',
            'deskripsi' => 'desc',
            'harga_dasar' => 10000,
            'gambar_menu' => null,
            'kategori' => 'Cake',
            'tersedia' => true,
        ]);

        $item = KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
        ]);

        $payload = [
            'items' => [[
                'id' => (string) $item->keranjang_item_id,
                'menu_id' => $menu->menu_id,
                'jumlah' => 1,
                'catatan_item' => null,
            ]],
            'nama_penerima' => 'Budi',
            'nomor_telepon' => '08123456789',
            'metode_pengambilan' => 'pick_up',
            'alamat_pengiriman' => null,
            'tanggal_pelaksanaan' => now()->addDays(3)->toDateString(),
        ];

        \App\Models\RiwayatStatusPesanan::creating(function (): void {
            throw new \RuntimeException('DB gagal saat catat riwayat status.');
        });

        try {
            $this->actingAs($user)->post(route('pemesanan.store'), $payload);
            $this->fail('Checkout seharusnya gagal saat insert riwayat status gagal.');
        } catch (\RuntimeException) {
            // Expected.
        } finally {
            \App\Models\RiwayatStatusPesanan::clearBootedModels();
        }

        $this->assertSame(0, Pesanan::query()->count(), 'Transaksi checkout harus rollback saat step akhir gagal.');
        $this->assertDatabaseHas('keranjang_item', ['keranjang_item_id' => $item->keranjang_item_id]);
    }
}
