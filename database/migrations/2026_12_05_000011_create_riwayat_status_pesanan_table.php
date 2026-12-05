<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('riwayat_status_pesanan', function (Blueprint $table): void {
            $table->id('riwayat_id');
            $table->foreignId('pesanan_id')
                ->constrained('pesanan', 'pesanan_id')
                ->restrictOnDelete();

            // String fields intentionally follow the UI/UX status vocabulary.
            $table->string('status_lama', 50)->nullable();
            $table->string('status_baru', 50);
            $table->enum('diubah_oleh', ['Pembeli', 'Admin', 'Sistem']);

            $table->foreignId('pembeli_id')
                ->nullable()
                ->constrained('users', 'id')
                ->restrictOnDelete();
            $table->foreignId('admin_id')
                ->nullable()
                ->constrained('users', 'id')
                ->restrictOnDelete();

            $table->string('keterangan', 255)->nullable();
            $table->dateTime('diubah_pada');

            $table->index(['pesanan_id', 'diubah_pada'], 'riwayat_status_order_time_index');
            $table->index('diubah_oleh', 'riwayat_status_actor_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('riwayat_status_pesanan');
    }
};
