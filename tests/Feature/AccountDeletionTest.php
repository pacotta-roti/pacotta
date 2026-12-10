<?php

namespace Tests\Feature;

use App\Models\Pesanan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AccountDeletionTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_tidak_dapat_menghapus_akun(): void
    {
        $this->delete('/akun')->assertRedirect(route('login'));
    }

    public function test_user_dapat_menghapus_akun_dengan_soft_delete_dan_logout_tanpa_menghapus_riwayat(): void
    {
        $user = User::factory()->create([
            'name' => 'Nama Pengguna',
            'email' => 'nama@example.com',
            'no_whatsapp' => '6281234567890',
            'password' => 'password',
            'aktif' => true,
        ]);
        $otherUser = User::factory()->create();
        $order = Pesanan::factory()->create([
            'pembeli_id' => $user->id,
            'nama_pembeli' => 'Nama Historis',
            'kontak_pembeli' => '6281234567890',
            'alamat_pengiriman' => 'Alamat Historis',
        ]);
        $orderColumns = [
            'nomor_pesanan',
            'nama_pembeli',
            'kontak_pembeli',
            'alamat_pengiriman',
        ];
        $originalOrder = $order->only($orderColumns);
        $originalPassword = $user->password;
        $originalEmailVerifiedAt = $user->email_verified_at?->toISOString();

        $this->createResetToken($user->id);
        $this->createResetToken($otherUser->id);

        $response = $this->actingAs($user)->delete('/akun', [
            'id' => $otherUser->id,
            'user_id' => $otherUser->id,
            'force' => true,
            'permanently' => true,
        ]);

        $response->assertRedirect(route('login'));
        $response->assertSessionHas('success', 'Akun berhasil dihapus.');
        $this->assertGuest();

        $user->refresh();
        $this->assertTrue($user->trashed());
        $this->assertNotNull($user->deleted_at);
        $this->assertSame('Nama Pengguna', $user->name);
        $this->assertSame('nama@example.com', $user->email);
        $this->assertSame('6281234567890', $user->no_whatsapp);
        $this->assertSame($originalPassword, $user->password);
        $this->assertSame($originalEmailVerifiedAt, $user->email_verified_at?->toISOString());
        $this->assertTrue($user->aktif);

        $this->assertFalse($otherUser->fresh()?->trashed() ?? true);
        $this->assertSame($originalOrder, $order->fresh()?->only($orderColumns));

        $this->assertDatabaseMissing('reset_password_token', [
            'id_user' => $user->id,
        ]);
        $this->assertDatabaseHas('reset_password_token', [
            'id_user' => $otherUser->id,
        ]);
    }

    public function test_penghapusan_akun_dapat_dipulihkan_karena_soft_delete(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->delete('/akun');

        $this->assertTrue($user->fresh()?->trashed() ?? false);

        $user->restore();
        $user->refresh();

        $this->assertFalse($user->trashed());
        $this->assertNull($user->deleted_at);
    }

    public function test_semua_session_pengguna_dicabut_jika_session_driver_database(): void
    {
        config(['session.driver' => 'database']);

        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $userSessionId = session()->getId();

        $this->insertSession($userSessionId, $user->id);
        $this->insertSession('user-session-lain', $user->id);
        $this->insertSession('session-pengguna-lain', $otherUser->id);

        $this->actingAs($user)->delete('/akun');

        $this->assertDatabaseMissing('sessions', [
            'id' => 'user-session-lain',
            'user_id' => $user->id,
        ]);
        $this->assertDatabaseMissing('sessions', [
            'id' => $userSessionId,
            'user_id' => $user->id,
        ]);
        $this->assertDatabaseHas('sessions', [
            'id' => 'session-pengguna-lain',
            'user_id' => $otherUser->id,
        ]);
    }

    private function createResetToken(int $userId): void
    {
        DB::table('reset_password_token')->insert([
            'id_user' => $userId,
            'token_hash' => hash('sha256', 'token-'.$userId),
            'dibuat_pada' => now()->toDateTimeString(),
            'kedaluwarsa_pada' => now()->addHour()->toDateTimeString(),
            'portal' => 'pembeli',
        ]);
    }

    private function insertSession(string $id, ?int $userId): void
    {
        DB::table('sessions')->insert([
            'id' => $id,
            'user_id' => $userId,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
            'payload' => '',
            'last_activity' => time(),
        ]);
    }
}
