<?php

namespace App\Services;

use App\Models\KeranjangItem;
use App\Models\Menu;
use App\Models\User;
use App\Support\BerkasPrivat;
use App\Support\ReferensiCustom;
use LogicException;

class CartService
{
    /**
     * Keranjang aktif milik satu pembeli, dengan harga/terkait terbaru.
     *
     * @return list<array<string, mixed>>
     */
    public function forCurrentUser(User $user): array
    {
        return $this->items($user);
    }

    /**
     * Item terpilih untuk checkout milik satu pembeli.
     *
     * @return list<array<string, mixed>>
     */
    public function selectedForCheckout(User $user): array
    {
        return $this->items($user, true);
    }

    public function countForCurrentUser(User $user): int
    {
        return (int) $user->keranjangItems()->sum('jumlah');
    }

    /**
     * Konversi baris DB ke shape `CartItem` existing di frontend.
     *
     * @return array<string, mixed>
     */
    public function serializeItem(KeranjangItem $item): array
    {
        $menu = $item->menu;

        if (! $menu instanceof Menu) {
            throw new LogicException('Baris keranjang tidak memiliki menu yang valid.');
        }

        $additional = $item->additionalItems
            ->sortBy(fn ($additionalItem): int => (int) $additionalItem->additional_id)
            ->values()
            ->map(function ($additionalItem): array {
                return [
                    'id' => (string) $additionalItem->additional_id,
                    'label' => (string) $additionalItem->nama_item,
                    'price' => (float) $additionalItem->harga_default,
                    'additionalId' => (int) $additionalItem->additional_id,
                ];
            })
            ->all();
        $customReference = $this->customReference($item);

        return [
            'id' => (string) $item->keranjang_item_id,
            'productId' => (string) $menu->menu_id,
            'product' => MenuSerializer::product($menu),
            'quantity' => (int) $item->jumlah,
            'selected' => (bool) $item->dicentang,
            'additional' => $additional,
            'selectedOptions' => [],
            'notes' => $item->catatan_item,
            'customReference' => $customReference,
            'customDesign' => $customReference !== null,
            'referenceFileUrl' => $customReference !== null
                ? route('keranjang.items.referensi', [
                    'keranjang_item' => $item->keranjang_item_id,
                ])
                : null,
        ];
    }

    /**
     * @return array{url: string, name: string, isImage: bool, tersedia: bool}|null
     */
    private function customReference(KeranjangItem $item): ?array
    {
        $path = $item->foto_referensi_path;

        if (! is_string($path) || $path === '') {
            return null;
        }

        $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));
        $itemId = (int) $item->keranjang_item_id;
        $url = route('keranjang.items.reference', [
            'keranjang_item' => $itemId,
        ]).'?v='.rawurlencode(basename($path));

        return [
            'url' => $url,
            'name' => basename($path),
            'isImage' => in_array($extension, ['jpg', 'jpeg', 'png'], true),
            'tersedia' => BerkasPrivat::tersedia($path, ReferensiCustom::PREFIX),
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function items(User $user, bool $selectedOnly = false): array
    {
        $query = $user->keranjangItems()
            ->whereHas('menu')
            ->with([
                'menu',
                'menu.additionalItems' => function ($query): void {
                    $query
                        ->where('additional_item.aktif', true)
                        ->orderBy('additional_item.nama_item');
                },
                'additionalItems',
            ])
            ->orderBy('keranjang_item_id');

        if ($selectedOnly) {
            $query->where('dicentang', true);
        }

        $serialized = [];

        foreach ($query->get() as $item) {
            $serialized[] = $this->serializeItem($item);
        }

        return $serialized;
    }
}
