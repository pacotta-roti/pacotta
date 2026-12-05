<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            // Keep Laravel's conventional id/name/password columns. They map to
            // id_user/nama/password_hash in the SKPL terminology.
            $table->string('no_whatsapp', 20)->nullable()->after('email');
            $table->boolean('is_admin')->default(false)->after('no_whatsapp');
            $table->boolean('aktif')->default(true)->after('is_admin');
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropSoftDeletes();
            $table->dropColumn(['no_whatsapp', 'is_admin', 'aktif']);
        });
    }
};
