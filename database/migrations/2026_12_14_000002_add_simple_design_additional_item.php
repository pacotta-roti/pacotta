<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $exists = DB::table('additional_item')
            ->where('kode', 'SIMPLE_DESIGN')
            ->exists();

        if ($exists) {
            return;
        }

        $now = now();

        DB::table('additional_item')->insert([
            'kode' => 'SIMPLE_DESIGN',
            'nama_item' => 'Simple design',
            'deskripsi' => 'Simple design on cookie/fudgy, include text, ribbon, and gift card',
            'harga_default' => '6000.00',
            'aktif' => true,
            'created_at' => $now,
            'updated_at' => $now,
        ]);
    }

    public function down(): void
    {
        // Master data dipertahankan agar snapshot pesanan tidak rusak.
    }
};
