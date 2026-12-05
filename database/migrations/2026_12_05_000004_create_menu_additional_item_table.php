<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('menu_additional_item', function (Blueprint $table): void {
            $table->id('menu_additional_item_id');
            $table->foreignId('menu_id')
                ->constrained('menu', 'menu_id')
                ->restrictOnDelete();
            $table->foreignId('additional_id')
                ->constrained('additional_item', 'additional_id')
                ->restrictOnDelete();
            $table->timestamps();

            $table->unique(
                ['menu_id', 'additional_id'],
                'menu_additional_item_menu_additional_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('menu_additional_item');
    }
};
