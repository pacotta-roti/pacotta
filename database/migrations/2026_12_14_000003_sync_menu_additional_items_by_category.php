<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Salinan aturan kategori untuk migrasi historis.
     *
     * Sengaja tidak memakai service agar perilaku migrasi tidak berubah
     * ketika aturan di aplikasi diperbarui.
     *
     * @var array<string, list<string>>
     */
    private const CATEGORY_KODES = [
        'BBC Cake' => ['LILIN', 'PISAU_KUE', 'PAPER_BAG'],
        'Basque Burnt Cheesecake' => ['LILIN', 'PISAU_KUE', 'KARTU_UCAPAN', 'PAPER_BAG'],
        'Cookie Cake' => ['LILIN', 'PISAU_KUE', 'PAPER_BAG'],
        'Cookies' => ['LILIN', 'PISAU_KUE', 'KARTU_UCAPAN', 'PAPER_BAG', 'SIMPLE_DESIGN'],
        'Fudgy Brownies' => ['LILIN', 'PISAU_KUE', 'KARTU_UCAPAN', 'PAPER_BAG', 'SIMPLE_DESIGN'],
        'Fudgy Cake' => ['LILIN', 'PISAU_KUE', 'PAPER_BAG'],
    ];

    /**
     * @var list<string>
     */
    private const ALL_KODES = [
        'LILIN',
        'PISAU_KUE',
        'KARTU_UCAPAN',
        'PAPER_BAG',
        'SIMPLE_DESIGN',
    ];

    public function up(): void
    {
        $now = now();

        /** @var array<string, int> $additionalIdsByKode */
        $additionalIdsByKode = DB::table('additional_item')
            ->whereIn('kode', self::ALL_KODES)
            ->pluck('additional_id', 'kode')
            ->map(fn ($id): int => (int) $id)
            ->all();

        foreach (DB::table('menu')->get(['menu_id', 'kategori']) as $menu) {
            $kategori = $menu->kategori === null
                ? ''
                : trim((string) $menu->kategori);

            $eligibleIds = [];

            foreach (self::CATEGORY_KODES[$kategori] ?? self::ALL_KODES as $kode) {
                if (isset($additionalIdsByKode[$kode])) {
                    $eligibleIds[] = $additionalIdsByKode[$kode];
                }
            }

            DB::table('menu_additional_item')
                ->where('menu_id', $menu->menu_id)
                ->delete();

            if ($eligibleIds === []) {
                continue;
            }

            DB::table('menu_additional_item')->insert(
                array_map(
                    fn (int $additionalId): array => [
                        'menu_id' => $menu->menu_id,
                        'additional_id' => $additionalId,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ],
                    $eligibleIds,
                )
            );
        }

        /*
         * Keranjang aktif bisa berisi additional yang kini tidak eligible.
         * Hapus agar pembeli tidak terjebak item yang tak bisa di-uncheck;
         * snapshot additional pada pesanan lama tidak disentuh.
         */
        DB::delete(
            'DELETE FROM keranjang_item_additional_item
             WHERE NOT EXISTS (
                 SELECT 1
                 FROM keranjang_item
                 INNER JOIN menu_additional_item
                     ON menu_additional_item.menu_id = keranjang_item.menu_id
                     AND menu_additional_item.additional_id = keranjang_item_additional_item.additional_id
                 WHERE keranjang_item.keranjang_item_id = keranjang_item_additional_item.keranjang_item_id
             )'
        );
    }

    public function down(): void
    {
        // Sinkronisasi satu arah; relasi pivot lama tidak dikembalikan.
    }
};
