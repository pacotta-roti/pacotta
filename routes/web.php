<?php

use App\Http\Controllers\Admin\AdminAuthController;
use App\Http\Controllers\Auth\CustomerAuthController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\MenuController;
use App\Http\Controllers\ProductImageController;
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
Route::middleware('guest')->group(function (): void {
    Route::inertia('/login', 'auth/login')->name('login');
    Route::post('/login', [CustomerAuthController::class, 'store'])
        ->name('login.store');

    Route::inertia('/register', 'auth/register')->name('register');
    Route::post('/register', [CustomerAuthController::class, 'register'])
        ->name('register.store');

    Route::inertia('/lupa-password', 'auth/forgot-password')
        ->name('password.request');
    Route::inertia('/reset-password', 'auth/reset-password')
        ->name('password.reset');

    Route::inertia('/admin/login', 'admin/login')->name('admin.login');
    Route::post('/admin/login', [AdminAuthController::class, 'store'])
        ->name('admin.login.store');
});

/*
|--------------------------------------------------------------------------
| Storefront & Alur Belanja Customer
|--------------------------------------------------------------------------
| Halaman utama yang diakses oleh pelanggan untuk melihat produk hingga
| melacak status pesanan.
*/

// Product images
Route::get('/product-images/{filename}', [
    ProductImageController::class,
    'show',
])
    ->where('filename', '[A-Za-z0-9_-]+\.(?:png|jpe?g)')
    ->name('product-images.show');

// Storefront
Route::get('/', [CatalogController::class, 'index'])
    ->name('katalog');
Route::inertia('/keranjang', 'keranjang')->name('keranjang');

// Fitur yang membutuhkan akun pembeli aktif.
Route::middleware(['auth', 'active'])->group(function (): void {
    Route::post('/logout', [CustomerAuthController::class, 'destroy'])
        ->name('logout');
    Route::put('/akun/password', [CustomerAuthController::class, 'updatePassword'])
        ->name('password.change');

    Route::inertia('/pemesanan', 'pemesanan')->name('pemesanan');
    Route::inertia('/lacak-pesanan', 'lacak-pesanan')->name('lacak-pesanan');
});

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
    ->middleware(['active', 'admin'])
    ->group(function () {
        Route::post('/logout', [AdminAuthController::class, 'destroy'])
            ->name('logout');
        Route::put('/password', [AdminAuthController::class, 'updatePassword'])
            ->name('password.change');

        // Alihkan ke halaman kelola toko (default)
        Route::get('/', fn () => to_route('admin.kelola-toko'));

        // Manajemen pesanan — daftar dan pengelolaan seluruh pesanan masuk
        Route::inertia('/daftar-pesanan', 'admin/daftar-pesanan')->name('daftar-pesanan');

        // Pengaturan toko — kelola profil, jam operasional, dan informasi toko
        Route::inertia('/kelola-toko', 'admin/kelola-toko')->name('kelola-toko');

        // Kelola menu (CRUD)
        Route::get('/kelola-menu', [MenuController::class, 'index'])->name('kelola-menu');
        Route::post('/kelola-menu', [MenuController::class, 'store'])->name('kelola-menu.store');
        Route::get('/kelola-menu/{menu}', [MenuController::class, 'show'])->name('kelola-menu.show');
        Route::post('/kelola-menu/{menu}', [MenuController::class, 'update'])->name('kelola-menu.update');
        Route::patch('/kelola-menu/{menu}/toggle', [MenuController::class, 'toggleTersedia'])->name('kelola-menu.toggle');
        Route::delete('/kelola-menu/{menu}', [MenuController::class, 'destroy'])->name('kelola-menu.destroy');
    });
