<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * @var array<string, array{old: string, new: string}>
     */
    private const RENAMES = [
        'LILIN' => ['old' => 'Lilin', 'new' => 'Rosegold candle'],
        'PISAU_KUE' => ['old' => 'Pisau kue', 'new' => 'Cake knife'],
        'KARTU_UCAPAN' => ['old' => 'Kartu ucapan', 'new' => 'Gift package'],
        'PAPER_BAG' => ['old' => 'Paper bag', 'new' => 'Paperbag'],
    ];

    public function up(): void
    {
        $now = now();

        foreach (self::RENAMES as $code => $names) {
            DB::table('additional_item')
                ->where('kode', $code)
                ->where('nama_item', $names['old'])
                ->update([
                    'nama_item' => $names['new'],
                    'updated_at' => $now,
                ]);
        }
    }

    public function down(): void
    {
        $now = now();

        foreach (self::RENAMES as $code => $names) {
            DB::table('additional_item')
                ->where('kode', $code)
                ->where('nama_item', $names['new'])
                ->update([
                    'nama_item' => $names['old'],
                    'updated_at' => $now,
                ]);
        }
    }
};
