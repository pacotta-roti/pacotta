<?php

namespace Tests\Feature\Auth;

use App\Mail\ResetPasswordLink;
use App\Models\ResetPasswordToken;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_permintaan_reset_pembeli_mengirim_email(): void
    {
        Mail::fake();

        $user = User::factory()->create([
            'email' => 'pembeli@example.com',
        ]);

        $this->from('/lupa-password')
            ->post('/lupa-password', [
                'email' => 'PEMBELI@example.com',
            ])
            ->assertRedirect('/lupa-password')
            ->assertSessionHas('success');

        Mail::assertSent(
            ResetPasswordLink::class,
            fn (ResetPasswordLink $mail): bool => $mail->hasTo($user->email)
                && $mail->portal === 'pembeli',
        );

        $this->assertDatabaseHas('reset_password_token', [
            'id_user' => $user->id,
            'portal' => 'pembeli',
        ]);
    }

    public function test_email_tidak_terdaftar_tetap_mendapat_respons_umum(): void
    {
        Mail::fake();

        $this->from('/lupa-password')
            ->post('/lupa-password', [
                'email' => 'tidakada@example.com',
            ])
            ->assertRedirect('/lupa-password')
            ->assertSessionHas('success');

        Mail::assertNothingSent();
        $this->assertDatabaseCount('reset_password_token', 0);
    }

    public function test_admin_tidak_mendapat_tautan_dari_portal_pembeli(): void
    {
        Mail::fake();

        $admin = User::factory()->admin()->create([
            'email' => 'admin@example.com',
        ]);

        $this->post('/lupa-password', [
            'email' => $admin->email,
        ])->assertSessionHas('success');

        Mail::assertNothingSent();
    }

    public function test_permintaan_reset_admin_mengirim_email_admin(): void
    {
        Mail::fake();

        $admin = User::factory()->admin()->create([
            'email' => 'admin@example.com',
        ]);

        $this->from('/admin/lupa-password')
            ->post('/admin/lupa-password', [
                'email' => $admin->email,
            ])
            ->assertRedirect('/admin/lupa-password')
            ->assertSessionHas('success');

        Mail::assertSent(
            ResetPasswordLink::class,
            fn (ResetPasswordLink $mail): bool => $mail->hasTo($admin->email)
                && $mail->portal === 'admin',
        );
    }

    public function test_pembeli_dapat_reset_password_dengan_token_valid(): void
    {
        Mail::fake();

        $user = User::factory()->create([
            'email' => 'pembeli@example.com',
            'password' => 'password',
        ]);

        $this->post('/lupa-password', [
            'email' => $user->email,
        ]);

        $token = $this->capturedToken($user->email);

        $this->post('/reset-password', [
            'email' => $user->email,
            'token' => $token,
            'password' => 'passwordBaru123',
            'password_confirmation' => 'passwordBaru123',
        ])->assertRedirect(route('login'));

        $this->assertTrue(
            Hash::check('passwordBaru123', $user->fresh()->password),
        );

        $this->assertDatabaseMissing('reset_password_token', [
            'id_user' => $user->id,
        ]);
    }

    public function test_token_kedaluwarsa_ditolak(): void
    {
        $user = User::factory()->create([
            'email' => 'pembeli@example.com',
            'password' => 'password',
        ]);

        $plainToken = 'token-kedaluwarsa';

        ResetPasswordToken::create([
            'id_user' => $user->id,
            'token_hash' => Hash::make($plainToken),
            'dibuat_pada' => now()->subHours(2),
            'kedaluwarsa_pada' => now()->subMinute(),
            'portal' => 'pembeli',
        ]);

        $this->from('/reset-password/'.$plainToken)
            ->post('/reset-password', [
                'email' => $user->email,
                'token' => $plainToken,
                'password' => 'passwordBaru123',
                'password_confirmation' => 'passwordBaru123',
            ])
            ->assertSessionHasErrors('email');

        $this->assertTrue(Hash::check('password', $user->fresh()->password));
    }

    public function test_token_portal_salah_ditolak(): void
    {
        $admin = User::factory()->admin()->create([
            'email' => 'admin@example.com',
            'password' => 'password',
        ]);

        $plainToken = 'token-admin';

        ResetPasswordToken::create([
            'id_user' => $admin->id,
            'token_hash' => Hash::make($plainToken),
            'dibuat_pada' => now(),
            'kedaluwarsa_pada' => now()->addHour(),
            'portal' => 'admin',
        ]);

        $this->post('/reset-password', [
            'email' => $admin->email,
            'token' => $plainToken,
            'password' => 'passwordBaru123',
            'password_confirmation' => 'passwordBaru123',
        ])->assertSessionHasErrors('email');

        $this->assertTrue(Hash::check('password', $admin->fresh()->password));
    }

    public function test_token_hanya_dapat_dipakai_sekali(): void
    {
        Mail::fake();

        $user = User::factory()->create([
            'email' => 'pembeli@example.com',
        ]);

        $this->post('/lupa-password', ['email' => $user->email]);

        $token = $this->capturedToken($user->email);

        $payload = [
            'email' => $user->email,
            'token' => $token,
            'password' => 'passwordBaru123',
            'password_confirmation' => 'passwordBaru123',
        ];

        $this->post('/reset-password', $payload)
            ->assertRedirect(route('login'));

        $this->post('/reset-password', $payload)
            ->assertSessionHasErrors('email');
    }

    public function test_admin_dapat_reset_password(): void
    {
        Mail::fake();

        $admin = User::factory()->admin()->create([
            'email' => 'admin@example.com',
            'password' => 'password',
        ]);

        $this->post('/admin/lupa-password', ['email' => $admin->email]);

        $token = $this->capturedToken($admin->email);

        $this->post('/admin/reset-password', [
            'email' => $admin->email,
            'token' => $token,
            'password' => 'passwordBaru123',
            'password_confirmation' => 'passwordBaru123',
        ])->assertRedirect(route('admin.login'));

        $this->assertTrue(
            Hash::check('passwordBaru123', $admin->fresh()->password),
        );
    }

    public function test_reset_password_mencabut_sesi_database_bila_driver_database(): void
    {
        if (config('session.driver') !== 'database') {
            $this->markTestIncomplete('WB-AUTH-010: revokasi sesi hanya dapat diverifikasi otomatis saat SESSION_DRIVER=database. Pastikan PasswordResetController::revokeSessions() menghapus baris sessions user.');
        }

        // Jika environment memakai database session, implementasi test ini perlu tabel sessions.
        $this->markTestIncomplete('WB-AUTH-010: driver database terdeteksi, tetapi setup tabel sessions test belum disiapkan di test ini; verifikasi manual/revisi test diperlukan tanpa mengubah kode aplikasi.');
    }

    public function test_wb_auth_011_permintaan_reset_keempat_dengan_key_sama_ditolak_throttle(): void
    {
        Mail::fake();

        $user = User::factory()->create([
            'email' => 'pembeli-limit@example.com',
        ]);

        $key = 'password-reset|pembeli|'.Str::lower($user->email).'|127.0.0.1';
        RateLimiter::clear($key);

        for ($i = 0; $i < 3; $i++) {
            $this->from('/lupa-password')
                ->post('/lupa-password', ['email' => $user->email])
                ->assertRedirect('/lupa-password')
                ->assertSessionHas('success');
        }

        $this->from('/lupa-password')
            ->post('/lupa-password', ['email' => $user->email])
            ->assertRedirect('/lupa-password')
            ->assertSessionHasErrors('email');
    }

    private function capturedToken(string $email): string
    {
        $token = null;

        Mail::assertSent(
            ResetPasswordLink::class,
            function (ResetPasswordLink $mail) use ($email, &$token): bool {
                if (! $mail->hasTo($email)) {
                    return false;
                }

                $token = $mail->token;

                return true;
            },
        );

        $this->assertIsString($token);

        return $token;
    }
}
