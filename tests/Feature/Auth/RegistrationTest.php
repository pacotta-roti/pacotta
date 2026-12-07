<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_pembeli_dapat_mendaftar_dengan_data_valid(): void
    {
        $response = $this->post('/register', [
            'name' => 'Budi Santoso',
            'email' => 'Budi@Example.com',
            'no_whatsapp' => '081234567890',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
        ]);

        $response->assertRedirect(route('katalog'));
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('users', [
            'name' => 'Budi Santoso',
            'email' => 'budi@example.com',
            'no_whatsapp' => '6281234567890',
            'is_admin' => 0,
            'aktif' => 1,
        ]);

        $user = User::query()->where('email', 'budi@example.com')->firstOrFail();

        $this->assertAuthenticatedAs($user);
        $this->assertTrue(Hash::check('rahasia123', $user->password));
    }

    public function test_role_admin_tidak_dapat_dikirim_dari_form_registrasi(): void
    {
        $this->post('/register', [
            'name' => 'Pembeli Nakal',
            'email' => 'nakal@example.com',
            'no_whatsapp' => '6281234567890',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'is_admin' => true,
        ])->assertRedirect(route('katalog'));

        $this->assertAuthenticated();

        $this->assertDatabaseHas('users', [
            'email' => 'nakal@example.com',
            'is_admin' => 0,
        ]);
    }

    public function test_email_ganda_ditolak(): void
    {
        User::factory()->create(['email' => 'sudah@example.com']);

        $this->from('/register')
            ->post('/register', [
                'name' => 'Pembeli Baru',
                'email' => 'sudah@example.com',
                'no_whatsapp' => '6281234567890',
                'password' => 'rahasia123',
                'password_confirmation' => 'rahasia123',
            ])
            ->assertRedirect('/register')
            ->assertSessionHasErrors('email');
    }

    public function test_password_lemah_ditolak(): void
    {
        $this->from('/register')
            ->post('/register', [
                'name' => 'Pembeli Baru',
                'email' => 'baru@example.com',
                'no_whatsapp' => '6281234567890',
                'password' => 'pendek',
                'password_confirmation' => 'pendek',
            ])
            ->assertRedirect('/register')
            ->assertSessionHasErrors('password');
    }

    public function test_nomor_whatsapp_tidak_valid_ditolak(): void
    {
        $this->from('/register')
            ->post('/register', [
                'name' => 'Pembeli Baru',
                'email' => 'baru@example.com',
                'no_whatsapp' => '12345',
                'password' => 'rahasia123',
                'password_confirmation' => 'rahasia123',
            ])
            ->assertRedirect('/register')
            ->assertSessionHasErrors('no_whatsapp');
    }
}
