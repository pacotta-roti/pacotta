<?php

use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

// Customer routes
Route::inertia('/katalog', 'katalog')->name('katalog');
Route::inertia('/keranjang', 'keranjang')->name('keranjang');
Route::inertia('/pemesanan', 'pemesanan')->name('pemesanan');
Route::inertia('/lacak-pesanan', 'lacak-pesanan')->name('lacak-pesanan');

// Admin routes
Route::prefix('admin')->name('admin.')->group(function () {
    Route::inertia('/', 'admin/index')->name('index');
    Route::inertia('/pesanan', 'admin/pesanan')->name('pesanan');
    Route::inertia('/toko', 'admin/kelola-toko')->name('toko');
});
