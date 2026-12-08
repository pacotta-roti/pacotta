<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LoginReturnUrlTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_returns_to_same_catalog_url_after_login_from_product_card(): void
    {
        $user = $this->createCustomer();
        $catalogUrl = route('katalog').'/?foo=bar';

        $this->get($catalogUrl);
        $this->get('/login')->assertOk();

        $this->assertSame($catalogUrl, session('url.intended'));

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertRedirect($catalogUrl);
    }

    public function test_klik_plus_root_catalog_returns_to_root_catalog_after_login(): void
    {
        $user = $this->createCustomer();

        $this->get(route('katalog'));
        $this->get('/login');

        $this->assertSame(route('katalog'), session('url.intended'));

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('katalog'));
    }

    public function test_protected_keranjang_intended_is_returned_after_login(): void
    {
        $user = $this->createCustomer();

        $this->get('/keranjang')->assertRedirect(route('login'));
        $this->get('/login')->assertOk();

        $keranjangUrl = route('keranjang');
        $this->assertSame($keranjangUrl, session('url.intended'));

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertRedirect($keranjangUrl);
    }

    public function test_safe_root_relative_and_same_origin_intended_urls_are_allowed(): void
    {
        $this->withSession(['url.intended' => '/keranjang?x=1']);
        $this->get('/login');
        $this->assertSame('/keranjang?x=1', session('url.intended'));

        $sameOrigin = route('katalog').'?x=1';
        $this->withSession(['url.intended' => $sameOrigin]);
        $this->get('/login');
        $this->assertSame($sameOrigin, session('url.intended'));
    }

    public function test_external_scheme_relative_backslash_and_invalid_intended_urls_are_rejected(): void
    {
        $fallback = route('katalog');

        $invalid = [
            'https://evil.example/keranjang',
            'http://evil.example',
            '//evil.example',
            '/\\evil.example',
            'javascript:alert(1)',
            'relative/path',
            '/login',
            '/admin/login',
            "\nhttps://evil.example",
        ];

        foreach ($invalid as $intended) {
            $this->withSession(['url.intended' => $intended]);
            $this->get('/login');
            $this->assertSame($fallback, session('url.intended'), "Intended rejected: {$intended}");
        }
    }

    public function test_login_page_does_not_hijack_admin_intended(): void
    {
        $user = $this->createCustomer();

        $this->withSession(['url.intended' => '/admin']);
        $this->get('/login')->assertOk();

        $this->assertSame('/admin', session()->get('url.intended'));

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('katalog'));

        // Customer login tidak menghapus intended admin.
        $this->assertSame('/admin', session('url.intended'));
    }

    public function test_customer_login_sanitizes_unsafe_session_intended_instead_of_redirecting_external(): void
    {
        $user = $this->createCustomer();

        // `POST /login` tetap aman walau session intended disusupi.
        $this->withSession(['url.intended' => 'https://evil.example']);
        // Hindari `showLogin`, uji `store` langsung.
        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('katalog'));

        $this->assertNull(session('url.intended'));
    }

    private function createCustomer(): User
    {
        return User::factory()->create([
            'email' => 'pembeli@example.com',
            'password' => 'password',
            'aktif' => true,
            'is_admin' => false,
        ]);
    }
}
