<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminWhatsappNumberTest extends TestCase
{
    use RefreshDatabase;

    public function test_pemesanan_receives_admin_whatsapp_number_from_configuration_normalized_for_whatsapp(): void
    {
        config()->set('services.whatsapp.admin_number', '0831-1491-3231');

        $user = User::factory()->create();

        $response = $this->actingAs($user)->get(route('pemesanan'));

        $response->assertOk();
        $response->assertInertia(
            fn ($page) => $page
                ->component('pemesanan')
                ->where('adminWhatsappNumber', '6283114913231')
        );
    }
}
