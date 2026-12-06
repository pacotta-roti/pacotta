<?php

namespace App\Http\Controllers;

use App\Models\AdditionalItem;
use App\Models\Menu;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    public function index(): Response
    {
        $disk = Storage::disk('public');

        $menus = Menu::query()
            ->with([
                'additionalItems' => function ($query) {
                    $query
                        ->where('additional_item.aktif', true)
                        ->orderBy('additional_item.nama_item');
                },
            ])
            ->orderBy('kategori')
            ->orderBy('nama_menu')
            ->get();

        $products = $menus->map(function (Menu $menu) use ($disk) {
            $filename = $menu->gambar_menu;

            $validFilename = $filename
                && preg_match('/\A[A-Za-z0-9_-]+\.(?:png|jpe?g)\z/i', $filename);

            $relativePath = $validFilename
                ? 'product-images/'.$filename
                : null;

            $imageExists = $relativePath
                && $disk->exists($relativePath);

            return [
                'id' => (string) $menu->menu_id,
                'name' => $menu->nama_menu,
                'description' => $menu->deskripsi ?? '',
                'detailedDescription' => $menu->deskripsi ?? '',
                'price' => (float) $menu->harga_dasar,
                'image' => $imageExists
                    ? route('product-images.show', [
                        'filename' => $filename,
                    ])
                    : asset('images/strawberry-shortcake.png'),
                'category' => $menu->kategori ?? 'Lainnya',
                'customizable' => true,
                'available' => $menu->tersedia,
                'additionalItems' => $menu->additionalItems
                    ->map(function (AdditionalItem $additional) {
                        return [
                            'id' => (string) $additional->additional_id,
                            'code' => $additional->kode,
                            'label' => $additional->nama_item,
                            'price' => (float) $additional->harga_default,
                        ];
                    })
                    ->values(),
            ];
        });

        $categories = $products
            ->pluck('category')
            ->unique()
            ->sort()
            ->values();

        return Inertia::render('katalog', [
            'products' => $products,
            'categories' => $categories,
        ]);
    }
}
