<?php

namespace App\Http\Controllers;

use App\Models\AdditionalItem;
use App\Models\Menu;
use App\Services\MenuAdditionalItemSyncer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class MenuController extends Controller
{
    public function __construct(
        private readonly MenuAdditionalItemSyncer $additionalItemSyncer,
    ) {}

    /**
     * Menampilkan daftar menu beserta additional item yang terhubung.
     */
    public function index(Request $request)
    {
        $query = Menu::with('additionalItems')
            ->orderByDesc('created_at');

        if ($request->filled('search')) {
            $query->where('nama_menu', 'like', '%'.$request->search.'%');
        }

        if ($request->filled('kategori')) {
            $query->where('kategori', $request->kategori);
        }

        $menus = $query->get();
        $additionalItems = AdditionalItem::where('aktif', 1)->get();

        return Inertia::render('admin/kelola-menu', [
            'menus' => $menus,
            'additionalItems' => $additionalItems,
            'filters' => $request->only(['search', 'kategori']),
        ]);
    }

    /**
     * Menyimpan menu baru + relasi menu_additional_item.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'nama_menu' => ['required', 'string', 'max:100'],
            'deskripsi' => ['nullable', 'string'],
            'harga_dasar' => ['required', 'numeric', 'gt:0'],
            'gambar_menu' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'kategori' => ['nullable', 'string', 'max:50'],
            'tersedia' => ['nullable', 'boolean'],
            'additional_ids' => ['nullable', 'array'],
            'additional_ids.*' => ['integer', 'exists:additional_item,additional_id'],
        ], [
            'harga_dasar.required' => 'Harga menu wajib diisi.',
            'harga_dasar.numeric' => 'Harga menu harus berupa angka.',
            'harga_dasar.gt' => 'Harga menu wajib lebih dari Rp0.',
        ]);

        DB::transaction(function () use ($request, $validated) {
            $gambarPath = null;
            if ($request->hasFile('gambar_menu')) {
                $gambarPath = $request->file('gambar_menu')->store('menu', 'public');
            }

            $menu = Menu::create([
                'nama_menu' => $validated['nama_menu'],
                'deskripsi' => $validated['deskripsi'] ?? null,
                'harga_dasar' => $validated['harga_dasar'],
                'gambar_menu' => $gambarPath,
                'kategori' => $validated['kategori'] ?? null,
                'tersedia' => $request->boolean('tersedia', true),
            ]);

            $this->additionalItemSyncer->attachAll($menu);
        });

        return redirect()->back()->with('success', 'Menu berhasil ditambahkan.');
    }

    /**
     * Menampilkan detail satu menu (untuk modal edit / detail).
     */
    public function show(Menu $menu)
    {
        $menu->load('additionalItems');

        return response()->json([
            'menu' => $menu,
        ]);
    }

    /**
     * Memperbarui data menu yang sudah ada.
     */
    public function update(Request $request, Menu $menu)
    {
        $validated = $request->validate([
            'nama_menu' => ['required', 'string', 'max:100'],
            'deskripsi' => ['nullable', 'string'],
            'harga_dasar' => ['required', 'numeric', 'gt:0'],
            'gambar_menu' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'kategori' => ['nullable', 'string', 'max:50'],
            'tersedia' => ['nullable', 'boolean'],
            'additional_ids' => ['nullable', 'array'],
            'additional_ids.*' => ['integer', 'exists:additional_item,additional_id'],
        ], [
            'harga_dasar.required' => 'Harga menu wajib diisi.',
            'harga_dasar.numeric' => 'Harga menu harus berupa angka.',
            'harga_dasar.gt' => 'Harga menu wajib lebih dari Rp0.',
        ]);

        DB::transaction(function () use ($request, $validated, $menu) {
            $gambarPath = $menu->gambar_menu;

            if ($request->hasFile('gambar_menu')) {
                if ($menu->gambar_menu && Storage::disk('public')->exists($menu->gambar_menu)) {
                    Storage::disk('public')->delete($menu->gambar_menu);
                }
                $gambarPath = $request->file('gambar_menu')->store('menu', 'public');
            }

            $menu->update([
                'nama_menu' => $validated['nama_menu'],
                'deskripsi' => $validated['deskripsi'] ?? null,
                'harga_dasar' => $validated['harga_dasar'],
                'gambar_menu' => $gambarPath,
                'kategori' => $validated['kategori'] ?? null,
                'tersedia' => $request->boolean('tersedia', $menu->tersedia),
            ]);

            // Setiap menu selalu memiliki seluruh additional; relasi tidak dapat dikurangi.
            $this->additionalItemSyncer->attachAll($menu);
        });

        return redirect()->back()->with('success', 'Menu berhasil diperbarui.');
    }

    /**
     * Toggle cepat status ketersediaan menu (tersedia: 1 / 0).
     */
    public function toggleTersedia(Menu $menu)
    {
        $menu->update([
            'tersedia' => ! $menu->tersedia,
        ]);

        return redirect()->back()->with('success', 'Status ketersediaan menu diperbarui.');
    }

    /**
     * Menghapus menu (Soft Delete mengisi kolom deleted_at).
     */
    public function destroy(Menu $menu)
    {
        $menu->delete();

        return redirect()->back()->with('success', 'Menu berhasil dihapus.');
    }
}
