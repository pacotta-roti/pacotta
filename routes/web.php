<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes (Inertia.js)
|--------------------------------------------------------------------------
|
| File ini mendaftarkan seluruh route web yang dirender menggunakan
| Inertia.js ke halaman React (TypeScript) di direktori `resources/js/pages/`.
|
| Catatan:
| Saat ini seluruh route masih menggunakan `Route::inertia()` dengan data
| statis (dummy) untuk keperluan verifikasi UI. Nantinya route ini dapat
| dihubungkan ke Controller dan ditambahkan middleware autentikasi.
|
*/

/*
|--------------------------------------------------------------------------
| Autentikasi (Guest)
|--------------------------------------------------------------------------
| Halaman terkait akses akun pengguna (login, registrasi, dan pemulihan sandi).
| Direktori halaman: resources/js/pages/auth/
*/
Route::inertia('/login', 'auth/login')->name('login');
Route::inertia('/register', 'auth/register')->name('register');
Route::inertia('/lupa-password', 'auth/forgot-password')->name('password.request');
Route::inertia('/reset-password', 'auth/reset-password')->name('password.reset');

/*
|--------------------------------------------------------------------------
| Storefront & Alur Belanja Customer
|--------------------------------------------------------------------------
| Halaman utama yang diakses oleh pelanggan untuk melihat produk hingga
| melacak status pesanan.
*/
Route::inertia('/', 'katalog')->name('katalog');                  // Halaman utama (katalog produk)
Route::inertia('/keranjang', 'keranjang')->name('keranjang');     // Daftar item di keranjang belanja
Route::inertia('/pemesanan', 'pemesanan')->name('pemesanan');     // Form checkout & konfirmasi pesanan
Route::inertia('/lacak-pesanan', 'lacak-pesanan')->name('lacak-pesanan'); // Pelacakan status pesanan

/*
|--------------------------------------------------------------------------
| Panel Admin
|--------------------------------------------------------------------------
| Seluruh halaman manajemen toko menggunakan prefix URL `/admin`, prefix
| nama route `admin.`, dan layout `AdminLayout`.
| Direktori halaman: resources/js/pages/admin/
*/
Route::prefix('admin')
    ->name('admin.')
    ->group(function () {
        // Login khusus admin
        Route::inertia('/login', 'admin/login')->name('login');
        // Dashboard utama — ringkasan statistik dan daftar pesanan terbaru
        Route::inertia('/', 'admin/index')->name('index');

        // Manajemen pesanan — daftar dan pengelolaan seluruh pesanan masuk
        Route::inertia('/pesanan', 'admin/pesanan')->name('pesanan');

        // Pengaturan toko — kelola profil, jam operasional, dan informasi toko
        Route::inertia('/toko', 'admin/kelola-toko')->name('toko');
    });