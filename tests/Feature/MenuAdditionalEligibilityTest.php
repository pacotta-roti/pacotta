<?php

namespace Tests\Feature;

use App\Models\AdditionalItem;
use App\Models\Menu;
use App\Models\User;
use App\Services\MenuAdditionalItemSyncer;
use App\Services\MenuSerializer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class MenuAdditionalEligibilityTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @var array<string, list<string>>
     */
    private const CATEGORY_KODES = [
        'BBC Cake' => ['LILIN', 'PISAU_KUE', 'PAPER_BAG'],
        'Basque Burnt Cheesecake' => ['LILIN', 'PISAU_KUE', 'KARTU_UCAPAN', 'PAPER_BAG'],
        'Cookie Cake' => ['LILIN', 'PISAU_KUE', 'PAPER_BAG'],
        'Cookies' => ['LILIN', 'PISAU_KUE', 'KARTU_UCAPAN', 'PAPER_BAG', 'SIMPLE_DESIGN'],
        'Fudgy Brownies' => ['LILIN', 'PISAU_KUE', 'KARTU_UCAPAN', 'PAPER_BAG', 'SIMPLE_DESIGN'],
        'Fudgy Cake' => ['LILIN', 'PISAU_KUE', 'PAPER_BAG'],
    ];

    public function test_syncer_maps_every_known_category_and_defaults_unknown_to_all(): void
    {
        $additionalIds = $this->createAllAdditionalItems();
        $syncer = new MenuAdditionalItemSyncer;

        $expected = self::CATEGORY_KODES + [
            'Cake' => AdditionalItem::ALL_KODES,
            '' => AdditionalItem::ALL_KODES,
        ];

        foreach ($expected as $kategori => $kodes) {
            $menu = $this->createMenu($kategori === '' ? null : $kategori);

            $syncer->syncForMenu($menu);

            $this->assertEqualsCanonicalizing(
                $this->idsFor($additionalIds, $kodes),
                $this->attachedIds($menu),
            );
        }
    }

    public function test_catalog_serializer_only_exposes_synced_eligible_additional_items(): void
    {
        $this->createAllAdditionalItems();
        $syncer = new MenuAdditionalItemSyncer;

        $bbc = $this->createMenu('BBC Cake');
        $cookies = $this->createMenu('Cookies');

        $syncer->syncForMenu($bbc);
        $syncer->syncForMenu($cookies);

        $this->assertSame(
            ['LILIN', 'PAPER_BAG', 'PISAU_KUE'],
            $this->serializedKodes($bbc),
        );

        $this->assertSame(
            ['KARTU_UCAPAN', 'LILIN', 'PAPER_BAG', 'PISAU_KUE', 'SIMPLE_DESIGN'],
            $this->serializedKodes($cookies),
        );
    }

    public function test_sync_migration_prunes_and_backfills_menu_pivots_and_cleans_cart_items(): void
    {
        $additionalIds = $this->createAllAdditionalItems();
        $bbc = $this->createMenu('BBC Cake');
        $cookies = $this->createMenu('Cookies');
        $now = now();

        DB::table('menu_additional_item')->insert([
            [
                'menu_id' => $bbc->menu_id,
                'additional_id' => $additionalIds['KARTU_UCAPAN'],
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'menu_id' => $bbc->menu_id,
                'additional_id' => $additionalIds['PISAU_KUE'],
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);

        $cartItemId = DB::table('keranjang_item')->insertGetId([
            'user_id' => User::factory()->create()->id,
            'menu_id' => $bbc->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('keranjang_item_additional_item')->insert([
            [
                'keranjang_item_id' => $cartItemId,
                'additional_id' => $additionalIds['KARTU_UCAPAN'],
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'keranjang_item_id' => $cartItemId,
                'additional_id' => $additionalIds['PISAU_KUE'],
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);

        $migration = require database_path(
            'migrations/2026_12_14_000003_sync_menu_additional_items_by_category.php'
        );

        $migration->up();

        $this->assertEqualsCanonicalizing(
            $this->idsFor($additionalIds, self::CATEGORY_KODES['BBC Cake']),
            $this->attachedIds($bbc),
        );

        $this->assertEqualsCanonicalizing(
            array_values($additionalIds),
            $this->attachedIds($cookies),
        );

        $cartAdditionalIds = DB::table('keranjang_item_additional_item')
            ->pluck('additional_id')
            ->map(fn ($id): int => (int) $id)
            ->all();

        $this->assertSame([$additionalIds['PISAU_KUE']], $cartAdditionalIds);
    }

    /**
     * @return array<string, int>
     */
    private function createAllAdditionalItems(): array
    {
        $ids = [];

        foreach (AdditionalItem::ALL_KODES as $kode) {
            $additional = AdditionalItem::query()->firstOrCreate(
                ['kode' => $kode],
                [
                    'nama_item' => $kode,
                    'harga_default' => 0,
                    'aktif' => true,
                ],
            );

            $ids[$kode] = (int) $additional->additional_id;
        }

        return $ids;
    }

    private function createMenu(?string $kategori): Menu
    {
        return Menu::create([
            'nama_menu' => 'Menu '.($kategori ?? 'Tanpa Kategori'),
            'deskripsi' => 'Menu test',
            'harga_dasar' => 50000,
            'gambar_menu' => null,
            'kategori' => $kategori,
            'tersedia' => true,
        ]);
    }

    /**
     * @param  array<string, int>  $additionalIds
     * @param  list<string>  $kodes
     * @return list<int>
     */
    private function idsFor(array $additionalIds, array $kodes): array
    {
        return array_map(
            fn (string $kode): int => $additionalIds[$kode],
            $kodes,
        );
    }

    /**
     * @return list<int>
     */
    private function attachedIds(Menu $menu): array
    {
        return $menu->additionalItems()
            ->get()
            ->pluck('additional_id')
            ->map(fn ($id): int => (int) $id)
            ->values()
            ->all();
    }

    /**
     * @return list<string>
     */
    private function serializedKodes(Menu $menu): array
    {
        return collect(MenuSerializer::product($menu)['additionalItems'])
            ->pluck('code')
            ->sort()
            ->values()
            ->all();
    }
}
