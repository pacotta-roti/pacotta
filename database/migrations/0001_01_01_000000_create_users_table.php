<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user', function (Blueprint $table) {
            $table->id('id_user');
            $table->string('email', 150)->unique();
            $table->string('password_hash', 255);
            $table->string('nama', 100);
            $table->string('no_whatsapp', 20);
            $table->boolean('is_admin')->default(false);
            $table->boolean('aktif')->default(true);
            $table->dateTime('created_at')->nullable();
            $table->dateTime('updated_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user');
    }
};