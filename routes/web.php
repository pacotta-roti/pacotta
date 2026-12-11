<?php

use App\Http\Controllers\AccountSettingsController;
use App\Http\Controllers\Admin\AdminAuthController;
use App\Http\Controllers\Admin\CustomKarakterReferenceController;
use App\Http\Controllers\Admin\DaftarPesananController;
use App\Http\Controllers\Admin\KelolaTokoController;
use App\Http\Controllers\Admin\RekonsiliasiPembayaranController;
use App\Http\Controllers\Admin\ValidasiPembayaranController;
use App\Http\Controllers\Auth\CustomerAuthController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\BuktiPembayaranController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\CustomKarakterReferenceController as CustomerCustomKarakterReferenceController;
use App\Http\Controllers\MenuController;
use App\Http\Controllers\PembayaranController;
use App\Http\Controllers\PesananController;
use App\Http\Controllers\ProductImageController;
use App\Support\BatasPembayaran;
use App\Support\Waktu;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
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
    Route::get('/login', [CustomerAuthController::class, 'showLogin'])
        ->name('login');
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

if (app()->environment('testing')) {
    Route::post('/_e2e/time', function (Request $request): JsonResponse {
        $time = $request->input('time');

        if (is_string($time) && $time !== '') {
            Cache::put('e2e.now', $time, 3600);
        } else {
            Cache::forget('e2e.now');
        }

        return response()->json([
            'now' => Waktu::sekarang()->toIso8601String(),
            'now_jakarta' => Waktu::sekarang()
                ->setTimezone(BatasPembayaran::ZONA_WAKTU)
                ->toIso8601String(),
        ]);
    })->withoutMiddleware(ValidateCsrfToken::class);

    Route::post('/_e2e/run-expiry-scheduler', function (): JsonResponse {
        Artisan::call('pembayaran:batalkan-kedaluwarsa');

        return response()->json([
            'output' => Artisan::output(),
        ]);
    })->withoutMiddleware(ValidateCsrfToken::class);
}

