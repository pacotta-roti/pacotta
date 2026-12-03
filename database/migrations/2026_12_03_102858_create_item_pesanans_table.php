<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('item_pesanan', function (Blueprint $table) {
            $table->id('item_id');
            $table->unsignedBigInteger('pesanan_id');
            $table->unsignedBigInteger('menu_id');
            $table->integer('jumlah');
            $table->text('catatan_item')->nullable();
            $table->decimal('harga_satuan', 14, 2);
            $table->string('nama_menu_snapshot', 100);

            $table->foreign('pesanan_id')
                ->references('pesanan_id')
                ->on('pesanan')
                ->cascadeOnDelete();

            $table->foreign('menu_id')
                ->references('menu_id')
                ->on('menu');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('item_pesanan');
    }
};