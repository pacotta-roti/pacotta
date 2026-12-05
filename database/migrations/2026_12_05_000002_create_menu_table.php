<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('menu', function (Blueprint $table): void {
            $table->id('menu_id');
            $table->string('nama_menu', 100);
            $table->text('deskripsi')->nullable();
            $table->decimal('harga_dasar', 14, 2);
            $table->string('gambar_menu', 255)->nullable();
            $table->string('kategori', 50)->nullable();
            $table->boolean('tersedia')->default(true);
            $table->timestamps();
            // Menu CRUD uses recoverable deletion. Historical order lines retain
            // their snapshots and FK to this row.
            $table->softDeletes();

            $table->index(['tersedia', 'kategori'], 'menu_tersedia_kategori_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('menu');
    }
};
