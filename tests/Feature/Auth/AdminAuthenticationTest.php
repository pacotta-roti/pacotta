<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminAuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_dapat_login_di_portal_admin(): void
    {
        $admin = User::factory()->admin()->create([
            'email' => 'admin@example.com',
        ]);

        $response = $this->post('/admin/login', [
            'email' => 'admin@example.com',
            'password' => 'password',
        ]);

        $response->assertRedirect(route('admin.kelola-toko'));
        $this->assertAuthenticatedAs($admin);
    }

    public function test_pembeli_ditolak_di_portal_admin(): void
    {
        User::factory()->create([
            'email' => 'pembeli@example.com',
        ]);

        $this->from('/admin/login')
            ->post('/admin/login', [
                'email' => 'pembeli@example.com',
                'password' => 'password',
            ])
            ->assertRedirect('/admin/login')
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_admin_nonaktif_ditolak(): void
    {
        User::factory()->admin()->inactive()->create([
            'email' => 'admin@example.com',
        ]);

        $this->from('/admin/login')
            ->post('/admin/login', [
                'email' => 'admin@example.com',
                'password' => 'password',
            ])
            ->assertRedirect('/admin/login')
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_guest_diarahkan_ke_login_admin(): void
    {
        $this->get('/admin/kelola-menu')
            ->assertRedirect(route('admin.login'));
    }

    public function test_pembeli_tidak_dapat_membuka_area_admin(): void
    {
        $buyer = User::factory()->create();

        $this->actingAs($buyer)
            ->get('/admin/kelola-menu')
            ->assertForbidden();
    }

    public function test_admin_dapat_membuka_area_admin(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->get('/admin/kelola-menu')
            ->assertOk();
    }

    public function test_admin_dapat_logout(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->post('/admin/logout')
            ->assertRedirect(route('admin.login'));

        $this->assertGuest();
    }
}
