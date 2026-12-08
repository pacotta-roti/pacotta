<?php

namespace App\Services;

use App\Models\AdditionalItem;
use App\Models\Menu;
use Illuminate\Support\Facades\Storage;

class MenuSerializer
{
    /**
     * Serialisasi menu ke shape `CatalogProduct` / `Product` frontend.
     *
     * @return array{
     *     id: string,
     *     name: string,
     *     description: string,
     *     detailedDescription: string,
     *     price: float,
     *     image: string,
     *     category: string,
     *     customizable: bool,
     *     available: bool,
     *     additionalItems: list<array{id: string, code: string, label: string, price: float}>
     * }
     */
    public static function product(Menu $menu): array
    {
        $disk = Storage::disk('public');
        $filename = $menu->gambar_menu;

        $validFilename = is_string($filename)
            && $filename !== ''
            && preg_match('/\A[A-Za-z0-9_-]+\.(?:png|jpe?g)\z/i', $filename) === 1;

        $relativePath = $validFilename
            ? 'product-images/'.$filename
            : null;

        $imageExists = $relativePath
            && $disk->exists($relativePath);

        $image = $imageExists
            ? route('product-images.show', [
                'filename' => $filename,
            ])
            : asset('images/strawberry-shortcake.png');

        $additionalItems = [];

        $availableAdditionalItems = $menu->additionalItems
            ->filter(fn (AdditionalItem $additional): bool => (bool) $additional->aktif)
            ->sortBy(fn (AdditionalItem $additional): string => (string) $additional->nama_item);

        foreach ($availableAdditionalItems as $additional) {
            $additionalItems[] = [
                'id' => (string) $additional->additional_id,
                'code' => (string) $additional->kode,
                'label' => (string) $additional->nama_item,
                'price' => (float) $additional->harga_default,
            ];
        }

        return [
            'id' => (string) $menu->menu_id,
            'name' => (string) $menu->nama_menu,
            'description' => $menu->deskripsi ?? '',
            'detailedDescription' => $menu->deskripsi ?? '',
            'price' => (float) $menu->harga_dasar,
            'image' => $image,
            'category' => $menu->kategori ?? 'Lainnya',
            'customizable' => true,
            'available' => (bool) $menu->tersedia,
            'additionalItems' => $additionalItems,
        ];
    }
}
