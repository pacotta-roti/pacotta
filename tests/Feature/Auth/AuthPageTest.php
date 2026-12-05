<?php

namespace Tests\Feature\Auth;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AuthPageTest extends TestCase
{
    public function test_halaman_login_pembeli_dapat_dibuka(): void
    {
        $this->get('/login')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/login'));
    }

    public function test_halaman_registrasi_pembeli_dapat_dibuka(): void
    {
        $this->get('/register')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/register'));
    }

    public function test_halaman_lupa_password_pembeli_membawa_portal_pembeli(): void
    {
        $this->get('/lupa-password')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/forgot-password')
                ->where('portal', 'pembeli'));
    }

    public function test_halaman_lupa_password_admin_membawa_portal_admin(): void
    {
        $this->get('/admin/lupa-password')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/forgot-password')
                ->where('portal', 'admin'));
    }

    public function test_halaman_reset_password_pembeli_membawa_token_dan_email(): void
    {
        $this->get('/reset-password/token-contoh?email=pembeli@example.com')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/reset-password')
                ->where('token', 'token-contoh')
                ->where('email', 'pembeli@example.com')
                ->where('portal', 'pembeli'));
    }

    public function test_halaman_reset_password_admin_membawa_portal_admin(): void
    {
        $this->get('/admin/reset-password/token-contoh?email=admin@example.com')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/reset-password')
                ->where('token', 'token-contoh')
                ->where('email', 'admin@example.com')
                ->where('portal', 'admin'));
    }
}
