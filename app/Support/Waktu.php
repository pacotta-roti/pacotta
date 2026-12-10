<?php

namespace App\Support;

use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\Cache;

/**
 * Konvensi waktu proyek.
 *
 * Timestamp disimpan UTC. Asia/Jakarta dipakai untuk aturan bisnis dan
 * tampilan, bukan sebagai wall-clock di kolom datetime.
 */
final class Waktu
{
    public const ZONA_WAKTU = 'Asia/Jakarta';

    public const ZONA_PENYIMPANAN = 'UTC';

    public static function sekarang(): CarbonImmutable
    {
        if (app()->environment('testing')) {
            $testNow = Cache::get('e2e.now');

            if (is_string($testNow) && $testNow !== '') {
                return CarbonImmutable::parse($testNow)->utc();
            }
        }

        return CarbonImmutable::now(self::ZONA_PENYIMPANAN);
    }

    public static function keIso(?CarbonInterface $waktu): ?string
    {
        if ($waktu === null) {
            return null;
        }

        return $waktu->setTimezone(self::ZONA_PENYIMPANAN)->toIso8601String();
    }
}
