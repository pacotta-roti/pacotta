<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pesanan', function (Blueprint $table): void {
            // Biaya manual dari admin untuk permintaan tambahan pembeli.
            $table->decimal('biaya_tambahan', 14, 2)
                ->default(0)
                ->after('biaya_pengiriman');
        });
    }

    public function down(): void
    {
        Schema::table('pesanan', function (Blueprint $table): void {
            $table->dropColumn('biaya_tambahan');
        });
    }
};
