<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_method_settings', function (Blueprint $table): void {
            $table->id();
            $table->enum('metode_bayar', ['QRIS', 'BCA_TRANSFER'])->unique();
            $table->string('nama_tampilan', 100);

            // QRIS uses qr_image_path. BCA uses the bank/account fields.
            // Actual merchant/account values must be supplied by the owner/admin.
            $table->string('qr_image_path', 255)->nullable();
            $table->string('nama_bank', 100)->nullable();
            $table->string('nama_pemilik_rekening', 150)->nullable();
            $table->string('nomor_rekening', 50)->nullable();
            $table->text('instruksi')->nullable();

            $table->boolean('aktif')->default(true);
            $table->foreignId('dikelola_oleh')
                ->nullable()
                ->constrained('users', 'id')
                ->restrictOnDelete();
            $table->timestamps();

            $table->index('aktif', 'payment_method_settings_active_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_method_settings');
    }
};
