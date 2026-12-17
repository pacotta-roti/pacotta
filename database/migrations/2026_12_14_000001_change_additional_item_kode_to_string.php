<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('additional_item', function (Blueprint $table): void {
            // `SIMPLE_DESIGN` is a new master type. Keep the column open for
            // future fixed types instead of maintaining a database enum.
            $table->string('kode', 30)->change();
        });
    }

    public function down(): void
    {
        // One-way compatibility change: existing rows may already use
        // `SIMPLE_DESIGN`, which the old enum would reject.
    }
};
