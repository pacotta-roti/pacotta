<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('menu', function (Blueprint $table) {
            $table->id('menu_id');
            $table->string('nama_menu', 100);
            $table->text('deskripsi')->nullable();
            $table->decimal('harga_dasar', 14, 2);
            $table->string('gambar_menu', 255)->nullable();
            $table->string('kategori', 50);
            $table->boolean('tersedia')->default(true);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('menu');
    }
};