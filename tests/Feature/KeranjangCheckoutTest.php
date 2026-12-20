<?php

namespace Tests\Feature;

use App\Models\AdditionalItem;
use App\Models\CustomKarakter;
use App\Models\ItemPesanan;
use App\Models\ItemPesananAdditionalItem;
use App\Models\KeranjangItem;
use App\Models\Menu;
use App\Models\Pesanan;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class KeranjangCheckoutTest extends TestCase
{
    use RefreshDatabase;

    public function test_create_shows_only_selected_db_cart_items_for_current_user(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $menu = $this->createMenu();

        $selected = $this->createCartItem($user, $menu, 1, true);
        $this->createCartItem($user, $menu, 2, false);
        $this->createCartItem($other, $menu, 3, true);

        $response = $this->actingAs($user)->get('/pemesanan');

        $response->assertOk();
        $response->assertInertia(
            fn ($page) => $page
                ->component('pemesanan')
                ->has('cartItems', 1)
                ->where('cartItems.0.id', (string) $selected->keranjang_item_id)
        );
    }

    public function test_store_uses_selected_db_items_and_does_not_require_or_trust_client_items(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu(['nama_menu' => 'Cake DB', 'harga_dasar' => 10000]);
        $checked = $this->createCartItem($user, $menu, 2, true, 'Catatan DB');
        $this->createCartItem($user, $menu, 5, false);

        $maliciousMenu = $this->createMenu(['nama_menu' => 'Cake Client', 'harga_dasar' => 1]);

        $this->actingAs($user)->post('/pemesanan', [
            ...$this->orderPayload(),
            'items' => [[
                'menu_id' => $maliciousMenu->menu_id,
                'jumlah' => 99,
                'catatan_item' => 'Client palsu',
                'additional_items' => [],
            ]],
            'menu_id' => $maliciousMenu->menu_id,
            'jumlah' => 99,
            'harga' => 1,
            'subtotal' => 1,
        ])->assertRedirect();

        $this->assertSame(1, Pesanan::count());
        $this->assertSame(1, ItemPesanan::count());

        $item = ItemPesanan::sole();
        $this->assertSame($checked->menu_id, $item->menu_id);
        $this->assertSame(2, $item->jumlah);
        $this->assertSame('Catatan DB', $item->catatan_item);
        $this->assertSame(10000.0, (float) $item->harga_satuan);
        $this->assertSame('Cake DB', $item->nama_menu_snapshot);
        $this->assertSame(20000.0, (float) Pesanan::sole()->total_harga);
    }

    public function test_kitchen_note_without_custom_reference_creates_no_custom_karakter(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $item = $this->createCartItem($user, $menu, 1, true, 'Catatan kitchen');

        $this->actingAs($user)->post('/pemesanan', $this->orderPayload())
            ->assertSessionHasNoErrors()
            ->assertSessionHas('nomor_pesanan')
            ->assertRedirect();

        $this->assertSame('Catatan kitchen', ItemPesanan::sole()->catatan_item);
        $this->assertDatabaseCount('custom_karakter', 0);
        $this->assertDatabaseMissing('keranjang_item', [
            'keranjang_item_id' => $item->keranjang_item_id,
        ]);
    }

    public function test_store_uses_optional_recipient_name(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $this->createCartItem($user, $menu, 1, true);

        $this->actingAs($user)->post('/pemesanan', [
            ...$this->orderPayload(),
            'nama_pembeli' => '  Nama Penerima Lain  ',
        ])->assertRedirect();

        $this->assertSame('Nama Penerima Lain', Pesanan::sole()->nama_pembeli);
    }

    public function test_store_recipient_name_falls_back_to_account_name(): void
    {
        $user = User::factory()->create(['name' => 'Nama Akun Pembeli']);
        $menu = $this->createMenu();
        $this->createCartItem($user, $menu, 1, true);

        $this->actingAs($user)->post('/pemesanan', [
            ...$this->orderPayload(),
            'nama_pembeli' => '   ',
        ])->assertRedirect();

        $this->assertSame('Nama Akun Pembeli', Pesanan::sole()->nama_pembeli);
    }

    public function test_wb_chk_007_kontak_fallback_ke_nomor_wa_akun_ternormalisasi(): void
    {
        $user = User::factory()->create(['name' => 'Akun WA', 'no_whatsapp' => '0812-3456-7890']);
        $menu = $this->createMenu();
        $this->createCartItem($user, $menu, 1, true);

        $this->actingAs($user)->post('/pemesanan', [
            ...$this->orderPayload(),
            'kontak_pembeli' => '',
        ])->assertRedirect();

        $this->assertSame('6281234567890', Pesanan::sole()->kontak_pembeli);
    }

    public function test_wb_chk_008_custom_karakter_duplikat_atau_item_id_tak_cocok_tidak_membuat_custom_ganda(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $item = $this->createCartItem($user, $menu, 1, true, 'Catatan');

        $referencePath = 'custom-karakter/'.$user->id.'/ref-dup.png';
        Storage::disk('local')->put($referencePath, 'referensi');
        $item->update(['foto_referensi_path' => $referencePath]);

        $this->actingAs($user)->post('/pemesanan', [
            ...$this->orderPayload(),
            'custom_karakter' => [
                ['item_id' => $item->keranjang_item_id, 'catatan' => 'pertama'],
                ['item_id' => $item->keranjang_item_id, 'catatan' => 'duplikat'],
                ['item_id' => 999999, 'catatan' => 'tak cocok'],
            ],
        ])->assertSessionHasNoErrors()->assertRedirect();

        $this->assertSame(1, CustomKarakter::count());
        $this->assertSame('pertama', CustomKarakter::sole()->catatan);
        $this->assertSame($referencePath, CustomKarakter::sole()->foto_referensi_path);
    }

    public function test_store_includes_selected_additional_items_and_checks_menu_additional_item_and_active_additional(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $additional = $this->createAdditional(['nama_item' => 'Lilin', 'harga_default' => 5000]);
        $menu->additionalItems()->attach($additional->additional_id);

        $item = $this->createCartItem($user, $menu, 2, true);
        $item->additionalItems()->sync([$additional->additional_id]);

        $this->actingAs($user)->post('/pemesanan', $this->orderPayload())->assertRedirect();

        $orderItem = ItemPesanan::sole();
        $orderAdditional = ItemPesananAdditionalItem::sole();

        $this->assertSame($orderItem->item_id, $orderAdditional->item_id);
        $this->assertSame($additional->additional_id, $orderAdditional->additional_id);
        $this->assertSame('Lilin', $orderAdditional->nama_item_snapshot);
        $this->assertSame(2, $orderAdditional->jumlah);
        $this->assertSame(5000.0, (float) $orderAdditional->harga_satuan_snapshot);
        $this->assertSame(30000.0, (float) Pesanan::sole()->total_harga);
    }

    public function test_store_rejects_inactive_additional_and_rolls_back_everything(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $additional = $this->createAdditional();
        $menu->additionalItems()->attach($additional->additional_id);

        $item = $this->createCartItem($user, $menu, 1, true, 'Dengan additional');
        $item->additionalItems()->sync([$additional->additional_id]);
        $this->createCartItem($user, $menu, 1, false);

        $additional->update(['aktif' => false]);

        $this->actingAs($user)->post('/pemesanan', $this->orderPayload())
            ->assertSessionHasErrors();

        $this->assertDatabaseCount('pesanan', 0);
        $this->assertDatabaseCount('item_pesanan', 0);
        $this->assertDatabaseCount('item_pesanan_additional_item', 0);
        $this->assertDatabaseCount('custom_karakter', 0);
        $this->assertDatabaseCount('riwayat_status_pesanan', 0);
        $this->assertDatabaseHas('keranjang_item', ['keranjang_item_id' => $item->keranjang_item_id]);
        $this->assertDatabaseHas('keranjang_item_additional_item', [
            'keranjang_item_id' => $item->keranjang_item_id,
            'additional_id' => $additional->additional_id,
        ]);
    }

    public function test_custom_karakter_without_photo_referensi_is_rejected(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $item = $this->createCartItem($user, $menu, 1, true, 'Catatan kitchen');

        $this->actingAs($user)->post('/pemesanan', [
            ...$this->orderPayload(),
            'custom_karakter' => [[
                'item_id' => $item->keranjang_item_id,
                'foto_referensi_path' => null,
                'catatan' => 'Catatan custom karakter',
            ]],
        ])->assertSessionHasErrors('items');

        $this->assertDatabaseCount('pesanan', 0);
        $this->assertDatabaseCount('item_pesanan', 0);
        $this->assertDatabaseCount('custom_karakter', 0);
        $this->assertDatabaseCount('riwayat_status_pesanan', 0);
    }

    public function test_failed_later_item_rolls_back_order_additional_custom_riwayat_and_cart(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $additional = $this->createAdditional();
        $inactiveAdditional = $this->createAdditional(['kode' => 'PISAU_KUE', 'aktif' => false]);
        $menu->additionalItems()->attach([
            $additional->additional_id,
            $inactiveAdditional->additional_id,
        ]);

        $valid = $this->createCartItem($user, $menu, 1, true, 'Valid kitchen note');
        $valid->additionalItems()->sync([$additional->additional_id]);

        $invalid = $this->createCartItem($user, $menu, 1, true, 'Invalid later');
        $invalid->additionalItems()->sync([$inactiveAdditional->additional_id]);

        $this->actingAs($user)->post('/pemesanan', [
            ...$this->orderPayload(),
            'custom_karakter' => [[
                'item_id' => $valid->keranjang_item_id,
                'foto_referensi_path' => null,
                'catatan' => 'Custom untuk item valid',
            ]],
        ])->assertSessionHasErrors();

        $this->assertDatabaseCount('pesanan', 0);
        $this->assertDatabaseCount('item_pesanan', 0);
        $this->assertDatabaseCount('item_pesanan_additional_item', 0);
        $this->assertDatabaseCount('custom_karakter', 0);
        $this->assertDatabaseCount('riwayat_status_pesanan', 0);

        $this->assertDatabaseHas('keranjang_item', ['keranjang_item_id' => $valid->keranjang_item_id]);
        $this->assertDatabaseHas('keranjang_item', ['keranjang_item_id' => $invalid->keranjang_item_id]);
        $this->assertDatabaseHas('keranjang_item_additional_item', [
            'keranjang_item_id' => $valid->keranjang_item_id,
            'additional_id' => $additional->additional_id,
        ]);
        $this->assertDatabaseHas('keranjang_item_additional_item', [
            'keranjang_item_id' => $invalid->keranjang_item_id,
            'additional_id' => $inactiveAdditional->additional_id,
        ]);
    }

    public function test_store_rejects_additional_not_attached_to_menu(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $additional = $this->createAdditional();

        $item = $this->createCartItem($user, $menu, 1, true);
        DB::table('keranjang_item_additional_item')->insert([
            'keranjang_item_id' => $item->keranjang_item_id,
            'additional_id' => $additional->additional_id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->actingAs($user)->post('/pemesanan', $this->orderPayload())
            ->assertSessionHasErrors();

        $this->assertDatabaseCount('pesanan', 0);
        $this->assertDatabaseCount('keranjang_item', 1);
    }

    public function test_store_rejects_unavailable_menu_and_does_not_remove_cart(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $item = $this->createCartItem($user, $menu, 1, true);

        $menu->update(['tersedia' => false]);

        $this->actingAs($user)->post('/pemesanan', $this->orderPayload())
            ->assertSessionHasErrors();

        $this->assertDatabaseCount('pesanan', 0);
        $this->assertDatabaseHas('keranjang_item', ['keranjang_item_id' => $item->keranjang_item_id]);
    }

    public function test_store_rejects_soft_deleted_menu_and_does_not_remove_cart(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $item = $this->createCartItem($user, $menu, 1, true);

        $menu->delete();

        $this->actingAs($user)->post('/pemesanan', $this->orderPayload())
            ->assertSessionHasErrors();

        $this->assertDatabaseCount('pesanan', 0);
        $this->assertDatabaseHas('keranjang_item', ['keranjang_item_id' => $item->keranjang_item_id]);
    }

    public function test_store_rejects_empty_selected_cart(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $this->createCartItem($user, $menu, 1, false);

        $this->actingAs($user)->post('/pemesanan', $this->orderPayload())
            ->assertSessionHasErrors();

        $this->assertDatabaseCount('pesanan', 0);
        $this->assertDatabaseCount('keranjang_item', 1);
    }

    public function test_checkout_price_uses_latest_menu_price_not_price_when_added_to_cart(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu(['harga_dasar' => 10000]);

        $this->createCartItem($user, $menu, 1, true);

        // Harga saat add-to-cart tidak pernah disimpan; checkout membaca current DB.
        $menu->update(['harga_dasar' => 15000]);

        $this->actingAs($user)->post('/pemesanan', $this->orderPayload())->assertRedirect();

        $this->assertSame(15000.0, (float) ItemPesanan::sole()->harga_satuan);
        $this->assertSame(15000.0, (float) Pesanan::sole()->total_harga);
    }

    public function test_checkout_additional_price_uses_latest_additional_price_not_price_when_added_to_cart(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu(['harga_dasar' => 10000]);
        $additional = $this->createAdditional(['harga_default' => 5000]);
        $menu->additionalItems()->attach($additional->additional_id);

        $item = $this->createCartItem($user, $menu, 1, true);
        $item->additionalItems()->sync([$additional->additional_id]);

        $additional->update(['harga_default' => 7000]);

        $this->actingAs($user)->post('/pemesanan', $this->orderPayload())->assertRedirect();

        $this->assertSame(7000.0, (float) ItemPesananAdditionalItem::sole()->harga_satuan_snapshot);
        $this->assertSame(17000.0, (float) Pesanan::sole()->total_harga);
    }

    public function test_order_snapshot_is_not_changed_by_later_menu_or_additional_price_changes(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu(['harga_dasar' => 10000]);
        $additional = $this->createAdditional(['harga_default' => 5000]);
        $menu->additionalItems()->attach($additional->additional_id);

        $item = $this->createCartItem($user, $menu, 1, true);
        $item->additionalItems()->sync([$additional->additional_id]);

        $this->actingAs($user)->post('/pemesanan', $this->orderPayload())->assertRedirect();

        $menu->update(['harga_dasar' => 99000]);
        $additional->update(['harga_default' => 88000]);

        $this->assertSame(10000.0, (float) ItemPesanan::sole()->harga_satuan);
        $this->assertSame(5000.0, (float) ItemPesananAdditionalItem::sole()->harga_satuan_snapshot);
        $this->assertSame(15000.0, (float) Pesanan::sole()->total_harga);
    }

    public function test_custom_karakter_item_id_matches_created_order_item_and_fields_are_preserved(): void
    {
        Storage::fake('local');

        $user = User::factory()->create();
        $menu = $this->createMenu();

        $item = $this->createCartItem($user, $menu, 1, true, 'Catatan item');
        $other = $this->createCartItem($user, $menu, 1, true);

        $referencePath = 'custom-karakter/'.$user->id.'/referensi.png';
        Storage::disk('local')->put($referencePath, 'referensi');
        $item->update(['foto_referensi_path' => $referencePath]);

        $this->actingAs($user)->post('/pemesanan', [
            ...$this->orderPayload(),
            'custom_karakter' => [[
                'item_id' => $item->keranjang_item_id,
                'foto_referensi_path' => 'custom/referensi-palsu.png',
                'catatan' => 'Catatan custom karakter',
            ]],
        ])->assertRedirect();

        $custom = CustomKarakter::sole();
        $customOrderItem = ItemPesanan::findOrFail($custom->item_id);

        $this->assertSame($menu->menu_id, $customOrderItem->menu_id);
        $this->assertSame('Catatan item', $customOrderItem->catatan_item);
        $this->assertSame($referencePath, $custom->foto_referensi_path);
        $this->assertNotSame('custom/referensi-palsu.png', $custom->foto_referensi_path);
        $this->assertSame('Catatan custom karakter', $custom->catatan);
        $this->assertNull($custom->harga_final);
        $this->assertNull($custom->admin_id);
        $this->assertNull($custom->ditetapkan_pada);

        // `item_id` request memakai `keranjang_item_id`; controller memetakannya
        // ke `item_pesanan.item_id`, bukan `$index + 1`.
        $this->assertSame(2, ItemPesanan::count());
        $this->assertSame(1, CustomKarakter::count());
    }

    public function test_checked_custom_design_reference_creates_custom_karakter_without_kitchen_note(): void
    {
        Storage::fake('local');

        $user = User::factory()->create();
        $menu = $this->createMenu();
        $item = $this->createCartItem($user, $menu, 1, true);
        $referencePath = 'custom-karakter/'.$user->id.'/referensi.pdf';

        Storage::disk('local')->put($referencePath, '%PDF-1.4');
        $item->update(['foto_referensi_path' => $referencePath]);

        $this->actingAs($user)->post('/pemesanan', $this->orderPayload())
            ->assertSessionHasNoErrors()->assertRedirect();

        $custom = CustomKarakter::sole();
        $this->assertSame($referencePath, $custom->foto_referensi_path);
        $this->assertNull($custom->catatan);
        $this->assertNull(ItemPesanan::sole()->catatan_item);
        $this->assertDatabaseMissing('keranjang_item', [
            'keranjang_item_id' => $item->keranjang_item_id,
        ]);
        $this->assertTrue(Storage::disk('local')->exists($referencePath));
        $this->assertSame(1, CustomKarakter::count());
    }

    public function test_catatan_custom_dibatasi_seribu_karakter_dan_menolak_karakter_kontrol(): void
    {
        Storage::fake('local');

        $user = User::factory()->create();
        $menu = $this->createMenu();
        $item = $this->createCartItem($user, $menu, 1, true);

        $referencePath = 'custom-karakter/'.$user->id.'/referensi.png';
        Storage::disk('local')->put($referencePath, 'referensi');
        $item->update(['foto_referensi_path' => $referencePath]);

        foreach ([
            str_repeat('a', 1001),
            "kontrol\0byte",
            "kontrol\x07bell",
        ] as $catatan) {
            $this->actingAs($user)->post('/pemesanan', [
                ...$this->orderPayload(),
                'custom_karakter' => [[
                    'item_id' => $item->keranjang_item_id,
                    'catatan' => $catatan,
                ]],
            ])->assertSessionHasErrors('custom_karakter.0.catatan');

            $this->assertDatabaseCount('pesanan', 0);
        }

        $catatanValid = str_repeat('😀', 500)."\nbaris baru\ttab";

        $this->actingAs($user)->post('/pemesanan', [
            ...$this->orderPayload(),
            'custom_karakter' => [[
                'item_id' => $item->keranjang_item_id,
                'catatan' => $catatanValid,
            ]],
        ])->assertSessionHasNoErrors()->assertRedirect();

        $this->assertSame($catatanValid, CustomKarakter::sole()->catatan);
    }

    public function test_checkout_rejects_unsafe_or_missing_custom_reference_and_rolls_back(): void
    {
        Storage::fake('local');

        $user = User::factory()->create();
        $menu = $this->createMenu();

        foreach ([
            'custom/referensi.png',
            'custom-karakter/../referensi.png',
            'custom-karakter/'.$user->id.'/../referensi.png',
            'custom-karakter/'.$user->id.'/referensi.svg',
            '/custom-karakter/referensi.png',
            'custom-karakter\\referensi.png',
            'custom-karakter/'.$user->id.'/referensi.png',
        ] as $referencePath) {
            $item = $this->createCartItem($user, $menu, 1, true);
            $item->update(['foto_referensi_path' => $referencePath]);

            $this->actingAs($user)->post('/pemesanan', $this->orderPayload())
                ->assertSessionHasErrors('items');

            $this->assertDatabaseCount('pesanan', 0);
            $this->assertDatabaseCount('item_pesanan', 0);
            $this->assertDatabaseCount('custom_karakter', 0);
            $this->assertDatabaseCount('riwayat_status_pesanan', 0);
            $this->assertDatabaseHas('keranjang_item', [
                'keranjang_item_id' => $item->keranjang_item_id,
                'dicentang' => true,
            ]);

            $item->delete();
        }
    }

    public function test_success_removes_only_processed_checked_items_and_pivot_rows_preserves_unchecked_and_other_users(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $menu = $this->createMenu();
        $additional = $this->createAdditional();
        $menu->additionalItems()->attach($additional->additional_id);

        $checked = $this->createCartItem($user, $menu, 1, true);
        $checked->additionalItems()->sync([$additional->additional_id]);
        $checkedTwo = $this->createCartItem($user, $menu, 1, true);
        $unchecked = $this->createCartItem($user, $menu, 1, false);
        $otherItem = $this->createCartItem($other, $menu, 1, true);

        $this->actingAs($user)->post('/pemesanan', $this->orderPayload())->assertRedirect();

        $this->assertDatabaseMissing('keranjang_item', ['keranjang_item_id' => $checked->keranjang_item_id]);
        $this->assertDatabaseMissing('keranjang_item', ['keranjang_item_id' => $checkedTwo->keranjang_item_id]);
        $this->assertDatabaseMissing('keranjang_item_additional_item', ['keranjang_item_id' => $checked->keranjang_item_id]);
        $this->assertDatabaseHas('keranjang_item', ['keranjang_item_id' => $unchecked->keranjang_item_id, 'dicentang' => false]);
        $this->assertDatabaseHas('keranjang_item', ['keranjang_item_id' => $otherItem->keranjang_item_id]);
    }

    public function test_checkout_requires_auth_and_active(): void
    {
        $menu = $this->createMenu();

        $this->post('/pemesanan', $this->orderPayload())->assertRedirect(route('login'));

        $inactive = User::factory()->inactive()->create();
        $this->createCartItem($inactive, $menu, 1, true);
        $this->actingAs($inactive)->post('/pemesanan', $this->orderPayload())->assertRedirect(route('login'));
    }

    public function test_existing_admin_checkout_restriction_is_preserved(): void
    {
        $admin = User::factory()->admin()->create();
        $menu = $this->createMenu();
        $this->createCartItem($admin, $menu, 1, true);

        $this->actingAs($admin)->post('/pemesanan', $this->orderPayload())->assertForbidden();

        $this->assertDatabaseCount('pesanan', 0);
    }

    /**
     * @return array<string, mixed>
     */
    private function orderPayload(): array
    {
        return [
            'nama_pembeli' => 'Pembeli Test',
            'kontak_pembeli' => '6281234567890',
            'metode_pengambilan' => 'pick_up',
            'alamat_pengiriman' => null,
            'tanggal_pelaksanaan' => Carbon::now('Asia/Jakarta')->addDays(2)->format('Y-m-d'),
        ];
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function createMenu(array $attributes = []): Menu
    {
        return Menu::query()->create([
            'nama_menu' => 'Strawberry Cake',
            'deskripsi' => 'Kue stroberi',
            'harga_dasar' => 10000,
            'gambar_menu' => null,
            'kategori' => 'Cake',
            'tersedia' => true,
            ...$attributes,
        ]);
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function createAdditional(array $attributes = []): AdditionalItem
    {
        return AdditionalItem::query()->create([
            'kode' => 'LILIN',
            'nama_item' => 'Lilin',
            'harga_default' => 5000,
            'aktif' => true,
            ...$attributes,
        ]);
    }

    private function createCartItem(
        User $user,
        Menu $menu,
        int $quantity,
        bool $selected,
        ?string $note = null,
    ): KeranjangItem {
        return KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => $quantity,
            'dicentang' => $selected,
            'catatan_item' => $note,
        ]);
    }
}
