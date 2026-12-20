<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InactiveSessionMiddlewareTest extends TestCase
{
    use RefreshDatabase;

    public function test_sesi_user_aktif_yang_dinonaktifkan_diportal_pembeli_diinvalidate_dan_diarahkan_ke_login(): void
    {
        $user = User::factory()->create(['aktif' => true]);

        $this->actingAs($user)
            ->get(route('akun.pengaturan'))
            ->assertOk();

        $user->update(['aktif' => false]);

        $this->actingAs($user)
            ->get(route('akun.pengaturan'))
            ->assertRedirect(route('login'))
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_sesi_admin_aktif_yang_dinonaktifkan_diportal_admin_diinvalidate_dan_diarahkan_ke_login_admin(): void
    {
        $admin = User::factory()->admin()->create(['aktif' => true]);

        $this->actingAs($admin)
            ->get(route('admin.kelola-toko'))
            ->assertOk();

        $admin->update(['aktif' => false]);

        $this->actingAs($admin)
            ->get(route('admin.kelola-toko'))
            ->assertRedirect(route('admin.login'))
            ->assertSessionHasErrors('email');

        $this->assertGuest();
    }
}