// Fitur yang membutuhkan akun pembeli aktif.
Route::middleware(['auth', 'active'])->group(function (): void {
    Route::get('/keranjang', [CartController::class, 'page'])
        ->name('keranjang');

    Route::post('/keranjang/items', [CartController::class, 'store'])
        ->name('keranjang.items.store');
    Route::patch('/keranjang/selected-all', [CartController::class, 'setAllSelected'])
        ->name('keranjang.selected-all');
    Route::get('/keranjang/items/{keranjang_item}/reference', [CartController::class, 'showReference'])
        ->name('keranjang.items.reference');
    Route::post('/keranjang/items/{keranjang_item}/reference', [CartController::class, 'updateReference'])
        ->name('keranjang.items.reference.update');
    Route::delete('/keranjang/items/{keranjang_item}/reference', [CartController::class, 'destroyReference'])
        ->name('keranjang.items.reference.destroy');
    Route::patch('/keranjang/items/{keranjang_item}', [CartController::class, 'update'])
        ->name('keranjang.items.update');
    Route::get('/keranjang/items/{keranjang_item}/referensi', [CartController::class, 'reference'])
        ->name('keranjang.items.referensi');
    Route::delete('/keranjang/items', [CartController::class, 'destroyAll'])
        ->name('keranjang.items.destroy-all');
    Route::delete('/keranjang/items/{keranjang_item}', [CartController::class, 'destroy'])
        ->name('keranjang.items.destroy');

    Route::post('/logout', [CustomerAuthController::class, 'destroy'])
        ->name('logout');
    Route::get('/akun/pengaturan', [AccountSettingsController::class, 'edit'])
        ->name('akun.pengaturan');
    Route::put('/akun/pengaturan', [AccountSettingsController::class, 'update'])
        ->name('akun.pengaturan.update');
    Route::put('/akun/password', [CustomerAuthController::class, 'updatePassword'])
        ->name('password.change');
    Route::delete('/akun', [AccountSettingsController::class, 'destroyAccount'])
        ->name('akun.destroy');

    Route::get('/pemesanan', [PesananController::class, 'create'])->name('pemesanan');
    Route::post('/pemesanan', [PesananController::class, 'store'])->name('pemesanan.store');
    Route::get('/lacak-pesanan', [PesananController::class, 'lacak'])->name('lacak-pesanan');

    // Foto referensi custom karakter milik pesanan pembeli yang sedang login.
    Route::get('/custom-karakter/{custom_karakter}/foto', [
        CustomerCustomKarakterReferenceController::class,
        'show',
    ])->name('custom-karakter.foto');

    /*
    | Pembayaran manual (SKPL FR-13, FR-14, FR-17, FR-18, FR-27).
    | Semua aksi memerlukan pemilik pesanan yang sedang login.
    */
    Route::get('/pembayaran/{pesanan}', [PembayaranController::class, 'show'])
        ->middleware('batas-pembayaran')
        ->name('pembayaran.show');
    Route::post('/pembayaran/{pesanan}/konfirmasi', [PembayaranController::class, 'konfirmasi'])
        ->name('pembayaran.konfirmasi');
    Route::post('/pembayaran/{pesanan}/bukti', [PembayaranController::class, 'unggahBukti'])
        ->name('pembayaran.bukti.store');
    Route::post('/pembayaran/{pesanan}/bukti-ulang', [PembayaranController::class, 'unggahUlang'])
        ->name('pembayaran.bukti.ulang');
    Route::post('/pembayaran/{pesanan}/batal', [PembayaranController::class, 'batalkan'])
        ->name('pembayaran.batal');
    Route::get('/pembayaran/{pesanan}/bukti/{pembayaran}', [BuktiPembayaranController::class, 'show'])
        ->name('pembayaran.bukti.show');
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
        Route::get('/custom-karakter/{custom_karakter}/foto', [
            CustomKarakterReferenceController::class,
            'show',
        ])->name('custom-karakter.foto');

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
        Route::post('/daftar-pesanan/{pesanan}/kirim', [DaftarPesananController::class, 'kirim'])->name('daftar-pesanan.kirim');
        Route::post('/daftar-pesanan/{pesanan}/selesai', [DaftarPesananController::class, 'selesai'])->name('daftar-pesanan.selesai');

        // Pembayaran — validasi dana manual (FR-15, FR-16) dan rekonsiliasi (FR-35)
        Route::post('/pembayaran/{pembayaran}/validasi', [ValidasiPembayaranController::class, 'validasi'])
            ->name('pembayaran.validasi');
        Route::post('/pembayaran/{pembayaran}/tolak', [ValidasiPembayaranController::class, 'tolak'])
            ->name('pembayaran.tolak');
        Route::get('/pembayaran/{pembayaran}/bukti', [BuktiPembayaranController::class, 'showAdmin'])
            ->name('pembayaran.bukti');
        Route::post('/rekonsiliasi', [RekonsiliasiPembayaranController::class, 'store'])
            ->name('rekonsiliasi.store');
        Route::patch('/rekonsiliasi/{rekonsiliasi}/selesai', [RekonsiliasiPembayaranController::class, 'selesaikan'])
            ->name('rekonsiliasi.selesai');
        Route::get('/rekonsiliasi/{rekonsiliasi}/bukti', [RekonsiliasiPembayaranController::class, 'buktiPenyelesaian'])
            ->name('rekonsiliasi.bukti');

        // Pengaturan toko — kelola profil, jam operasional, dan informasi toko

        // Kelola menu (CRUD)
        Route::get('/kelola-menu', [MenuController::class, 'index'])->name('kelola-menu');
        Route::post('/kelola-menu', [MenuController::class, 'store'])->name('kelola-menu.store');
        Route::get('/kelola-menu/{menu}', [MenuController::class, 'show'])->name('kelola-menu.show');
        Route::post('/kelola-menu/{menu}', [MenuController::class, 'update'])->name('kelola-menu.update');
        Route::patch('/kelola-menu/{menu}/toggle', [MenuController::class, 'toggleTersedia'])->name('kelola-menu.toggle');
        Route::delete('/kelola-menu/{menu}', [MenuController::class, 'destroy'])->name('kelola-menu.destroy');
    });
