<?php

namespace Database\Seeders;

use App\Models\Menu;
use App\Services\MenuAdditionalItemSyncer;
use Illuminate\Database\Seeder;

class MenuAdditionalItemSeeder extends Seeder
{
    /**
     * Attach every fixed add-on to every menu product.
     */
    public function run(): void
    {
        $syncer = app(MenuAdditionalItemSyncer::class);

        $menus = Menu::query()
            ->whereNull('deleted_at')
            ->get();

        foreach ($menus as $menu) {
            $syncer->attachAll($menu);
        }
    }
}
