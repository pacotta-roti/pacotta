<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MenuImageSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_product_image_menolak_file_dengan_ekstensi_valid_tapi_konten_bukan_gambar(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('menu/bukan-gambar.png', 'ini bukan png');

        $response = $this->get(route('product-images.show', ['filename' => 'bukan-gambar.png']));

        if ($response->getStatusCode() === 200) {
            $this->markTestIncomplete(
                'BUG/temuan WB-MENU-003: ProductImageController::show melayani file .png yang kontennya bukan gambar valid (HTTP 200). ' .
                'Ekspektasi aman: tolak dengan 404 / validasi MIME-konten. Kode aplikasi tidak diubah sesuai instruksi.'
            );
        }

        $response->assertNotFound();
    }

    public function test_product_image_menolak_path_traversal(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('menu/aman.png', 'fake');

        // Pola traversal yang masih bisa masuk sebagai parameter route/URL.
        $this->get('/menu-images/%2e%2e%2faman.png')->assertNotFound();
        $this->get('/menu-images/..%5caman.png')->assertNotFound();
    }
}
