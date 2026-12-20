<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class ErrorPageTest extends TestCase
{
    public function test_halaman_404_menampilkan_pesan_ramah(): void
    {
        $this->get('/halaman-yang-tidak-ada')
            ->assertNotFound()
            ->assertSee('Halaman tidak ditemukan')
            ->assertSee('Kembali ke beranda');
    }

    public function test_halaman_500_menampilkan_pesan_ramah_dan_tombol_coba_lagi(): void
    {
        config(['app.debug' => false]);
        Route::get('/qa-500', fn () => abort(500));

        $this->get('/qa-500')
            ->assertStatus(500)
            ->assertSee('Website sedang bermasalah')
            ->assertSee('Coba lagi');
    }

    public function test_halaman_503_menampilkan_pesan_perawatan(): void
    {
        config(['app.debug' => false]);
        Route::get('/qa-503', fn () => abort(503));

        $this->get('/qa-503')
            ->assertStatus(503)
            ->assertSee('Website sedang dalam perawatan')
            ->assertSee('Coba lagi');
    }

    public function test_wb_sys_002_api_atau_accept_json_merender_json_bukan_html(): void
    {
        config(['app.debug' => false]);
        Route::get('/api/qa-error', fn () => abort(500, 'Boom'));
        Route::get('/qa-error-json', fn () => abort(500, 'Boom'));

        $api = $this->getJson('/api/qa-error');
        $api->assertStatus(500);
        $this->assertStringContainsString('application/json', (string) $api->headers->get('content-type'));
        $api->assertJsonStructure(['message']);

        $json = $this->get('/qa-error-json', ['Accept' => 'application/json']);
        $json->assertStatus(500);
        $this->assertStringContainsString('application/json', (string) $json->headers->get('content-type'));
        $json->assertJsonStructure(['message']);
    }
}
