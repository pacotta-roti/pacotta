<?php

namespace Tests\Feature;

use App\Models\Menu;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MenuHargaValidationTest extends TestCase
{
    use RefreshDatabase;

    public function test_store_menolak_harga_kosong_atau_nol(): void
    {
        $admin = User::factory()->admin()->create();

        foreach (['', 0, '0'] as $harga) {
            $this->actingAs($admin)
                ->post(route('admin.kelola-menu.store'), [
                    'nama_menu' => 'Menu Tanpa Harga',
                    'harga_dasar' => $harga,
                    'kategori' => 'Cake',
                ])
                ->assertSessionHasErrors('harga_dasar');
        }

        $this->assertSame(0, Menu::query()->count());
    }

    public function test_update_menolak_harga_kosong_atau_nol(): void
    {
        $admin = User::factory()->admin()->create();
        $menu = $this->createMenu('Menu Existing');

        foreach (['', 0] as $harga) {
            $this->actingAs($admin)
                ->post(route('admin.kelola-menu.update', $menu), [
                    'nama_menu' => $menu->nama_menu,
                    'harga_dasar' => $harga,
                    'kategori' => $menu->kategori,
                ])
                ->assertSessionHasErrors('harga_dasar');
        }

        $this->assertSame(50000.0, (float) $menu->fresh()->harga_dasar);
    }

    public function test_store_dan_update_menerima_harga_lebih_dari_nol(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->post(route('admin.kelola-menu.store'), [
                'nama_menu' => 'Menu Berharga',
                'harga_dasar' => 25000,
                'kategori' => 'Cake',
            ])
            ->assertSessionHasNoErrors();

        $menu = Menu::query()->where('nama_menu', 'Menu Berharga')->sole();

        $this->assertSame(25000.0, (float) $menu->harga_dasar);

        $this->actingAs($admin)
            ->post(route('admin.kelola-menu.update', $menu), [
                'nama_menu' => 'Menu Berharga',
                'harga_dasar' => 30000,
                'kategori' => 'Cake',
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame(30000.0, (float) $menu->fresh()->harga_dasar);
    }

    private function createMenu(string $name): Menu
    {
        return Menu::create([
            'nama_menu' => $name,
            'deskripsi' => 'Menu test',
            'harga_dasar' => 50000,
            'gambar_menu' => null,
            'kategori' => 'Cake',
            'tersedia' => true,
        ]);
    }
}
