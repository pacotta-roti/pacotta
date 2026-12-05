<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('custom_karakter', function (Blueprint $table): void {
            $table->id('custom_id');
            $table->foreignId('item_id')->unique();
            $table->foreign('item_id')
                ->references('item_id')
                ->on('item_pesanan')
                ->restrictOnDelete();

            $table->string('foto_referensi_path', 255);
            $table->text('catatan')->nullable();
            $table->decimal('harga_final', 14, 2)->nullable();
            $table->foreignId('admin_id')
                ->nullable()
                ->constrained('users', 'id')
                ->restrictOnDelete();
            $table->dateTime('ditetapkan_pada')->nullable();
            $table->timestamps();

            $table->index('admin_id', 'custom_karakter_admin_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('custom_karakter');
    }
};
