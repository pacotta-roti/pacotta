<?php

namespace App\Services;

use App\Models\AdditionalItem;
use App\Models\Menu;
use Illuminate\Support\Facades\Storage;

class MenuSerializer
{
    private const PRODUCT_IMAGE_DIRECTORY = 'menu';

    private const PRODUCT_IMAGE_FILENAME_PATTERN =
        '/\A(?:menu\/)?([A-Za-z0-9_-]+\.(?:png|jpe?g))\z/i';

    private const FALLBACK_IMAGE = 'images/strawberry-shortcake.png';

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
     *     additionalItems: list<array{id: string, code: string, label: string, price: float, description: string}>
     * }
     */
    public static function product(Menu $menu): array
    {
        $image = self::imageUrl($menu->gambar_menu);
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
                'description' => (string) ($additional->deskripsi ?? ''),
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

    public static function imageUrl(mixed $value): string
    {
        $filename = self::imageFilename($value);

        $imageExists = $filename !== null
            && Storage::disk('public')->exists(
                self::PRODUCT_IMAGE_DIRECTORY.'/'.$filename
            );

        return $imageExists
            ? route('product-images.show', [
                'filename' => $filename,
            ])
            : asset(self::FALLBACK_IMAGE);
    }

    private static function imageFilename(mixed $value): ?string
    {
        if (! is_string($value) || $value === '') {
            return null;
        }

        if (preg_match(self::PRODUCT_IMAGE_FILENAME_PATTERN, $value, $matches) !== 1) {
            return null;
        }

        return $matches[1];
    }
}
