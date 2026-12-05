<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pesanan', function (Blueprint $table): void {
            $table->id('pesanan_id');
            $table->foreignId('pembeli_id')
                ->constrained('users', 'id')
                ->restrictOnDelete();

            $table->string('nomor_pesanan', 40)->unique();
            $table->string('nama_pembeli', 100);
            $table->string('kontak_pembeli', 20);

            $table->enum('metode_pengambilan', ['delivery', 'pick_up']);
            $table->text('alamat_pengiriman')->nullable();
            $table->date('tanggal_pelaksanaan');
            $table->text('catatan_custom')->nullable();

            // Delivery amount is snapshotted on the order. The optional link
            // supports the Shopee Instant hand-off shown in the UI/UX.
            $table->decimal('biaya_pengiriman', 14, 2)->default(0);
            $table->string('tautan_pengiriman', 255)->nullable();

            $table->decimal('total_harga', 14, 2)->default(0);

            // Keep order status as a string until the exact UI/UX status set is
            // finalized. Do not hard-code an enum from the older SKPL baseline.
            $table->string('status', 50)->default('Dibuat');
            $table->text('catatan_penolakan')->nullable();

            // IMPORTANT: this deadline is calculated and stored at order
            // creation, not only when an admin approves the order. This allows
            // untouched 'Dibuat' orders to be cancelled at H-1 19:00 WIB.
            $table->dateTime('batas_pembayaran_pada');
            $table->dateTime('konfirmasi_bayar_pada')->nullable();
            $table->dateTime('dibatalkan_pada')->nullable();
            $table->enum('dibatalkan_oleh', ['Pembeli', 'Sistem'])->nullable();
            $table->string('alasan_pembatalan', 255)->nullable();
            $table->dateTime('dibayar_pada')->nullable();

            $table->foreignId('admin_finalisasi_id')
                ->nullable()
                ->constrained('users', 'id')
                ->restrictOnDelete();
            $table->dateTime('difinalisasi_pada')->nullable();

            $table->timestamps();

            $table->index(['pembeli_id', 'status'], 'pesanan_pembeli_status_index');
            $table->index(['status', 'batas_pembayaran_pada'], 'pesanan_status_deadline_index');
            $table->index('tanggal_pelaksanaan', 'pesanan_tanggal_pelaksanaan_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pesanan');
    }
};
