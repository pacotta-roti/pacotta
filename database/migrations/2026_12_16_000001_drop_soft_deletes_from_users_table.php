<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Akun yang sebelumnya "dihapus" (soft delete) tidak boleh bisa login
        // kembali setelah kolom deleted_at dihapus.
        DB::table('users')
            ->whereNotNull('deleted_at')
            ->update(['aktif' => false]);

        Schema::table('users', function (Blueprint $table): void {
            $table->dropSoftDeletes();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->softDeletes();
        });
    }
};
