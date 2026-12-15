<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Catatan bebas: maksimal 1.000 karakter, Unicode printable, newline dan tab.
 * Karakter kontrol lain (termasuk null byte) ditolak.
 */
final class CatatanValid implements ValidationRule
{
    public const MAX_LENGTH = 1000;

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if ($value === null) {
            return;
        }

        if (! is_string($value)) {
            $fail('Catatan harus berupa teks.');

            return;
        }

        if (mb_strlen($value) > self::MAX_LENGTH) {
            $fail('Catatan maksimal 1.000 karakter.');

            return;
        }

        $tanpaKontrolYangDiizinkan = str_replace(
            ["\r", "\n", "\t"],
            '',
            $value,
        );

        if (preg_match('/\p{Cc}/u', $tanpaKontrolYangDiizinkan) === 1) {
            $fail('Catatan mengandung karakter kontrol yang tidak diperbolehkan.');
        }
    }
}
