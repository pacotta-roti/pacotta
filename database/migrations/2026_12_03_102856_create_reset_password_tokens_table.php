<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reset_password_token', function (Blueprint $table) {
            $table->unsignedBigInteger('id_user')->primary();
            $table->string('token_hash', 255);
            $table->dateTime('dibuat_pada');
            $table->dateTime('kedaluwarsa_pada');
            $table->enum('portal', ['...']);

            $table->foreign('id_user')
                ->references('id_user')
                ->on('user')
                ->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reset_password_token');
    }
};