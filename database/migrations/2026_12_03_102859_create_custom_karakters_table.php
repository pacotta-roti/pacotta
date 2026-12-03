<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('custom_karakter', function (Blueprint $table) {
            $table->id('custom_id');
            $table->unsignedBigInteger('item_id')->unique();
            $table->string('foto_referensi_path', 255)->nullable();
            $table->text('catatan')->nullable();
            $table->decimal('harga_final', 14, 2)->nullable();
            $table->unsignedBigInteger('admin_id')->nullable();
            $table->dateTime('ditetapkan_pada')->nullable();

            $table->foreign('item_id')
                ->references('item_id')
                ->on('item_pesanan')
                ->cascadeOnDelete();

            $table->foreign('admin_id')
                ->references('id_user')
                ->on('user')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('custom_karakter');
    }
};