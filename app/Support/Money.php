<?php

namespace App\Support;

use InvalidArgumentException;

/**
 * Konversi nilai uang ke integer cents tanpa memakai float untuk perhitungan.
 */
final class Money
{
    public static function toCents(mixed $value): int
    {
        if (! is_int($value) && ! is_string($value) && ! is_float($value)) {
            throw new InvalidArgumentException('Nilai uang tidak valid.');
        }

        $value = trim((string) $value);

        if ($value === '') {
            throw new InvalidArgumentException('Nilai uang tidak valid.');
        }

        // Hindari eksponen, tanda negatif, koma, dan presisi lebih dari 2 digit.
        if (preg_match('/^(\d+)(?:\.(\d{1,2}))?$/', $value, $matches) !== 1) {
            throw new InvalidArgumentException('Nilai uang harus desimal positif maksimal 2 digit.');
        }

        $whole = (int) $matches[1];
        $fraction = $matches[2] ?? '';
        $fractionCents = (int) str_pad($fraction, 2, '0');

        return ($whole * 100) + $fractionCents;
    }

    public static function fromCents(int $cents): string
    {
        $whole = intdiv($cents, 100);
        $fraction = $cents % 100;

        return sprintf('%d.%02d', $whole, $fraction);
    }
}
