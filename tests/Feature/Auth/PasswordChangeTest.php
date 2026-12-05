<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PasswordChangeTest extends TestCase
{
    use RefreshDatabase;

    public function test_pembeli_dapat_mengganti_password(): void
    {
        $user = User::factory()->create(['password' => 'password']);

        $this->actingAs($user)
            ->put('/akun/password', [
                'current_password' => 'password',
                'password' => 'passwordBaru123',
                'password_confirmation' => 'passwordBaru123',
            ])
            ->assertSessionHas('success');

        $user->refresh();

        $this->assertTrue(Hash::check('passwordBaru123', $user->password));
    }

    public function test_password_lama_salah_ditolak(): void
    {
        $user = User::factory()->create(['password' => 'password']);

        $this->actingAs($user)
            ->from('/akun/password')
            ->put('/akun/password', [
                'current_password' => 'salah',
                'password' => 'passwordBaru123',
                'password_confirmation' => 'passwordBaru123',
            ])
            ->assertRedirect('/akun/password')
            ->assertSessionHasErrors('current_password');

        $this->assertTrue(Hash::check('password', $user->fresh()->password));
    }

    public function test_admin_dapat_mengganti_password(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'password']);

        $this->actingAs($admin)
            ->put('/admin/password', [
                'current_password' => 'password',
                'password' => 'passwordBaru123',
                'password_confirmation' => 'passwordBaru123',
            ])
            ->assertSessionHas('success');

        $this->assertTrue(Hash::check('passwordBaru123', $admin->fresh()->password));
    }

    public function test_akun_nonaktif_tidak_dapat_mengganti_password(): void
    {
        $user = User::factory()->inactive()->create(['password' => 'password']);

        $this->actingAs($user)
            ->put('/akun/password', [
                'current_password' => 'password',
                'password' => 'passwordBaru123',
                'password_confirmation' => 'passwordBaru123',
            ])
            ->assertRedirect(route('login'));

        $this->assertGuest();
    }
}
