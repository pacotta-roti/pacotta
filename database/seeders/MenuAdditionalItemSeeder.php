<?php

namespace Database\Seeders;

use App\Models\Menu;
use App\Services\MenuAdditionalItemSyncer;
use Illuminate\Database\Seeder;

class MenuAdditionalItemSeeder extends Seeder
{
    /**
     * Samakan additional setiap menu dengan aturan kategori.
     */
    public function run(): void
    {
        $syncer = app(MenuAdditionalItemSyncer::class);

        $menus = Menu::query()
            ->whereNull('deleted_at')
            ->get();

        foreach ($menus as $menu) {
            $syncer->syncForMenu($menu);
        }
    }
}
