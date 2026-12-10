<?php

namespace Tests\Feature;

use App\Models\AdditionalItem;
use App\Models\Menu;
use App\Models\User;
use Database\Seeders\MenuAdditionalItemSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class MenuAdditionalItemTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeder_attaches_all_fixed_additional_items_to_every_menu_without_duplicates(): void
    {
        $additionalIds = $this->createFixedAdditionalItems(aktif: false);
        $menuOne = $this->createMenu('Birthday Package');
        $menuTwo = $this->createMenu('Gift Package');

        $menuOne->additionalItems()->syncWithoutDetaching([$additionalIds['LILIN']]);

        (new MenuAdditionalItemSeeder)->run();
        (new MenuAdditionalItemSeeder)->run();

        foreach ([$menuOne, $menuTwo] as $menu) {
            $menu->refresh();

            $this->assertEqualsCanonicalizing(
                array_values($additionalIds),
                $menu->additionalItems->pluck('additional_id')->map(fn ($id): int => (int) $id)->all(),
            );
        }

        $this->assertSame(8, DB::table('menu_additional_item')->count());
    }

    public function test_store_adds_all_four_additional_items_even_when_additional_ids_is_missing_empty_or_subset(): void
    {
        $additionalIds = $this->createFixedAdditionalItems();
        $admin = User::factory()->admin()->create();

        foreach ([[], [$additionalIds['LILIN']]] as $index => $requestedAdditionalIds) {
            $menuName = 'Menu Baru '.$index;

            $payload = [
                'nama_menu' => $menuName,
                'deskripsi' => 'Menu test',
                'harga_dasar' => 50000,
                'kategori' => 'Cake',
                'tersedia' => 1,
                'additional_ids' => $requestedAdditionalIds,
            ];

            if ($index === 1) {
                unset($payload['additional_ids']);
            }

            $this->actingAs($admin)
                ->post(route('admin.kelola-menu.store'), $payload)
                ->assertSessionHasNoErrors()
                ->assertRedirect();

            $menu = Menu::query()->where('nama_menu', $menuName)->firstOrFail();

            $this->assertEqualsCanonicalizing(
                array_values($additionalIds),
                $menu->additionalItems->pluck('additional_id')->map(fn ($id): int => (int) $id)->all(),
            );
        }
    }

    public function test_update_never_removes_or_leaves_missing_fixed_additional_items(): void
    {
        $additionalIds = $this->createFixedAdditionalItems();
        $admin = User::factory()->admin()->create();
        $menu = $this->createMenu('Menu Existing');

        $menu->additionalItems()->syncWithoutDetaching([$additionalIds['LILIN']]);

        foreach ([[], [$additionalIds['PISAU_KUE']], [], [$additionalIds['PAPER_BAG']]] as $requestedAdditionalIds) {
            $this->actingAs($admin)
                ->post(route('admin.kelola-menu.update', $menu), [
                    'nama_menu' => $menu->nama_menu,
                    'deskripsi' => $menu->deskripsi,
                    'harga_dasar' => $menu->harga_dasar,
                    'kategori' => $menu->kategori,
                    'tersedia' => $menu->tersedia ? 1 : 0,
                    'additional_ids' => $requestedAdditionalIds,
                ])
                ->assertSessionHasNoErrors()
                ->assertRedirect();

            $menu->refresh();

            $this->assertEqualsCanonicalizing(
                array_values($additionalIds),
                $menu->additionalItems->pluck('additional_id')->map(fn ($id): int => (int) $id)->all(),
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
            $menu->refresh();

            $this->assertEqualsCanonicalizing(
                array_values($additionalIds),
                $menu->additionalItems->pluck('additional_id')->map(fn ($id): int => (int) $id)->all(),
            );
        }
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

    private function createMenu(string $name): Menu
    {
        return Menu::create([
            'nama_menu' => $name,
            'deskripsi' => 'Menu test',
            'harga_dasar' => 50000,
            'gambar_menu' => null,
            'kategori' => 'Cake',
            'tersedia' => true,
        ]);
    }
}
