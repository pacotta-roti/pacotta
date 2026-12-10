<?php

namespace App\Services;

use App\Models\AdditionalItem;
use App\Models\Menu;

class MenuAdditionalItemSyncer
{
    /**
     * @return list<int>
     */
    public function allAdditionalIds(): array
    {
        $ids = AdditionalItem::query()
            ->whereIn('kode', AdditionalItem::FIXED_KODES)
            ->pluck('additional_id')
            ->map(fn ($id): int => (int) $id)
            ->values()
            ->all();

        return array_values($ids);
    }

    /**
     * Every menu keeps all fixed additional items; `aktif` controls availability.
     */
    public function attachAll(Menu $menu): void
    {
        $additionalIds = $this->allAdditionalIds();

        if ($additionalIds === []) {
            return;
        }

        $menu->additionalItems()->syncWithoutDetaching($additionalIds);
    }

    public function attachAllToMenuId(int $menuId): void
    {
        $menu = Menu::query()->findOrFail($menuId);
        $this->attachAll($menu);
    }
}
