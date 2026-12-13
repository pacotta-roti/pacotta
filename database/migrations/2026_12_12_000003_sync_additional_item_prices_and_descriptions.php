<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Harga dan deskripsi additional item yang sudah dikonfirmasi toko.
     *
     * @var array<string, array{harga: string, deskripsi: string}>
     */
    private const ITEMS = [
        'LILIN' => [
            'harga' => '2500.00',
            'deskripsi' => '1pc rosegold swirld candle',
        ],
        'PISAU_KUE' => [
            'harga' => '3000.00',
            'deskripsi' => '1pc knife and 2 mini candles',
        ],
        'KARTU_UCAPAN' => [
            'harga' => '15000.00',
            'deskripsi' => 'Include transparent box 20x20 cm, 2 mini candles, ribbon, and gift card',
        ],
        'PAPER_BAG' => [
            'harga' => '2000.00',
            'deskripsi' => '1pc mini paperbag',
        ],
    ];

    public function up(): void
    {
        $now = now();

        foreach (self::ITEMS as $kode => $item) {
            $existing = DB::table('additional_item')
                ->where('kode', $kode)
                ->first();

            if ($existing === null) {
                continue;
            }

            $deskripsi = $existing->deskripsi;

            DB::table('additional_item')
                ->where('additional_id', $existing->additional_id)
                ->update([
                    'harga_default' => $item['harga'],
                    // Jangan menimpa deskripsi yang sudah diubah manual.
                    'deskripsi' => is_string($deskripsi) && $deskripsi !== ''
                        ? $deskripsi
                        : $item['deskripsi'],
                    'updated_at' => $now,
                ]);
        }
    }

    public function down(): void
    {
        // Migrasi data: harga/deskripsi lama tidak dikembalikan.
    }
};
