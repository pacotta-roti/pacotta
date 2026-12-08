<?php

use Carbon\CarbonImmutable;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Convert legacy Asia/Jakarta wall-clock timestamps to UTC.
 *
 * IMPORTANT FOR OPERATORS:
 * Run only after verifying each existing value is currently WIB wall-clock,
 * not UTC. Mixed UTC/WIB legacy rows must be classified + repaired separately.
 * Nulls are preserved. `tanggal_pelaksanaan` is date-only and is not converted.
 */
return new class extends Migration
{
    /** @var list<array{table: string, column: string, key: string}> */
    private array $columns = [
        ['table' => 'pesanan', 'column' => 'batas_pembayaran_pada', 'key' => 'pesanan_id'],
        ['table' => 'pesanan', 'column' => 'konfirmasi_bayar_pada', 'key' => 'pesanan_id'],
        ['table' => 'pesanan', 'column' => 'dibatalkan_pada', 'key' => 'pesanan_id'],
        ['table' => 'pesanan', 'column' => 'dibayar_pada', 'key' => 'pesanan_id'],
        ['table' => 'pesanan', 'column' => 'difinalisasi_pada', 'key' => 'pesanan_id'],
        ['table' => 'pembayaran', 'column' => 'diunggah_pada', 'key' => 'pembayaran_id'],
        ['table' => 'pembayaran', 'column' => 'divalidasi_pada', 'key' => 'pembayaran_id'],
        ['table' => 'custom_karakter', 'column' => 'ditetapkan_pada', 'key' => 'custom_id'],
        ['table' => 'riwayat_status_pesanan', 'column' => 'diubah_pada', 'key' => 'riwayat_id'],
    ];

    public function up(): void
    {
        $this->convertColumns('Asia/Jakarta', 'UTC');
    }

    public function down(): void
    {
        $this->convertColumns('UTC', 'Asia/Jakarta');
    }

    private function convertColumns(string $fromTimezone, string $toTimezone): void
    {
        DB::transaction(function () use ($fromTimezone, $toTimezone): void {
            foreach ($this->columns as $target) {
                $rows = DB::table($target['table'])
                    ->whereNotNull($target['column'])
                    ->select([$target['key'], $target['column']])
                    ->get();

                foreach ($rows as $row) {
                    $key = $target['key'];
                    $column = $target['column'];
                    $value = $row->{$column};

                    if (! is_string($value) && ! $value instanceof DateTimeInterface) {
                        continue;
                    }

                    $original = $value instanceof DateTimeInterface
                        ? $value->format('Y-m-d H:i:s')
                        : trim($value);

                    if ($original === '') {
                        continue;
                    }

                    $converted = CarbonImmutable::parse($original, $fromTimezone)
                        ->setTimezone($toTimezone)
                        ->format('Y-m-d H:i:s');

                    DB::table($target['table'])
                        ->where($key, $row->{$key})
                        ->update([$column => $converted]);
                }
            }
        });
    }
};
