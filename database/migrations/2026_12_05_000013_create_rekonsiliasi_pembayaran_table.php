<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rekonsiliasi_pembayaran', function (Blueprint $table): void {
            $table->id('rekonsiliasi_id');
            $table->foreignId('pesanan_id')
                ->constrained('pesanan', 'pesanan_id')
                ->restrictOnDelete();
            $table->foreignId('admin_id')
                ->constrained('users', 'id')
                ->restrictOnDelete();

            $table->enum('jenis_masalah', [
                'Terlambat',
                'Kurang',
                'Lebih',
                'Ganda',
                'Dana Masuk Sebelum Pembatalan',
            ]);
            $table->decimal('nominal_dana', 14, 2)->nullable();
            $table->string('referensi_transaksi', 150)->nullable();
            $table->enum('status_kasus', ['Terbuka', 'Selesai'])->default('Terbuka');
            $table->text('keputusan')->nullable();
            $table->decimal('nominal_refund', 14, 2)->nullable();
            $table->string('keterangan', 255)->nullable();
            $table->string('bukti_penyelesaian', 255)->nullable();
            $table->dateTime('diselesaikan_pada')->nullable();
            $table->timestamps();

            $table->index(['pesanan_id', 'status_kasus'], 'rekonsiliasi_order_status_index');
            $table->index('admin_id', 'rekonsiliasi_admin_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rekonsiliasi_pembayaran');
    }
};
