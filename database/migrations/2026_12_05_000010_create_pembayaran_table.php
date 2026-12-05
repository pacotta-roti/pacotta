<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pembayaran', function (Blueprint $table): void {
            $table->id('pembayaran_id');
            $table->foreignId('pesanan_id')
                ->constrained('pesanan', 'pesanan_id')
                ->restrictOnDelete();

            $table->enum('metode_bayar', ['QRIS', 'BCA_TRANSFER']);
            $table->string('file_bukti', 255);

            // These are payment-validation states, not order statuses.
            $table->enum('status_validasi', [
                'Menunggu',
                'Valid',
                'Tidak Valid',
                'Kedaluwarsa',
            ])->default('Menunggu');

            $table->decimal('nominal_pembayaran', 14, 2)->nullable();
            $table->string('referensi_transaksi', 150)->nullable()->unique();
            $table->dateTime('diunggah_pada');
            $table->dateTime('divalidasi_pada')->nullable();
            $table->text('catatan_validasi')->nullable();
            $table->foreignId('admin_id')
                ->nullable()
                ->constrained('users', 'id')
                ->restrictOnDelete();

            // Snapshot of QRIS/BCA instructions shown to the buyer when the
            // payment was initiated, so later setting changes do not rewrite
            // the historical payment instructions.
            $table->json('detail_pembayaran_snapshot')->nullable();
            $table->timestamps();

            $table->index(['pesanan_id', 'status_validasi'], 'pembayaran_order_validation_index');
            $table->index('admin_id', 'pembayaran_admin_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pembayaran');
    }
};
