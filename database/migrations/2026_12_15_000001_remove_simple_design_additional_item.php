<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $additional = DB::table('additional_item')
            ->where('kode', 'SIMPLE_DESIGN')
            ->first();

        if ($additional === null) {
            return;
        }

        $additionalId = $additional->additional_id;

        DB::table('menu_additional_item')
            ->where('additional_id', $additionalId)
            ->delete();

        DB::table('keranjang_item_additional_item')
            ->where('additional_id', $additionalId)
            ->delete();

        $referencedByOrder = DB::table('item_pesanan_additional_item')
            ->where('additional_id', $additionalId)
            ->exists();

        if ($referencedByOrder) {
            // Snapshot pesanan tidak boleh rusak; nonaktifkan master saja.
            DB::table('additional_item')
                ->where('additional_id', $additionalId)
                ->update([
                    'aktif' => false,
                    'updated_at' => now(),
                ]);

            return;
        }

        DB::table('additional_item')
            ->where('additional_id', $additionalId)
            ->delete();
    }

    public function down(): void
    {
        // Simple design dihapus permanen; data lama tidak dikembalikan.
    }
};
