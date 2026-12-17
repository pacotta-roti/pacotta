<?php

namespace Tests\Feature;

use App\Models\Pesanan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AccountSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_tidak_dapat_mengakses_atau_mengubah_biodata(): void
    {
        $this->get('/akun/pengaturan')->assertRedirect(route('login'));

        $this->put('/akun/pengaturan', [
            'name' => 'Nama Baru',
            'email' => 'nama@example.com',
            'no_whatsapp' => '081234567890',
        ])->assertRedirect(route('login'));
    }

    public function test_pengaturan_akun_merender_halaman_untuk_user_aktif(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get('/akun/pengaturan')
            ->assertInertia(fn ($page) => $page
                ->component('akun/pengaturan')
                ->has('auth.user'));
    }

    public function test_user_dapat_memperbarui_biodata_sendiri_dengan_normalisasi(): void
    {
        $user = User::factory()->create([
            'name' => 'Nama Lama',
            'email' => 'lama@example.com',
            'no_whatsapp' => '6281234567890',
            'password' => 'password',
            'is_admin' => false,
            'aktif' => true,
        ]);
        $originalPassword = $user->password;
        $originalEmailVerifiedAt = $user->email_verified_at?->toISOString();

        $response = $this->actingAs($user)->put('/akun/pengaturan', [
            'name' => '  Nama Baru  ',
            'email' => '  Nama.Baru@Example.COM  ',
            'no_whatsapp' => '081234567890',
            // Field di luar scope tidak boleh ikut mass assignment.
            'id' => 9999,
            'is_admin' => true,
            'aktif' => false,
            'password' => 'password-malicious',
            'email_verified_at' => null,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success', 'Biodata berhasil diperbarui.');

        $user->refresh();

        $this->assertSame('Nama Baru', $user->name);
        $this->assertSame('nama.baru@example.com', $user->email);
        $this->assertSame('6281234567890', $user->no_whatsapp);
        $this->assertSame($originalPassword, $user->password);
        $this->assertSame($originalEmailVerifiedAt, $user->email_verified_at?->toISOString());
        $this->assertFalse($user->is_admin);
        $this->assertTrue($user->aktif);
        $this->assertNotSame(9999, $user->id);
        $this->assertTrue(Hash::check('password', $user->password));
    }

    public function test_user_dapat_menyimpan_emailnya_sendiri(): void
    {
        $user = User::factory()->create([
            'email' => 'nama@example.com',
        ]);

        $this->actingAs($user)->put('/akun/pengaturan', [
            'name' => $user->name,
            'email' => ' Nama@Example.COM ',
            'no_whatsapp' => $user->no_whatsapp,
        ])->assertSessionDoesntHaveErrors('email');
    }

    public function test_email_user_lain_tidak_boleh_dipakai(): void
    {
        $user = User::factory()->create();
        User::factory()->create(['email' => 'taken@example.com']);
        $originalName = $user->name;
        $originalEmail = $user->email;
        $originalPhone = $user->no_whatsapp;

        $this->actingAs($user)->put('/akun/pengaturan', [
            'name' => 'Nama Baru',
            'email' => 'taken@example.com',
            'no_whatsapp' => '6281234567890',
        ])->assertSessionHasErrors('email');

        $user->refresh();
        $this->assertSame($originalName, $user->name);
        $this->assertSame($originalEmail, $user->email);
        $this->assertSame($originalPhone, $user->no_whatsapp);
    }

    public function test_biodata_divalidasi(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->put('/akun/pengaturan', [
            'name' => '',
            'email' => '',
            'no_whatsapp' => '',
        ])->assertSessionHasErrors(['name', 'email', 'no_whatsapp']);

        $this->actingAs($user)->put('/akun/pengaturan', [
            'name' => str_repeat('a', 101),
            'email' => 'bukan-email',
            'no_whatsapp' => '12345',
        ])->assertSessionHasErrors(['name', 'email', 'no_whatsapp']);

        $this->actingAs($user)->put('/akun/pengaturan', [
            'name' => 'Nama',
            'email' => 'nama@example.com',
            'no_whatsapp' => '628123456789012345',
        ])->assertSessionHasErrors('no_whatsapp');
    }

    public function test_riwayat_pesanan_tidak_diubah_saat_biodata_diperbarui(): void
    {
        $user = User::factory()->create();
        $order = Pesanan::factory()->create([
            'pembeli_id' => $user->id,
            'nama_pembeli' => 'Nama Lama',
            'kontak_pembeli' => '6281234567890',
            'alamat_pengiriman' => 'Alamat historis',
        ]);
        $orderColumns = ['nomor_pesanan', 'nama_pembeli', 'kontak_pembeli', 'alamat_pengiriman'];
        $originalOrder = $order->only($orderColumns);

        $this->actingAs($user)->put('/akun/pengaturan', [
            'name' => 'Nama Baru',
            'email' => 'nama-baru@example.com',
            'no_whatsapp' => '081234567890',
        ]);

        $this->assertSame($originalOrder, $order->fresh()?->only($orderColumns));
    }

    public function test_hapus_akun_tidak_lagi_tersedia(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->delete('/akun')
            ->assertNotFound();

        $this->assertAuthenticatedAs($user);
        $this->assertDatabaseHas('users', ['id' => $user->id]);
    }
}
