<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class MenuAdditionalItemSeeder extends Seeder
{
    /**
     * Attach active add-ons to existing menu products.
     *
     * Rules from the project discussion:
     * - add-ons are offered per cake/menu line;
     * - greeting cards are available only for Birthday packages;
     * - paper bags are not available for Gift packages.
     *
     * This seeder recognizes the words "Birthday" and "Gift" in the menu
     * name/category/description. Keep those labels explicit in menu metadata.
     */
    public function run(): void
    {
        $additionalIds = DB::table('additional_item')
            ->where('aktif', true)
            ->pluck('additional_id', 'kode');

        if ($additionalIds->isEmpty()) {
            return;
        }

        $menus = DB::table('menu')
            ->whereNull('deleted_at')
            ->get(['menu_id', 'nama_menu', 'kategori', 'deskripsi']);

        $now = now();

        foreach ($menus as $menu) {
            $searchText = Str::lower(implode(' ', array_filter([
                $menu->nama_menu,
                $menu->kategori,
                $menu->deskripsi,
            ])));

            $isBirthdayPackage = Str::contains($searchText, 'birthday');
            $isGiftPackage = Str::contains($searchText, 'gift');

            $eligibleCodes = [];

            if ($additionalIds->has('LILIN')) {
                $eligibleCodes[] = 'LILIN';
            }

            if ($additionalIds->has('PISAU_KUE')) {
                $eligibleCodes[] = 'PISAU_KUE';
            }

            if ($isBirthdayPackage && $additionalIds->has('KARTU_UCAPAN')) {
                $eligibleCodes[] = 'KARTU_UCAPAN';
            }

            if (! $isGiftPackage && $additionalIds->has('PAPER_BAG')) {
                $eligibleCodes[] = 'PAPER_BAG';
            }

            foreach ($eligibleCodes as $code) {
                $additionalId = $additionalIds->get($code);

                $exists = DB::table('menu_additional_item')
                    ->where('menu_id', $menu->menu_id)
                    ->where('additional_id', $additionalId)
                    ->exists();

                if (! $exists) {
                    DB::table('menu_additional_item')->insert([
                        'menu_id' => $menu->menu_id,
                        'additional_id' => $additionalId,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }
        }
    }
}
