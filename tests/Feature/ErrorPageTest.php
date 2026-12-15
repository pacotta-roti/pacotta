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
}
