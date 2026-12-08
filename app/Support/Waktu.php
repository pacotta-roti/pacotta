<?php

namespace App\Support;

use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;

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
