<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reset_password_token', function (Blueprint $table): void {
            // One active reset token per account, shared by the two portals but
            // scoped by the portal value.
            $table->foreignId('id_user')
                ->primary()
                ->constrained('users', 'id')
                ->cascadeOnDelete();
            $table->string('token_hash', 255);
            $table->dateTime('dibuat_pada');
            $table->dateTime('kedaluwarsa_pada');
            $table->enum('portal', ['admin', 'pembeli']);

            $table->index('kedaluwarsa_pada', 'reset_password_token_expiry_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reset_password_token');
    }
};
