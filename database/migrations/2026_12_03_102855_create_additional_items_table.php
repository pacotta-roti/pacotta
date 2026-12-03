<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('additional_item', function (Blueprint $table) {
            $table->id('additional_id');
            $table->enum('kode', ['...'])->unique();
            $table->string('nama_item', 100);
            $table->decimal('harga_default', 14, 2);
            $table->boolean('aktif')->default(true);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('additional_item');
    }
};