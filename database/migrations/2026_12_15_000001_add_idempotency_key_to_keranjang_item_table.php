<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('keranjang_item', function (Blueprint $table): void {
            $table->string('idempotency_key', 64)
                ->nullable()
                ->after('menu_id');

            $table->unique(
                ['user_id', 'idempotency_key'],
                'keranjang_item_user_idempotency_unique',
            );
        });
    }

    public function down(): void
    {
        Schema::table('keranjang_item', function (Blueprint $table): void {
            $table->dropUnique('keranjang_item_user_idempotency_unique');
            $table->dropColumn('idempotency_key');
        });
    }
};
