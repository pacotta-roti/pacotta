<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('custom_karakter', function (Blueprint $table): void {
            // `foto_referensi_path` optional di OrderRequest; kitchen note /
            // custom karakter tanpa referensi tidak boleh membuat order gagal.
            $table->string('foto_referensi_path', 255)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('custom_karakter', function (Blueprint $table): void {
            $table->string('foto_referensi_path', 255)->nullable(false)->change();
        });
    }
};
