<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('item_pesanan', function (Blueprint $table): void {
            $table->id('item_id');
            $table->foreignId('pesanan_id')
                ->constrained('pesanan', 'pesanan_id')
                ->restrictOnDelete();
            $table->foreignId('menu_id')
                ->constrained('menu', 'menu_id')
                ->restrictOnDelete();

            $table->unsignedInteger('jumlah');
            $table->text('catatan_item')->nullable();
            $table->decimal('harga_satuan', 14, 2);
            $table->string('nama_menu_snapshot', 100);
            $table->timestamps();

            $table->index('pesanan_id', 'item_pesanan_pesanan_index');
            $table->index('menu_id', 'item_pesanan_menu_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('item_pesanan');
    }
};
