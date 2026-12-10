<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class AdditionalItemSeeder extends Seeder
{
    /**
     * Master items agreed for Pacotta.
     *
     * @var array<string, string>
     */
    private const ITEMS = [
        'LILIN' => 'Rosegold candle',
        'PISAU_KUE' => 'Cake knife',
        'KARTU_UCAPAN' => 'Gift package',
        'PAPER_BAG' => 'Paperbag',
    ];

    public function run(): void
    {
        foreach (self::ITEMS as $code => $name) {
            $configuredPrice = config("pacotta.additional_item_prices.{$code}");
            $hasConfiguredPrice = $configuredPrice !== null && $configuredPrice !== '';

            if (
                $hasConfiguredPrice
                && (! is_numeric($configuredPrice) || (float) $configuredPrice < 0)
            ) {
                throw new InvalidArgumentException(
                    "Harga additional item {$code} harus berupa angka >= 0."
                );
            }

            $price = $hasConfiguredPrice
                ? number_format((float) $configuredPrice, 2, '.', '')
                : '0.00';

            $now = now();
            $existing = DB::table('additional_item')
                ->where('kode', $code)
                ->first();

            if ($existing === null) {
                DB::table('additional_item')->insert([
                    'kode' => $code,
                    'nama_item' => $name,
                    'harga_default' => $price,
                    // Missing price is not the same as a free item.
                    'aktif' => $hasConfiguredPrice,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);

                continue;
            }

            /*
             * Upgrade only an inactive zero-price placeholder created by
             * this seeder. Never overwrite a shop-managed price or activation.
             */
            if (
                $hasConfiguredPrice
                && ! (bool) $existing->aktif
                && (float) $existing->harga_default === 0.0
            ) {
                DB::table('additional_item')
                    ->where('additional_id', $existing->additional_id)
                    ->update([
                        'harga_default' => $price,
                        'aktif' => true,
                        'updated_at' => $now,
                    ]);
            }
        }
    }
}
