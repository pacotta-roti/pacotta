<?php

namespace App\Support;

/**
 * Normalisasi nomor kontak untuk pencocokan pencarian.
 *
 * Nomor disimpan sebagai `62…`; input pengguna bisa `08…`, `+62…`, atau
 * memakai spasi/tanda hubung.
 */
final class Kontak
{
    public static function normalisasi(string $value): string
    {
        $digits = preg_replace('/\D+/', '', $value) ?? '';

        if (str_starts_with($digits, '0')) {
            return '62'.substr($digits, 1);
        }

        if (str_starts_with($digits, '8')) {
            return '62'.$digits;
        }

        return $digits;
    }

    public static function untukPencarian(string $value): ?string
    {
        $digits = preg_replace('/\D+/', '', $value) ?? '';

        return $digits === '' ? null : self::normalisasi($digits);
    }
}
