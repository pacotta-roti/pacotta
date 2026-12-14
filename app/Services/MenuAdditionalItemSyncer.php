<?php

namespace App\Services;

use App\Models\AdditionalItem;
use App\Models\Menu;

class MenuAdditionalItemSyncer
{
    /**
     * Additional item yang eligible untuk setiap kategori menu.
     *
     * Kategori yang tidak dikenal (kosong/legacy) tidak dibatasi.
     *
     * @var array<string, list<string>>
     */
    private const CATEGORY_KODES = [
        'BBC Cake' => ['LILIN', 'PISAU_KUE', 'PAPER_BAG'],
        'Basque Burnt Cheesecake' => ['LILIN', 'PISAU_KUE', 'KARTU_UCAPAN', 'PAPER_BAG'],
        'Cookie Cake' => ['LILIN', 'PISAU_KUE', 'PAPER_BAG'],
        'Cookies' => ['LILIN', 'PISAU_KUE', 'KARTU_UCAPAN', 'PAPER_BAG', AdditionalItem::SIMPLE_DESIGN_KODE],
        'Fudgy Brownies' => ['LILIN', 'PISAU_KUE', 'KARTU_UCAPAN', 'PAPER_BAG', AdditionalItem::SIMPLE_DESIGN_KODE],
        'Fudgy Cake' => ['LILIN', 'PISAU_KUE', 'PAPER_BAG'],
    ];

    /**
     * @return list<string>
     */
    public function eligibleKodes(?string $kategori): array
    {
        $normalized = $kategori === null ? '' : trim($kategori);

        return self::CATEGORY_KODES[$normalized] ?? AdditionalItem::ALL_KODES;
    }

    /**
     * Samakan relasi menu dengan additional yang eligible untuk kategorinya.
     */
    public function syncForMenu(Menu $menu): void
    {
        $additionalIds = AdditionalItem::query()
            ->whereIn('kode', $this->eligibleKodes($menu->kategori))
            ->pluck('additional_id')
            ->map(fn ($id): int => (int) $id)
            ->values()
            ->all();

        $menu->additionalItems()->sync($additionalIds);
    }

    public function syncForMenuId(int $menuId): void
    {
        $menu = Menu::query()->findOrFail($menuId);

        $this->syncForMenu($menu);
    }
}
