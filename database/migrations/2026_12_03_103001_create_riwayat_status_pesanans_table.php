<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('riwayat_status_pesanan', function (Blueprint $table) {
            $table->id('riwayat_id');
            $table->unsignedBigInteger('pesanan_id');
            $table->enum('status_lama', ['...'])->nullable();
            $table->enum('status_baru', ['...']);
            $table->enum('diubah_oleh', ['...']);
            $table->unsignedBigInteger('pembeli_id')->nullable();
            $table->unsignedBigInteger('admin_id')->nullable();
            $table->string('keterangan', 255)->nullable();
            $table->dateTime('diubah_pada')->nullable();

            $table->foreign('pesanan_id')
                ->references('pesanan_id')
                ->on('pesanan')
                ->cascadeOnDelete();

            $table->foreign('pembeli_id')
                ->references('id_user')
                ->on('user')
                ->nullOnDelete();

            $table->foreign('admin_id')
                ->references('id_user')
                ->on('user')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('riwayat_status_pesanan');
    }
};