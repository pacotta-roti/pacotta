<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pesanan', function (Blueprint $table): void {
            // Shopee Instant links carry long tracking parameters and can
            // exceed the old 255-character VARCHAR limit.
            $table->text('tautan_pengiriman')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('pesanan', function (Blueprint $table): void {
            $table->string('tautan_pengiriman', 255)->nullable()->change();
        });
    }
};
