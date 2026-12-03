<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rekonsiliasi_pembayaran', function (Blueprint $table) {
            $table->id('rekonsiliasi_id');
            $table->unsignedBigInteger('pesanan_id');
            $table->unsignedBigInteger('admin_id')->nullable();
            $table->enum('jenis_masalah', ['...']);
            $table->decimal('nominal_dana', 14, 2);
            $table->string('referensi_transaksi', 150)->nullable();
            $table->enum('status_kasus', ['...']);
            $table->text('keputusan')->nullable();
            $table->decimal('nominal_refund', 14, 2)->nullable();
            $table->string('bukti_penyelesaian', 255)->nullable();
            $table->dateTime('dibuat_pada')->nullable();
            $table->dateTime('diselesaikan_pada')->nullable();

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
        Schema::dropIfExists('rekonsiliasi_pembayaran');
    }
};