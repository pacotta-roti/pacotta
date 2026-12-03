<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pesanan', function (Blueprint $table) {
            $table->id('pesanan_id');
            $table->unsignedBigInteger('pembeli_id');
            $table->string('nomor_pesanan', 40)->unique();
            $table->string('nama_pembeli', 100);
            $table->string('kontak_pembeli', 20);
            $table->enum('metode_pengambilan', ['...']);
            $table->text('alamat_pengiriman')->nullable();
            $table->time('jam_pelaksanaan')->nullable();
            $table->date('tanggal_pelaksanaan')->nullable();
            $table->text('catatan_custom')->nullable();
            $table->decimal('biaya_pengiriman', 14, 2)->default(0);
            $table->decimal('total_harga', 14, 2)->default(0);
            $table->enum('status', ['...']);
            $table->text('catatan_penolakan')->nullable();
            $table->dateTime('dibuat_pada')->nullable();
            $table->dateTime('diperbarui_pada')->nullable();
            $table->dateTime('diterima_pada')->nullable();
            $table->dateTime('batas_pembayaran_pada')->nullable();
            $table->dateTime('konfirmasi_bayar_pada')->nullable();
            $table->dateTime('dibatalkan_pada')->nullable();
            $table->enum('dibatalkan_oleh', ['...'])->nullable();
            $table->string('alasan_pembatalan', 255)->nullable();
            $table->dateTime('dibayar_pada')->nullable();
            $table->unsignedBigInteger('admin_finalisasi_id')->nullable();

            $table->foreign('pembeli_id')
                ->references('id_user')
                ->on('user');

            $table->foreign('admin_finalisasi_id')
                ->references('id_user')
                ->on('user')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pesanan');
    }
};