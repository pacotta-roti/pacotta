<?php
use App\Http\Controllers\MenuController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\ProductImageController;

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