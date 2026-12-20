<?php

namespace Tests\Feature;

use App\Models\Menu;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MenuRouteAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_dan_pembeli_ditolak_dari_seluruh_route_admin_kelola_menu(): void
    {
        $menu = Menu::create([
            'nama_menu' => 'Kue Uji',
            'deskripsi' => 'desc',
            'harga_dasar' => 10000,
            'gambar_menu' => null,
            'kategori' => 'Cake',
            'tersedia' => true,
        ]);

        $routes = [
            ['get', route('admin.kelola-menu')],
            ['post', route('admin.kelola-menu.store')],
            ['get', route('admin.kelola-menu.show', $menu)],
            ['post', route('admin.kelola-menu.update', $menu)],
            ['patch', route('admin.kelola-menu.toggle', $menu)],
            ['delete', route('admin.kelola-menu.destroy', $menu)],
        ];

        foreach ($routes as [$method, $url]) {
            $response = $this->call($method, $url);
            $this->assertTrue(
                in_array($response->getStatusCode(), [302, 301, 303], true),
                "Guest harus diarahkan untuk {$method} {$url}",
            );
            $this->assertStringContainsString('/admin/login', (string) $response->headers->get('Location'));
        }

        $pembeli = User::factory()->create();
        foreach ($routes as [$method, $url]) {
            $this->actingAs($pembeli)->call($method, $url)->assertForbidden();
        }
    }

    public function test_wb_menu_006_toggle_tersedia_dan_soft_delete_menu(): void
    {
        $admin = User::factory()->admin()->create();
        $menu = Menu::create([
            'nama_menu' => 'Kue Toggle',
            'deskripsi' => 'desc',
            'harga_dasar' => 10000,
            'gambar_menu' => null,
            'kategori' => 'Cake',
            'tersedia' => true,
        ]);

        $this->actingAs($admin)
            ->patch(route('admin.kelola-menu.toggle', $menu))
            ->assertRedirect();
        $this->assertFalse((bool) $menu->fresh()->tersedia);

        $this->actingAs($admin)
            ->delete(route('admin.kelola-menu.destroy', $menu))
            ->assertRedirect();

        $this->assertSoftDeleted('menu', ['menu_id' => $menu->menu_id]);
    }
}
