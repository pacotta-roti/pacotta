<?php

namespace App\Http\Controllers;

use App\Models\Menu;
use App\Services\MenuSerializer;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    public function index(): Response
    {
        $menus = Menu::query()
            ->with([
                'additionalItems' => function ($query): void {
                    $query
                        ->where('additional_item.aktif', true)
                        ->orderBy('additional_item.nama_item');
                },
            ])
            ->orderBy('kategori')
            ->orderBy('nama_menu')
            ->get();

        $products = $menus
            ->map(fn (Menu $menu): array => MenuSerializer::product($menu))
            ->values();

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
