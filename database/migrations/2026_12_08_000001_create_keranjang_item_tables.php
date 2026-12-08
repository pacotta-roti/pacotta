<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('keranjang_item', function (Blueprint $table): void {
            $table->id('keranjang_item_id');
            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();
            $table->foreignId('menu_id')
                ->constrained('menu', 'menu_id')
                ->restrictOnDelete();
            $table->unsignedInteger('jumlah')->default(1);
            $table->boolean('dicentang')->default(true);
            $table->text('catatan_item')->nullable();
            $table->timestamps();

            $table->index(
                ['user_id', 'dicentang'],
                'keranjang_item_user_dicentang_index'
            );
            $table->index(
                ['user_id', 'menu_id'],
                'keranjang_item_user_menu_index'
            );
        });

        Schema::create('keranjang_item_additional_item', function (Blueprint $table): void {
            $table->id('keranjang_item_additional_id');
            $table->foreignId('keranjang_item_id')
                ->constrained('keranjang_item', 'keranjang_item_id')
                ->cascadeOnDelete();
            $table->foreignId('additional_id')
                ->constrained('additional_item', 'additional_id')
                ->restrictOnDelete();
            $table->timestamps();

            $table->unique(
                ['keranjang_item_id', 'additional_id'],
                'keranjang_item_additional_item_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('keranjang_item_additional_item');
        Schema::dropIfExists('keranjang_item');
    }
};
