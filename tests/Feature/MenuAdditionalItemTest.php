<?php

namespace Tests\Feature;

use App\Models\AdditionalItem;
use App\Models\Menu;
use App\Models\User;
use App\Services\MenuAdditionalItemSyncer;
use Database\Seeders\MenuAdditionalItemSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class MenuAdditionalItemTest extends TestCase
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

    public function test_seeder_syncs_additional_items_with_category_rules(): void
    {
        $additionalIds = $this->createAllAdditionalItems();

        $menus = [];

        foreach (array_keys(self::CATEGORY_KODES) as $kategori) {
            $menus[$kategori] = $this->createMenu($kategori);
        }

        $unknownMenu = $this->createMenu('Cake');

        (new MenuAdditionalItemSeeder)->run();
        (new MenuAdditionalItemSeeder)->run();

        foreach ($menus as $kategori => $menu) {
            $this->assertEqualsCanonicalizing(
                $this->idsFor($additionalIds, self::CATEGORY_KODES[$kategori]),
                $this->attachedIds($menu),
            );
        }

        $this->assertEqualsCanonicalizing(
            array_values($additionalIds),
            $this->attachedIds($unknownMenu),
        );
    }

    public function test_store_syncs_additional_items_from_category_and_ignores_additional_ids(): void
    {
        $additionalIds = $this->createAllAdditionalItems();
        $admin = User::factory()->admin()->create();

        foreach ([
            'BBC Cake' => self::CATEGORY_KODES['BBC Cake'],
            'Cookies' => self::CATEGORY_KODES['Cookies'],
        ] as $kategori => $expectedKodes) {
            $menuName = 'Menu '.$kategori;

            $this->actingAs($admin)
                ->post(route('admin.kelola-menu.store'), [
                    'nama_menu' => $menuName,
                    'deskripsi' => 'Menu test',
                    'harga_dasar' => 50000,
                    'kategori' => $kategori,
                    'tersedia' => 1,
                    // Pilihan lama tidak boleh mengalahkan aturan kategori.
                    'additional_ids' => array_values($additionalIds),
                ])
                ->assertSessionHasNoErrors()
                ->assertRedirect();

            $menu = Menu::query()->where('nama_menu', $menuName)->firstOrFail();

            $this->assertEqualsCanonicalizing(
                $this->idsFor($additionalIds, $expectedKodes),
                $this->attachedIds($menu),
            );
        }
    }

    public function test_update_resyncs_additional_items_when_category_changes(): void
    {
        $additionalIds = $this->createAllAdditionalItems();
        $admin = User::factory()->admin()->create();
        $menu = $this->createMenu('BBC Cake');

        (new MenuAdditionalItemSyncer)->syncForMenu($menu);

        foreach (['Cookies', 'BBC Cake'] as $kategori) {
            $this->actingAs($admin)
                ->post(route('admin.kelola-menu.update', $menu), [
                    'nama_menu' => $menu->nama_menu,
                    'deskripsi' => $menu->deskripsi,
                    'harga_dasar' => $menu->harga_dasar,
                    'kategori' => $kategori,
                    'tersedia' => 1,
                ])
                ->assertSessionHasNoErrors()
                ->assertRedirect();

            $this->assertEqualsCanonicalizing(
                $this->idsFor($additionalIds, self::CATEGORY_KODES[$kategori]),
                $this->attachedIds($menu),
            );
        }
    }

    public function test_backfill_migration_adds_only_missing_pivots_for_every_menu_without_removing_existing_rows(): void
    {
        $additionalIds = $this->createFixedAdditionalItems();
        $menuOne = $this->createMenu('Menu Satu');
        $menuTwo = $this->createMenu('Menu Dua');

        $menuOne->additionalItems()->syncWithoutDetaching([
            $additionalIds['LILIN'],
            $additionalIds['PISAU_KUE'],
        ]);
        $menuTwo->additionalItems()->syncWithoutDetaching([$additionalIds['KARTU_UCAPAN']]);

        $migration = require database_path(
            'migrations/2026_12_10_000002_attach_all_additional_items_to_menus.php'
        );

        $migration->up();
        $migration->up();

        $this->assertSame(8, DB::table('menu_additional_item')->count());

        foreach ([$menuOne, $menuTwo] as $menu) {
            $this->assertEqualsCanonicalizing(
                array_values($additionalIds),
                $this->attachedIds($menu),
            );
        }
    }

    /**
     * @return array<string, int>
     */
    private function createAllAdditionalItems(bool $aktif = true): array
    {
        $ids = [];

        foreach (AdditionalItem::ALL_KODES as $kode) {
            $additional = AdditionalItem::query()->firstOrCreate(
                ['kode' => $kode],
                [
                    'nama_item' => $kode,
                    'harga_default' => 0,
                    'aktif' => $aktif,
                ],
            );

            $ids[$kode] = (int) $additional->additional_id;
        }

        return $ids;
    }

    /**
     * @return array<string, int>
     */
    private function createFixedAdditionalItems(bool $aktif = true): array
    {
        $ids = [];

        foreach (AdditionalItem::FIXED_KODES as $kode) {
            $additional = AdditionalItem::create([
                'kode' => $kode,
                'nama_item' => $kode,
                'harga_default' => 0,
                'aktif' => $aktif,
            ]);

            $ids[$kode] = (int) $additional->additional_id;
        }

        return $ids;
    }

    private function createMenu(string $kategori): Menu
    {
        return Menu::create([
            'nama_menu' => 'Menu '.$kategori,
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
}
