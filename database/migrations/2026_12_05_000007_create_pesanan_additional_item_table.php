<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pesanan_additional_item', function (Blueprint $table): void {
            $table->id('pesanan_additional_id');

            // Corrected from order-level to cake-line-level association.
            $table->foreignId('item_id')
                ->constrained('item_pesanan', 'item_id')
                ->restrictOnDelete();
            $table->foreignId('additional_id')
                ->constrained('additional_item', 'additional_id')
                ->restrictOnDelete();

            $table->string('nama_item_snapshot', 100);
            $table->unsignedInteger('jumlah');
            $table->decimal('harga_satuan_snapshot', 14, 2);
            $table->boolean('diedit_oleh_admin')->default(false);
            $table->dateTime('diedit_pada')->nullable();
            $table->timestamps();

            $table->unique(
                ['item_id', 'additional_id'],
                'pesanan_additional_item_line_additional_unique'
            );
            $table->index('item_id', 'pesanan_additional_item_item_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pesanan_additional_item');
    }
};
