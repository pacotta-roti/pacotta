<?php

namespace App\Support;

use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;

/**
 * Konvensi waktu proyek.
 *
 * Kolom datetime pada modul pesanan/pembayaran disimpan sebagai wall-clock
 * WIB tanpa offset (mengikuti penulisan yang sudah ada di repo). Helper ini
 * menyatukan cara menulis dan menyerialisasikannya agar tidak terjadi
 * pergeseran 7 jam saat dikirim ke frontend.
 */
final class Waktu
{
    public const ZONA_WAKTU = 'Asia/Jakarta';

    /**
     * Waktu sekarang dalam zona WIB untuk disimpan ke kolom datetime.
     */
    public static function sekarang(): CarbonImmutable
    {
        return CarbonImmutable::now(self::ZONA_WAKTU);
    }

    /**
     * Ubah nilai datetime tersimpan (wall-clock WIB) menjadi ISO-8601 +07:00.
     */
    public static function keIso(?CarbonInterface $waktu): ?string
    {
        if ($waktu === null) {
            return null;
        }

        return CarbonImmutable::parse(
            $waktu->format('Y-m-d H:i:s'),
            self::ZONA_WAKTU,
        )->toIso8601String();
    }
}
