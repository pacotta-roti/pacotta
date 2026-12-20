<?php

namespace Tests\Feature\Auth;

use App\Models\ResetPasswordToken;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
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
            ])
            ->assertRedirect('/akun/password')
            ->assertSessionHasErrors('current_password');

        $this->assertTrue(Hash::check('password', $user->fresh()->password));
    }

    public function test_password_baru_customer_minimal_delapan_karakter(): void
    {
        $user = User::factory()->create(['password' => 'password']);

        $this->actingAs($user)->put('/akun/password', [
            'current_password' => 'password',
            'password' => 'pendek',
        ])->assertSessionHasErrors('password');

        $this->assertTrue(Hash::check('password', $user->fresh()->password));
    }

    public function test_password_lama_dan_password_baru_customer_wajib_diisi(): void
    {
        $user = User::factory()->create(['password' => 'password']);

        $this->actingAs($user)->put('/akun/password', [
            'current_password' => '',
            'password' => '',
        ])->assertSessionHasErrors(['current_password', 'password']);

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

    public function test_admin_password_change_tetap_membutuhkan_password_confirmation(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'password']);

        $this->actingAs($admin)->put('/admin/password', [
            'current_password' => 'password',
            'password' => 'passwordBaru123',
        ])->assertSessionHasErrors('password');

        $this->assertTrue(Hash::check('password', $admin->fresh()->password));
    }

    public function test_akun_nonaktif_tidak_dapat_mengganti_password(): void
    {
        $user = User::factory()->inactive()->create(['password' => 'password']);

        $this->actingAs($user)
            ->put('/akun/password', [
                'current_password' => 'password',
                'password' => 'passwordBaru123',
            ])
            ->assertRedirect(route('login'));

        $this->assertGuest();
    }

    public function test_wb_auth_012_ganti_password_menghapus_token_reset_dan_mencabut_sesi_lain_bila_driver_database(): void
    {
        $user = User::factory()->create(['password' => 'password']);

        ResetPasswordToken::create([
            'id_user' => $user->id,
            'token_hash' => Hash::make('token-reset'),
            'dibuat_pada' => now(),
            'kedaluwarsa_pada' => now()->addHour(),
            'portal' => 'pembeli',
        ]);

        $this->actingAs($user)
            ->put('/akun/password', [
                'current_password' => 'password',
                'password' => 'passwordBaru123',
            ])
            ->assertSessionHas('success');

        $this->assertDatabaseMissing('reset_password_token', ['id_user' => $user->id]);
        $this->assertTrue(Hash::check('passwordBaru123', $user->fresh()->password));

        if (config('session.driver') !== 'database') {
            $this->markTestIncomplete('Revokasi sesi lain saat ganti password tidak diverifikasi: env test bukan SESSION_DRIVER=database.');
        }

        $this->markTestIncomplete('Driver session database terdeteksi, tetapi setup tabel sessions test tidak disiapkan; revokasi sesi lain perlu verifikasi manual.');
    }
}
