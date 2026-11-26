<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes (Inertia.js)
|--------------------------------------------------------------------------
|
| Semua route di bawah ini menggunakan Inertia.js untuk rendering halaman
| React (TypeScript) melalui server-side routing Laravel.
|
| Data yang dikirim ke halaman bersifat dummy statis (belum terhubung
| database). Digunakan untuk verifikasi frontend terhadap desain ui-design.
*/

// ============================================================================
// Halaman Utama (Guest)
// Katalog sekarang berada di root path "/" (sebagai halaman utama customer)
// ============================================================================
Route::inertia('/', 'katalog')->name('katalog');

// ============================================================================
// Halaman Customer (Frontend Utama)
// ============================================================================
Route::inertia('/keranjang', 'keranjang')->name('keranjang');
Route::inertia('/pemesanan', 'pemesanan')->name('pemesanan');
Route::inertia('/lacak-pesanan', 'lacak-pesanan')->name('lacak-pesanan');

// ============================================================================
// Halaman Admin
// Semua route admin berada di bawah prefix /admin dan menggunakan layout AdminLayout.
// File halaman admin terletak di resources/js/pages/admin/
// ============================================================================
Route::prefix('admin')->name('admin.')->group(function () {

    // Dashboard admin — ringkasan statistik dan pesanan terbaru
    Route::inertia('/', 'admin/index')->name('index');

    // Daftar pesanan — manajemen semua pesanan masuk
    Route::inertia('/pesanan', 'admin/pesanan')->name('pesanan');

    // Kelola toko — pengaturan profil dan informasi toko
    Route::inertia('/toko', 'admin/kelola-toko')->name('toko');

});
