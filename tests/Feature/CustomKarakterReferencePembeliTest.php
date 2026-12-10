<?php

namespace Tests\Feature;

use App\Models\CustomKarakter;
use App\Models\ItemPesanan;
use App\Models\KeranjangItem;
use App\Models\Menu;
use App\Models\Pesanan;
use App\Models\User;
use App\Services\CartService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class CustomKarakterReferencePembeliTest extends TestCase
{
    use RefreshDatabase;

    public function test_pembeli_dapat_melihat_foto_referensi_keranjang_miliknya(): void
    {
        Storage::fake('local');

        $user = User::factory()->create();
        $menu = $this->createMenu();
        $path = 'custom-karakter/'.$user->id.'/referensi.png';

        Storage::disk('local')->putFileAs(
            'custom-karakter/'.$user->id,
            UploadedFile::fake()->image('referensi.png'),
            'referensi.png',
        );

        $item = KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
            'foto_referensi_path' => $path,
        ]);

        $response = $this->actingAs($user)->get(route('keranjang.items.referensi', [
            'keranjang_item' => $item->keranjang_item_id,
        ]));

        $response->assertOk();
        $this->assertNotSame('', $response->streamedContent());
        $this->assertSame('image/png', $response->headers->get('Content-Type'));
        $this->assertSame('nosniff', $response->headers->get('X-Content-Type-Options'));

        $cacheControl = (string) $response->headers->get('Cache-Control');
        $this->assertStringContainsString('private', $cacheControl);
        $this->assertStringContainsString('no-store', $cacheControl);
    }

    public function test_referensi_keranjang_hanya_bisa_diakses_pemilik_dan_pembeli_aktif(): void
    {
        Storage::fake('local');

        $owner = User::factory()->create();
        $other = User::factory()->create();
        $menu = $this->createMenu();
        $path = 'custom-karakter/'.$owner->id.'/referensi.png';

        Storage::disk('local')->put($path, 'private');

        $item = KeranjangItem::create([
            'user_id' => $owner->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
            'foto_referensi_path' => $path,
        ]);

        $url = route('keranjang.items.referensi', [
            'keranjang_item' => $item->keranjang_item_id,
        ]);

        $this->get($url)->assertRedirect(route('login'));
        $this->actingAs($other)->get($url)->assertNotFound();
        $this->actingAs(User::factory()->inactive()->create())
            ->get($url)
            ->assertRedirect(route('login'));
    }

    public function test_serialisasi_keranjang_menyertakan_url_foto_referensi(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();

        $withReference = KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
            'foto_referensi_path' => 'custom-karakter/'.$user->id.'/referensi.png',
        ]);
        $withoutReference = KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 2,
            'dicentang' => true,
        ]);

        $items = app(CartService::class)->forCurrentUser($user);

        $this->assertSame(
            route('keranjang.items.referensi', [
                'keranjang_item' => $withReference->keranjang_item_id,
            ]),
            $items[0]['referenceFileUrl'],
        );
        $this->assertTrue($items[0]['customDesign']);
        $this->assertNull($items[1]['referenceFileUrl']);
        $this->assertFalse($items[1]['customDesign']);
        $this->assertNotNull($withoutReference->keranjang_item_id);
    }

    public function test_pembeli_dapat_melihat_foto_referensi_pesanan_miliknya(): void
    {
        Storage::fake('local');

        $pembeli = User::factory()->create();
        $pesanan = $this->createOrder($pembeli, 'PCT-FOTOC01');
        $menu = $this->createMenu();
        $item = $this->createOrderItem($pesanan, $menu);

        $path = 'custom-karakter/'.$pembeli->id.'/referensi.png';
        Storage::disk('local')->putFileAs(
            'custom-karakter/'.$pembeli->id,
            UploadedFile::fake()->image('referensi.png'),
            'referensi.png',
        );

        $custom = CustomKarakter::create([
            'item_id' => $item->item_id,
            'foto_referensi_path' => $path,
            'catatan' => 'Karakter kucing',
            'harga_final' => null,
            'admin_id' => null,
            'ditetapkan_pada' => null,
        ]);

        $response = $this->actingAs($pembeli)->get(route('custom-karakter.foto', [
            'custom_karakter' => $custom->custom_id,
        ]));

        $response->assertOk();
        $this->assertNotSame('', $response->streamedContent());
        $this->assertSame('image/png', $response->headers->get('Content-Type'));

        $this->actingAs($pembeli)
            ->get(route('lacak-pesanan'))
            ->assertInertia(
                fn (AssertableInertia $page) => $page
                    ->component('lacak-pesanan')
                    ->where(
                        'orders.0.items.0.customKarakter.fotoReferensiUrl',
                        route('custom-karakter.foto', $custom->custom_id),
                    ),
            );
    }

    public function test_foto_referensi_pesanan_tidak_bisa_diakses_pembeli_lain(): void
    {
        Storage::fake('local');

        $pembeli = User::factory()->create();
        $lain = User::factory()->create();
        $pesanan = $this->createOrder($pembeli, 'PCT-FOTOC02');
        $menu = $this->createMenu();
        $item = $this->createOrderItem($pesanan, $menu);

        $path = 'custom-karakter/'.$pembeli->id.'/referensi.png';
        Storage::disk('local')->put($path, 'private');

        $custom = CustomKarakter::create([
            'item_id' => $item->item_id,
            'foto_referensi_path' => $path,
            'catatan' => null,
            'harga_final' => null,
            'admin_id' => null,
            'ditetapkan_pada' => null,
        ]);

        $url = route('custom-karakter.foto', [
            'custom_karakter' => $custom->custom_id,
        ]);

        $this->get($url)->assertRedirect(route('login'));
        $this->actingAs($lain)->get($url)->assertForbidden();
    }

    public function test_path_referensi_kosong_tidak_aman_atau_tidak_ada_menghasilkan_404(): void
    {
        Storage::fake('local');

        $pembeli = User::factory()->create();
        $pesanan = $this->createOrder($pembeli, 'PCT-FOTOC03');
        $menu = $this->createMenu();
        $item = $this->createOrderItem($pesanan, $menu);

        $invalidPaths = [
            null,
            '',
            'menu/referensi.png',
            'custom-karakter/../referensi.png',
            'custom-karakter/1/referensi.svg',
            '/custom-karakter/1/referensi.png',
            'custom-karakter\\1\\referensi.png',
            'custom-karakter/1/referensi.png',
        ];

        foreach ($invalidPaths as $path) {
            $custom = CustomKarakter::create([
                'item_id' => $item->item_id,
                'foto_referensi_path' => $path,
                'catatan' => null,
                'harga_final' => null,
                'admin_id' => null,
                'ditetapkan_pada' => null,
            ]);

            $this->actingAs($pembeli)
                ->get(route('custom-karakter.foto', [
                    'custom_karakter' => $custom->custom_id,
                ]))
                ->assertNotFound();

            $custom->delete();
        }
    }

    private function createMenu(): Menu
    {
        return Menu::query()->create([
            'nama_menu' => 'Strawberry Cake',
            'deskripsi' => 'Kue stroberi',
            'harga_dasar' => 10000,
            'gambar_menu' => null,
            'kategori' => 'Cake',
            'tersedia' => true,
        ]);
    }

    private function createOrder(User $pembeli, string $nomorPesanan): Pesanan
    {
        return Pesanan::create([
            'pembeli_id' => $pembeli->id,
            'nomor_pesanan' => $nomorPesanan,
            'nama_pembeli' => $pembeli->name,
            'kontak_pembeli' => '6281234567890',
            'metode_pengambilan' => 'delivery',
            'alamat_pengiriman' => 'Jl. Contoh No. 1',
            'tanggal_pelaksanaan' => now('Asia/Jakarta')->addDays(3)->toDateString(),
            'biaya_pengiriman' => 0,
            'total_harga' => 10000,
            'status' => 'Dibuat',
            'batas_pembayaran_pada' => now('Asia/Jakarta')->addDays(2)->toDateTimeString(),
        ]);
    }

    private function createOrderItem(Pesanan $pesanan, Menu $menu): ItemPesanan
    {
        return ItemPesanan::create([
            'pesanan_id' => $pesanan->pesanan_id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'catatan_item' => null,
            'harga_satuan' => 10000,
            'nama_menu_snapshot' => $menu->nama_menu,
        ]);
    }
}
