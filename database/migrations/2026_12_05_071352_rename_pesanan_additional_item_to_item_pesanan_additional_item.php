<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::rename(
            'pesanan_additional_item',
            'item_pesanan_additional_item'
        );

        Schema::table('item_pesanan_additional_item', function (Blueprint $table): void {
            $table->renameColumn(
                'pesanan_additional_id',
                'item_pesanan_additional_id'
            );
        });
    }

    public function down(): void
    {
        Schema::table('item_pesanan_additional_item', function (Blueprint $table): void {
            $table->renameColumn(
                'item_pesanan_additional_id',
                'pesanan_additional_id'
            );
        });

        Schema::rename(
            'item_pesanan_additional_item',
            'pesanan_additional_item'
        );
    }
};
