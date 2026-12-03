<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pembayaran', function (Blueprint $table) {
            $table->id('pembayaran_id');
            $table->unsignedBigInteger('pesanan_id');
            $table->string('metode_bayar', 50);
            $table->string('file_bukti', 255)->nullable();
            $table->enum('status_validasi', ['...']);
            $table->decimal('nominal_pembayaran', 14, 2);
            $table->string('referensi_transaksi', 150)->nullable()->unique();
            $table->dateTime('diunggah_pada')->nullable();
            $table->dateTime('divalidasi_pada')->nullable();
            $table->text('catatan_validasi')->nullable();
            $table->unsignedBigInteger('admin_id')->nullable();

            $table->foreign('pesanan_id')
                ->references('pesanan_id')
                ->on('pesanan')
                ->cascadeOnDelete();

            $table->foreign('admin_id')
                ->references('id_user')
                ->on('user')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pembayaran');
    }
};