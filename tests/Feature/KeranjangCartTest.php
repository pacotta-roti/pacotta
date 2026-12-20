<?php

namespace Tests\Feature;

use App\Models\AdditionalItem;
use App\Models\KeranjangItem;
use App\Models\Menu;
use App\Models\User;
use App\Services\CartService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class KeranjangCartTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_view_or_mutate_cart(): void
    {
        $menu = $this->createMenu();

        $this->get('/keranjang')->assertRedirect(route('login'));

        $this->post('/keranjang/items', [
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
        ])->assertRedirect(route('login'));

        $this->patch('/keranjang/selected-all', ['dicentang' => true])
            ->assertRedirect(route('login'));
        $this->patch('/keranjang/items/1', ['jumlah' => 2])
            ->assertRedirect(route('login'));
        $this->delete('/keranjang/items/1')->assertRedirect(route('login'));
        $this->delete('/keranjang/items')->assertRedirect(route('login'));

        $this->assertDatabaseCount('keranjang_item', 0);
    }

    public function test_inactive_user_cannot_view_or_mutate_cart(): void
    {
        $user = User::factory()->inactive()->create();
        $menu = $this->createMenu();

        $item = KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
        ]);

        $this->actingAs($user);

        $this->get('/keranjang')->assertRedirect(route('login'));
        $this->post('/keranjang/items', [
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
        ])->assertRedirect(route('login'));
        $this->patch(route('keranjang.items.update', ['keranjang_item' => $item->keranjang_item_id]), [
            'jumlah' => 2,
        ])->assertRedirect(route('login'));
        $this->patch('/keranjang/selected-all', ['dicentang' => false])
            ->assertRedirect(route('login'));
        $this->delete(route('keranjang.items.destroy', ['keranjang_item' => $item->keranjang_item_id]))
            ->assertRedirect(route('login'));
        $this->delete('/keranjang/items')->assertRedirect(route('login'));

        $this->assertDatabaseHas('keranjang_item', [
            'keranjang_item_id' => $item->keranjang_item_id,
            'jumlah' => 1,
            'dicentang' => true,
        ]);
        $this->assertDatabaseCount('keranjang_item', 1);
    }

    public function test_active_user_can_view_only_own_cart_items(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $menu = $this->createMenu();

        KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
        ]);
        KeranjangItem::create([
            'user_id' => $other->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 5,
            'dicentang' => true,
        ]);

        $this->actingAs($user);

        $this->get('/keranjang')->assertOk();
        $this->get('/keranjang');

        $items = app(CartService::class)->forCurrentUser($user);
        $this->assertCount(1, $items);
        $this->assertSame(1, $items[0]['quantity']);
        $this->assertSame((string) $menu->menu_id, $items[0]['productId']);
    }

    public function test_store_creates_cart_item_for_authenticated_user_with_valid_additional(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu(['harga_dasar' => 12000]);
        $additional = $this->createAdditional(['harga_default' => 5000]);
        $menu->additionalItems()->attach($additional->additional_id);

        $response = $this->actingAs($user)->post('/keranjang/items', [
            'menu_id' => $menu->menu_id,
            'jumlah' => 3,
            'additional_ids' => [$additional->additional_id],
            'catatan_item' => 'Happy birthday, Naya',
            'dicentang' => true,
        ]);

        $response->assertRedirect();

        $item = KeranjangItem::sole();
        $this->assertSame($user->id, $item->user_id);
        $this->assertSame($menu->menu_id, $item->menu_id);
        $this->assertSame(3, $item->jumlah);
        $this->assertTrue($item->dicentang);
        $this->assertSame('Happy birthday, Naya', $item->catatan_item);

        $this->assertDatabaseHas('keranjang_item_additional_item', [
            'keranjang_item_id' => $item->keranjang_item_id,
            'additional_id' => $additional->additional_id,
        ]);
    }

    public function test_store_applies_defaults_and_ignores_client_supplied_user_price_and_product_fields(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();

        $this->actingAs($user)->post('/keranjang/items', [
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'user_id' => 99999,
            'harga' => 1,
            'harga_satuan' => 1,
            'product' => ['name' => 'Palsu'],
            'productId' => 99999,
            'nama_menu_snapshot' => 'Palsu',
        ])->assertRedirect();

        $item = KeranjangItem::sole();
        $this->assertSame($user->id, $item->user_id);
        $this->assertTrue($item->dicentang);
        $this->assertSame($menu->menu_id, $item->menu_id);

        $this->assertSame(
            (float) $menu->harga_dasar,
            (float) app(CartService::class)->forCurrentUser($user)[0]['product']['price']
        );
    }

    public function test_store_rejects_invalid_quantity_menu_and_additional_data(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $additional = $this->createAdditional();
        $otherMenu = $this->createMenu(['nama_menu' => 'Menu lain']);
        $otherMenu->additionalItems()->attach($additional->additional_id);

        $menu->additionalItems()->attach($additional->additional_id);

        $cases = [
            ['menu_id' => $menu->menu_id, 'jumlah' => 0],
            ['menu_id' => $menu->menu_id, 'jumlah' => -1],
            ['menu_id' => $menu->menu_id, 'jumlah' => 1.5],
            ['menu_id' => 99999, 'jumlah' => 1],
            ['menu_id' => $menu->menu_id, 'jumlah' => 1, 'additional_ids' => [99999]],
            ['menu_id' => $menu->menu_id, 'jumlah' => 1, 'additional_ids' => [$additional->additional_id, $additional->additional_id]],
            ['menu_id' => $menu->menu_id, 'jumlah' => 1, 'additional_ids' => ['abc']],
        ];

        foreach ($cases as $case) {
            $this->actingAs($user)->post('/keranjang/items', $case)
                ->assertSessionHasErrors();
        }

        $this->assertDatabaseCount('keranjang_item', 0);
    }

    public function test_store_rejects_unavailable_deleted_menu_inactive_or_unattached_additional(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $additional = $this->createAdditional();

        $unavailable = $this->createMenu(['nama_menu' => 'Habis', 'tersedia' => false]);
        $deleted = $this->createMenu(['nama_menu' => 'Dihapus']);
        $deleted->delete();

        $inactiveAdditional = $this->createAdditional(['kode' => 'PISAU_KUE', 'aktif' => false]);
        $menu->additionalItems()->attach($inactiveAdditional->additional_id);

        foreach ([
            ['menu_id' => $unavailable->menu_id, 'jumlah' => 1],
            ['menu_id' => $deleted->menu_id, 'jumlah' => 1],
            [
                'menu_id' => $menu->menu_id,
                'jumlah' => 1,
                'additional_ids' => [$additional->additional_id],
            ],
            [
                'menu_id' => $menu->menu_id,
                'jumlah' => 1,
                'additional_ids' => [$inactiveAdditional->additional_id],
            ],
        ] as $case) {
            $this->actingAs($user)->post('/keranjang/items', $case)
                ->assertSessionHasErrors();
        }

        $this->assertDatabaseCount('keranjang_item', 0);
    }

    public function test_store_rejects_additional_item_attached_to_other_menu(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $otherMenu = $this->createMenu(['nama_menu' => 'Menu lain']);
        $additional = $this->createAdditional();
        $otherMenu->additionalItems()->attach($additional->additional_id);

        $this->actingAs($user)->post('/keranjang/items', [
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'additional_ids' => [$additional->additional_id],
        ])->assertSessionHasErrors('additional_ids');

        $this->assertDatabaseCount('keranjang_item', 0);
    }

    public function test_catatan_item_dibatasi_seribu_karakter_dan_menolak_karakter_kontrol(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();

        $unicodeNote = "Baris satu\nBaris dua\tTab 😀";

        $this->actingAs($user)->post('/keranjang/items', [
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'catatan_item' => str_repeat('a', 1000),
        ])->assertSessionHasNoErrors();

        $this->actingAs($user)->post('/keranjang/items', [
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'catatan_item' => $unicodeNote,
        ])->assertSessionHasNoErrors();

        $this->actingAs($user)->post('/keranjang/items', [
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'catatan_item' => str_repeat('a', 1001),
        ])->assertSessionHasErrors('catatan_item');

        $this->actingAs($user)->post('/keranjang/items', [
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'catatan_item' => "null\0byte",
        ])->assertSessionHasErrors('catatan_item');

        $this->assertSame(2, KeranjangItem::count());
        $this->assertSame(1, KeranjangItem::where('catatan_item', $unicodeNote)->count());

        $item = KeranjangItem::where('catatan_item', $unicodeNote)->sole();
        $url = route('keranjang.items.update', [
            'keranjang_item' => $item->keranjang_item_id,
        ]);

        $this->actingAs($user)->patch($url, [
            'catatan_item' => str_repeat('b', 1001),
        ])->assertSessionHasErrors('catatan_item');

        $this->actingAs($user)->patch($url, [
            'catatan_item' => "kontrol\x07",
        ])->assertSessionHasErrors('catatan_item');

        $this->assertSame($unicodeNote, $item->fresh()->catatan_item);
    }

    public function test_update_quantity_additional_selected_and_notes(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $additionalOne = $this->createAdditional();
        $additionalTwo = $this->createAdditional(['kode' => 'PISAU_KUE', 'nama_item' => 'Pisau kue']);
        $menu->additionalItems()->attach([$additionalOne->additional_id, $additionalTwo->additional_id]);

        $item = KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
        ]);
        $item->additionalItems()->sync([$additionalOne->additional_id]);

        $url = route('keranjang.items.update', ['keranjang_item' => $item->keranjang_item_id]);

        $this->actingAs($user)->patch($url, [
            'jumlah' => 4,
            'additional_ids' => [$additionalTwo->additional_id],
            'dicentang' => false,
            'catatan_item' => 'Kurang manis',
        ])->assertRedirect();

        $item->refresh();
        $this->assertSame(4, $item->jumlah);
        $this->assertFalse($item->dicentang);
        $this->assertSame('Kurang manis', $item->catatan_item);

        $this->assertDatabaseMissing('keranjang_item_additional_item', [
            'keranjang_item_id' => $item->keranjang_item_id,
            'additional_id' => $additionalOne->additional_id,
        ]);
        $this->assertDatabaseHas('keranjang_item_additional_item', [
            'keranjang_item_id' => $item->keranjang_item_id,
            'additional_id' => $additionalTwo->additional_id,
        ]);
    }

    public function test_update_rejects_invalid_additional_and_negative_quantity_without_partial_changes(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $item = KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 2,
            'dicentang' => true,
            'catatan_item' => 'Asli',
        ]);

        $url = route('keranjang.items.update', ['keranjang_item' => $item->keranjang_item_id]);

        $this->actingAs($user)->patch($url, ['jumlah' => -1])->assertSessionHasErrors('jumlah');
        $this->actingAs($user)->patch($url, [
            'jumlah' => 5,
            'additional_ids' => [99999],
            'catatan_item' => 'Berubah',
        ])->assertSessionHasErrors('additional_ids');

        $item->refresh();
        $this->assertSame(2, $item->jumlah);
        $this->assertSame('Asli', $item->catatan_item);
    }

    public function test_update_additional_rejects_duplicate_and_leaves_existing_pivot_selected_notes_and_price_unaffected(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu(['harga_dasar' => 10000]);
        $additionalOne = $this->createAdditional();
        $additionalTwo = $this->createAdditional(['kode' => 'PISAU_KUE', 'nama_item' => 'Pisau kue']);
        $menu->additionalItems()->attach([$additionalOne->additional_id, $additionalTwo->additional_id]);

        $item = KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 2,
            'dicentang' => true,
            'catatan_item' => 'Catatan tetap',
        ]);
        $item->additionalItems()->sync([$additionalOne->additional_id]);

        $url = route('keranjang.items.update', ['keranjang_item' => $item->keranjang_item_id]);

        $this->actingAs($user)->patch($url, [
            'additional_ids' => [
                $additionalOne->additional_id,
                $additionalOne->additional_id,
            ],
        ])->assertSessionHasErrors('additional_ids.0');

        $this->assertDatabaseHas('keranjang_item_additional_item', [
            'keranjang_item_id' => $item->keranjang_item_id,
            'additional_id' => $additionalOne->additional_id,
        ]);
        $this->assertSame(
            1,
            DB::table('keranjang_item_additional_item')
                ->where('keranjang_item_id', $item->keranjang_item_id)
                ->count(),
        );
        $this->assertSame(10000.0, (float) $menu->refresh()->harga_dasar);
        $item->refresh();
        $this->assertTrue($item->dicentang);
        $this->assertSame('Catatan tetap', $item->catatan_item);
    }

    public function test_quantity_zero_removes_item_and_pivot_rows(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $additional = $this->createAdditional();
        $menu->additionalItems()->attach($additional->additional_id);

        $item = KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
        ]);
        $item->additionalItems()->sync([$additional->additional_id]);
        $itemId = $item->keranjang_item_id;

        $this->actingAs($user)->patch(
            route('keranjang.items.update', ['keranjang_item' => $itemId]),
            ['jumlah' => 0]
        )->assertRedirect();

        $this->assertDatabaseMissing('keranjang_item', ['keranjang_item_id' => $itemId]);
        $this->assertDatabaseMissing('keranjang_item_additional_item', ['keranjang_item_id' => $itemId]);
    }

    public function test_set_all_selected_only_changes_current_users_selected_flags(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $menu = $this->createMenu();

        $ownOne = $this->createCartItem($user, $menu, 1, true);
        $ownTwo = $this->createCartItem($user, $menu, 1, false);
        $otherItem = $this->createCartItem($other, $menu, 1, true);

        $this->actingAs($user)->patch('/keranjang/selected-all', ['dicentang' => false])
            ->assertRedirect();

        $this->assertFalse($ownOne->refresh()->dicentang);
        $this->assertFalse($ownTwo->refresh()->dicentang);
        $this->assertTrue($otherItem->refresh()->dicentang);

        $this->actingAs($user)->patch('/keranjang/selected-all', ['dicentang' => true]);
        $this->assertTrue($ownOne->refresh()->dicentang);
        $this->assertTrue($ownTwo->refresh()->dicentang);
        $this->assertTrue($otherItem->refresh()->dicentang);
    }

    public function test_remove_is_scoped_to_current_user(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $menu = $this->createMenu();

        $own = $this->createCartItem($user, $menu, 1, true);
        $foreign = $this->createCartItem($other, $menu, 1, true);

        $this->actingAs($user);

        $this->patch(route('keranjang.items.update', ['keranjang_item' => $foreign->keranjang_item_id]), [
            'jumlah' => 3,
        ])->assertNotFound();
        $this->delete(route('keranjang.items.destroy', ['keranjang_item' => $foreign->keranjang_item_id]))
            ->assertNotFound();

        $this->delete(route('keranjang.items.destroy', ['keranjang_item' => $own->keranjang_item_id]))
            ->assertRedirect();

        $this->assertDatabaseMissing('keranjang_item', ['keranjang_item_id' => $own->keranjang_item_id]);
        $this->assertDatabaseHas('keranjang_item', ['keranjang_item_id' => $foreign->keranjang_item_id]);
    }

    public function test_destroy_all_only_removes_current_users_items(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $menu = $this->createMenu();

        $this->createCartItem($user, $menu, 1, true);
        $this->createCartItem($user, $menu, 1, false);
        $otherItem = $this->createCartItem($other, $menu, 1, true);

        $this->actingAs($user)->delete('/keranjang/items')->assertRedirect();

        $this->assertSame(0, KeranjangItem::where('user_id', $user->id)->count());
        $this->assertDatabaseHas('keranjang_item', ['keranjang_item_id' => $otherItem->keranjang_item_id]);
    }

    public function test_identical_store_posts_are_idempotent_but_different_additional_creates_separate_rows(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $additional = $this->createAdditional();
        $menu->additionalItems()->attach($additional->additional_id);

        $this->actingAs($user);

        $this->post('/keranjang/items', ['menu_id' => $menu->menu_id, 'jumlah' => 1]);
        $this->post('/keranjang/items', [
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'additional_ids' => [$additional->additional_id],
        ]);
        // Request identik dengan yang pertama: satu niat submit, bukan baris baru.
        $this->post('/keranjang/items', ['menu_id' => $menu->menu_id, 'jumlah' => 1]);

        $this->assertSame(2, KeranjangItem::where('user_id', $user->id)->count());
        $this->assertSame(1, DB::table('keranjang_item_additional_item')->count());
        $this->assertSame(
            1,
            KeranjangItem::where('user_id', $user->id)
                ->where('menu_id', $menu->menu_id)
                ->whereDoesntHave('additionalItems')
                ->sum('jumlah'),
        );
    }

    public function test_explicit_idempotency_key_reuses_the_same_cart_row_without_incrementing_quantity(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();

        $payload = [
            'menu_id' => $menu->menu_id,
            'jumlah' => 2,
            'catatan_item' => 'Krim tidak terlalu manis',
            'idempotency_key' => 'intent-keranjang-1',
        ];

        $this->actingAs($user)->post('/keranjang/items', $payload)->assertRedirect();
        $this->actingAs($user)->post('/keranjang/items', $payload)->assertRedirect();

        $item = KeranjangItem::sole();
        $this->assertSame(2, $item->jumlah);

        // Key sama dengan payload berbeda tetap dianggap request yang sama.
        $this->actingAs($user)->post('/keranjang/items', [
            ...$payload,
            'jumlah' => 5,
        ])->assertRedirect();

        $this->assertSame(1, KeranjangItem::count());
        $this->assertSame(2, KeranjangItem::sole()->jumlah);

        // Key baru untuk niat baru boleh membuat baris baru.
        $this->actingAs($user)->post('/keranjang/items', [
            ...$payload,
            'idempotency_key' => 'intent-keranjang-2',
        ])->assertRedirect();

        $this->assertSame(2, KeranjangItem::count());
    }

    public function test_duplicate_custom_design_submit_keeps_one_row_and_one_reference_file(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $menu = $this->createMenu();

        $payload = [
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'custom_design' => true,
            'reference_file' => UploadedFile::fake()->image('referensi.png'),
            'idempotency_key' => 'intent-custom-1',
        ];

        $this->actingAs($user)->post('/keranjang/items', $payload)->assertRedirect();
        $this->actingAs($user)->post('/keranjang/items', [
            ...$payload,
            'reference_file' => UploadedFile::fake()->image('referensi-lain.png'),
        ])->assertRedirect();

        $this->assertSame(1, KeranjangItem::count());
        $this->assertCount(1, Storage::disk('local')->allFiles());
    }

    public function test_custom_design_unchecked_does_not_require_reference_file(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $menu = $this->createMenu();

        $this->actingAs($user)->post('/keranjang/items', [
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'custom_design' => false,
            'catatan_item' => 'Catatan tetap',
        ])->assertSessionHasNoErrors()->assertRedirect();

        $item = KeranjangItem::sole();
        $this->assertNull($item->foto_referensi_path);
        $this->assertSame('Catatan tetap', $item->catatan_item);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_custom_design_checked_requires_reference_file(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $menu = $this->createMenu();

        foreach ([null, ''] as $referenceFile) {
            $payload = [
                'menu_id' => $menu->menu_id,
                'jumlah' => 1,
                'custom_design' => true,
                'reference_file' => $referenceFile,
            ];

            $this->actingAs($user)->post('/keranjang/items', $payload)
                ->assertSessionHasErrors('reference_file');
        }

        $this->actingAs($user)->post('/keranjang/items', [
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'custom_design' => true,
        ])->assertSessionHasErrors('reference_file');

        $this->assertDatabaseCount('keranjang_item', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_custom_design_checked_stores_private_reference_and_ignores_client_path(): void
    {
        Storage::fake('local');
        Storage::fake('public');
        $user = User::factory()->create();
        $menu = $this->createMenu();

        $this->actingAs($user)->post('/keranjang/items', [
            'menu_id' => $menu->menu_id,
            'jumlah' => 2,
            'custom_design' => true,
            'reference_file' => UploadedFile::fake()->image('referensi-pembeli.png'),
            'foto_referensi_path' => 'menu/palsu.png',
            'user_id' => 99999,
        ])->assertSessionHasNoErrors()->assertRedirect();

        $item = KeranjangItem::sole();
        $path = $item->foto_referensi_path;

        $this->assertIsString($path);
        $this->assertStringStartsWith('custom-karakter/'.$user->id.'/', $path);
        $this->assertNotSame('menu/palsu.png', $path);
        $this->assertNotSame('referensi-pembeli.png', basename($path));
        $this->assertSame($user->id, $item->user_id);
        $this->assertTrue(Storage::disk('local')->exists($path));
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_custom_design_checked_accepts_jpg_jpeg_png_and_pdf_references(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $menu = $this->createMenu();

        $files = [
            UploadedFile::fake()->image('referensi.jpg'),
            UploadedFile::fake()->image('referensi.jpeg'),
            UploadedFile::fake()->image('referensi.png'),
            UploadedFile::fake()->createWithContent(
                'referensi.pdf',
                "%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF",
            ),
        ];

        foreach ($files as $file) {
            $this->actingAs($user)->post('/keranjang/items', [
                'menu_id' => $menu->menu_id,
                'jumlah' => 1,
                'custom_design' => true,
                'reference_file' => $file,
            ])->assertSessionHasNoErrors()->assertRedirect();
        }

        $this->assertSame(4, KeranjangItem::count());
    }

    public function test_custom_design_checked_rejects_unsupported_empty_and_oversized_references(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $menu = $this->createMenu();

        $files = [
            UploadedFile::fake()->createWithContent('referensi.svg', '<svg></svg>'),
            UploadedFile::fake()->createWithContent('referensi.gif', 'GIF89a'),
            UploadedFile::fake()->createWithContent('referensi.txt', 'text'),
            UploadedFile::fake()->createWithContent('referensi.pdf.exe', 'MZ'),
            UploadedFile::fake()->createWithContent('referensi.pdf', ''),
            UploadedFile::fake()->image('referensi.png')->size(5121),
        ];

        foreach ($files as $file) {
            $this->actingAs($user)->post('/keranjang/items', [
                'menu_id' => $menu->menu_id,
                'jumlah' => 1,
                'custom_design' => true,
                'reference_file' => $file,
            ])->assertSessionHasErrors('reference_file');
        }

        $this->assertDatabaseCount('keranjang_item', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_uploaded_custom_reference_can_be_viewed_replaced_and_removed(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $menu = $this->createMenu();

        $originalPath = UploadedFile::fake()
            ->image('original.png')
            ->store('custom-karakter/'.$user->id, 'local');

        $this->assertIsString($originalPath);

        $item = KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
            'foto_referensi_path' => $originalPath,
        ]);

        $itemId = $item->keranjang_item_id;
        $viewUrl = route('keranjang.items.reference', [
            'keranjang_item' => $itemId,
        ]);
        $replaceUrl = route('keranjang.items.reference.update', [
            'keranjang_item' => $itemId,
        ]);
        $removeUrl = route('keranjang.items.reference.destroy', [
            'keranjang_item' => $itemId,
        ]);

        $this->actingAs($user)->get($viewUrl)->assertOk();

        $serialized = app(CartService::class)->forCurrentUser($user)[0];
        $customReference = $serialized['customReference'];
        $this->assertIsArray($customReference);
        $this->assertSame(basename($originalPath), $customReference['name']);
        $this->assertTrue($customReference['isImage']);

        $this->post($replaceUrl, [
            'reference_file' => UploadedFile::fake()->image('replacement.png'),
        ])->assertSessionHasNoErrors()->assertRedirect();

        $item->refresh();
        $replacementPath = $item->foto_referensi_path;

        $this->assertIsString($replacementPath);
        $this->assertNotSame($originalPath, $replacementPath);
        $this->assertFalse(Storage::disk('local')->exists($originalPath));
        $this->assertTrue(Storage::disk('local')->exists($replacementPath));
        $this->get($viewUrl)->assertOk();

        $this->delete($removeUrl)->assertRedirect();

        $item->refresh();
        $this->assertNull($item->foto_referensi_path);
        $this->assertFalse(Storage::disk('local')->exists($replacementPath));
        $this->assertSame([], Storage::disk('local')->allFiles());

        $serialized = app(CartService::class)->forCurrentUser($user)[0];
        $this->assertNull($serialized['customReference']);
    }

    public function test_custom_reference_is_private_and_owner_scoped(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $other = User::factory()->create();
        $menu = $this->createMenu();

        $path = 'custom-karakter/'.$user->id.'/referensi.png';
        Storage::disk('local')->put($path, 'image');

        $item = KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
            'foto_referensi_path' => $path,
        ]);

        $itemId = $item->keranjang_item_id;
        $viewUrl = route('keranjang.items.reference', [
            'keranjang_item' => $itemId,
        ]);
        $replaceUrl = route('keranjang.items.reference.update', [
            'keranjang_item' => $itemId,
        ]);
        $removeUrl = route('keranjang.items.reference.destroy', [
            'keranjang_item' => $itemId,
        ]);

        $this->actingAs($other)->get($viewUrl)->assertNotFound();
        $this->post($replaceUrl, [
            'reference_file' => UploadedFile::fake()->image('palsu.png'),
        ])->assertNotFound();
        $this->delete($removeUrl)->assertNotFound();

        $item->refresh();
        $this->assertSame($path, $item->foto_referensi_path);
        $this->assertTrue(Storage::disk('local')->exists($path));
    }

    public function test_custom_design_unchecked_does_not_store_supplied_reference_file(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $menu = $this->createMenu();

        $this->actingAs($user)->post('/keranjang/items', [
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'custom_design' => false,
            'reference_file' => UploadedFile::fake()->image('referensi.png'),
        ])->assertSessionHasNoErrors()->assertRedirect();

        $this->assertNull(KeranjangItem::sole()->foto_referensi_path);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_wb_cart_009_serialize_item_menu_null_dan_metadata_referensi(): void
    {
        $user = User::factory()->create();
        $menu = $this->createMenu();
        $aktif = $this->createAdditional(['kode' => 'LILIN', 'nama_item' => 'Lilin', 'aktif' => true]);
        $nonaktif = $this->createAdditional(['kode' => 'PISAU', 'nama_item' => 'Pisau', 'aktif' => false]);
        $menu->additionalItems()->attach([$aktif->additional_id, $nonaktif->additional_id]);

        $item = KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
            'foto_referensi_path' => 'custom-karakter/'.$user->id.'/referensi.png',
        ]);
        $item->additionalItems()->sync([$aktif->additional_id, $nonaktif->additional_id]);

        $service = app(CartService::class);

        // Menu null/hilang => kontrak exception.
        try {
            $service->serializeItem((new KeranjangItem)->setRelation('menu', null));
            $this->fail('Menu null seharusnya melempar LogicException.');
        } catch (\LogicException) {
            $this->addToAssertionCount(1);
        }

        // Metadata referensi: path ada tapi file tidak ada di disk => tersedia false.
        $fresh = KeranjangItem::with(['menu', 'additionalItems'])->findOrFail($item->keranjang_item_id);
        $serialized = $service->serializeItem($fresh);
        $this->assertTrue($serialized['customDesign']);
        $this->assertNotNull($serialized['referenceFileUrl']);
        $this->assertIsArray($serialized['customReference']);
        $this->assertFalse($serialized['customReference']['tersedia']);
        $this->assertSame('referensi.png', $serialized['customReference']['name']);

        // serializeItem memetakan additional yang terpasang pada baris keranjang (tanpa filter aktif).
        $listed = $service->forCurrentUser($user);
        $this->assertCount(1, $listed);
        $this->assertSame(['Lilin', 'Pisau'], array_column($listed[0]['additional'], 'label'));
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
    ): KeranjangItem {
        return KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => $quantity,
            'dicentang' => $selected,
        ]);
    }
}
