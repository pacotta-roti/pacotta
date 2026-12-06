<?php

use App\Http\Controllers\Admin\AdminAuthController;
use App\Http\Controllers\Admin\DaftarPesananController;
use App\Http\Controllers\Admin\KelolaTokoController;
use App\Http\Controllers\Auth\CustomerAuthController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\MenuController;
use App\Http\Controllers\PesananController;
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

    Route::inertia('/lupa-password', 'auth/forgot-password', [
        'portal' => 'pembeli',
    ])->name('password.request');
    Route::post('/lupa-password', [PasswordResetController::class, 'sendCustomerLink'])
        ->name('password.email');
    Route::get('/reset-password/{token}', [
        PasswordResetController::class,
        'showCustomerReset',
    ])->name('password.reset');
    Route::post('/reset-password', [PasswordResetController::class, 'resetCustomer'])
        ->name('password.store');

    Route::inertia('/admin/login', 'admin/login')->name('admin.login');
    Route::post('/admin/login', [AdminAuthController::class, 'store'])
        ->name('admin.login.store');

    Route::inertia('/admin/lupa-password', 'auth/forgot-password', [
        'portal' => 'admin',
    ])->name('admin.password.request');
    Route::post('/admin/lupa-password', [PasswordResetController::class, 'sendAdminLink'])
        ->name('admin.password.email');
    Route::get('/admin/reset-password/{token}', [
        PasswordResetController::class,
        'showAdminReset',
    ])->name('admin.password.reset');
    Route::post('/admin/reset-password', [PasswordResetController::class, 'resetAdmin'])
        ->name('admin.password.store');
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

    Route::get('/pemesanan', [PesananController::class, 'create'])->name('pemesanan');
    Route::post('/pemesanan', [PesananController::class, 'store'])->name('pemesanan.store');
    Route::get('/lacak-pesanan', [PesananController::class, 'lacak'])->name('lacak-pesanan');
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

        // Kelola toko — pesanan masuk dengan status Dibuat yang perlu direview admin
        Route::get('/kelola-toko', [KelolaTokoController::class, 'index'])->name('kelola-toko');
        Route::post('/kelola-toko/{pesanan}/konfirmasi', [KelolaTokoController::class, 'konfirmasi'])->name('kelola-toko.konfirmasi');
        Route::post('/kelola-toko/{pesanan}/tolak', [KelolaTokoController::class, 'tolak'])->name('kelola-toko.tolak');

        // Daftar pesanan — pesanan yang sudah disetujui (status bukan Dibuat)
        Route::get('/daftar-pesanan', [DaftarPesananController::class, 'index'])->name('daftar-pesanan');
        Route::get('/daftar-pesanan/{pesanan}', [DaftarPesananController::class, 'show'])->name('daftar-pesanan.show');

        // Pengaturan toko — kelola profil, jam operasional, dan informasi toko

        // Kelola menu (CRUD)
        Route::get('/kelola-menu', [MenuController::class, 'index'])->name('kelola-menu');
        Route::post('/kelola-menu', [MenuController::class, 'store'])->name('kelola-menu.store');
        Route::get('/kelola-menu/{menu}', [MenuController::class, 'show'])->name('kelola-menu.show');
        Route::post('/kelola-menu/{menu}', [MenuController::class, 'update'])->name('kelola-menu.update');
        Route::patch('/kelola-menu/{menu}/toggle', [MenuController::class, 'toggleTersedia'])->name('kelola-menu.toggle');
        Route::delete('/kelola-menu/{menu}', [MenuController::class, 'destroy'])->name('kelola-menu.destroy');
    });
