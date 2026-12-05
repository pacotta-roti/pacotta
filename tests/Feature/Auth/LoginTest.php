<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LoginTest extends TestCase
{
    use RefreshDatabase;

    public function test_pembeli_dapat_login(): void
    {
        $user = User::factory()->create([
            'email' => 'pembeli@example.com',
        ]);

        $response = $this->post('/login', [
            'email' => 'PEMBELI@example.com',
            'password' => 'password',
        ]);

        $response->assertRedirect(route('katalog'));
        $this->assertAuthenticatedAs($user);
    }

    public function test_password_salah_tidak_membuat_sesi(): void
    {
        User::factory()->create(['email' => 'pembeli@example.com']);

        $this->from('/login')
            ->post('/login', [
                'email' => 'pembeli@example.com',
                'password' => 'salah',
            ])
            ->assertRedirect('/login')
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_akun_nonaktif_tidak_dapat_login(): void
    {
        User::factory()->inactive()->create([
            'email' => 'nonaktif@example.com',
        ]);

        $this->from('/login')
            ->post('/login', [
                'email' => 'nonaktif@example.com',
                'password' => 'password',
            ])
            ->assertRedirect('/login')
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_akun_terhapus_tidak_dapat_login(): void
    {
        $user = User::factory()->create(['email' => 'hapus@example.com']);
        $user->delete();

        $this->from('/login')
            ->post('/login', [
                'email' => 'hapus@example.com',
                'password' => 'password',
            ])
            ->assertRedirect('/login')
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_admin_ditolak_di_portal_pembeli(): void
    {
        User::factory()->admin()->create([
            'email' => 'admin@example.com',
        ]);

        $this->from('/login')
            ->post('/login', [
                'email' => 'admin@example.com',
                'password' => 'password',
            ])
            ->assertRedirect('/login')
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_percobaan_login_dibatasi(): void
    {
        User::factory()->create(['email' => 'pembeli@example.com']);

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->post('/login', [
                'email' => 'pembeli@example.com',
                'password' => 'salah',
            ]);
        }

        $this->from('/login')
            ->post('/login', [
                'email' => 'pembeli@example.com',
                'password' => 'password',
            ])
            ->assertRedirect('/login')
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_pembeli_dapat_logout(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post('/logout')
            ->assertRedirect(route('login'));

        $this->assertGuest();
    }
}
