<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PaymentMethodSettingsSeeder extends Seeder
{
    public function run(): void
    {
        $paymentConfig = config('pacotta.payment_methods', []);
        $now = now();

        $definitions = [
            [
                'metode_bayar' => 'QRIS',
                'nama_tampilan' => 'QRIS',
                'values' => [
                    'qr_image_path' => $paymentConfig['qris_image_path'] ?? null,
                ],
                'is_configured' => filled($paymentConfig['qris_image_path'] ?? null),
            ],
            [
                'metode_bayar' => 'BCA_TRANSFER',
                'nama_tampilan' => 'Transfer Bank BCA',
                'values' => [
                    'nama_bank' => 'BCA',
                    'nama_pemilik_rekening' => $paymentConfig['bca_account_name'] ?? null,
                    'nomor_rekening' => $paymentConfig['bca_account_number'] ?? null,
                    'instruksi' => $paymentConfig['bca_instructions'] ?? null,
                ],
                'is_configured' => filled($paymentConfig['bca_account_name'] ?? null)
                    && filled($paymentConfig['bca_account_number'] ?? null),
            ],
        ];

        foreach ($definitions as $definition) {
            $existing = DB::table('payment_method_settings')
                ->where('metode_bayar', $definition['metode_bayar'])
                ->first();

            if ($existing === null) {
                DB::table('payment_method_settings')->insert(array_merge(
                    [
                        'metode_bayar' => $definition['metode_bayar'],
                        'nama_tampilan' => $definition['nama_tampilan'],
                        'qr_image_path' => null,
                        'nama_bank' => null,
                        'nama_pemilik_rekening' => null,
                        'nomor_rekening' => null,
                        'instruksi' => null,
                        'aktif' => $definition['is_configured'],
                        'dikelola_oleh' => null,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ],
                    $definition['values']
                ));

                continue;
            }

            // Fill only blank fields; never overwrite values entered by admin.
            $updates = [];

            foreach ($definition['values'] as $column => $value) {
                if (filled($value) && blank($existing->{$column} ?? null)) {
                    $updates[$column] = $value;
                }
            }

            // Activate a placeholder only when this run supplied configuration.
            if ($updates !== [] && ! (bool) $existing->aktif && $definition['is_configured']) {
                $updates['aktif'] = true;
            }

            if ($updates !== []) {
                $updates['updated_at'] = $now;

                DB::table('payment_method_settings')
                    ->where('id', $existing->id)
                    ->update($updates);
            }
        }
    }
}
