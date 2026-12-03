<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pesanan_additional_item', function (Blueprint $table) {
            $table->id('pesanan_additional_id');
            $table->unsignedBigInteger('pesanan_id');
            $table->unsignedBigInteger('additional_id');
            $table->integer('jumlah');
            $table->string('nama_item_snapshot', 100);
            $table->decimal('harga_satuan_snapshot', 14, 2);
            $table->boolean('diedit_oleh_admin')->default(false);
            $table->dateTime('diedit_pada')->nullable();

            $table->foreign('pesanan_id')
                ->references('pesanan_id')
                ->on('pesanan')
                ->cascadeOnDelete();

            $table->foreign('additional_id')
                ->references('additional_id')
                ->on('additional_item');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pesanan_additional_item');
    }
};