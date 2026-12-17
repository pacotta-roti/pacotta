<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * URL pengiriman yang wajib memakai HTTPS.
 *
 * Sengaja tidak memakai rule `url` bawaan Laravel karena implementasinya
 * (`Str::isUrl`) memakai regex dengan backtracking yang gagal pada tautan
 * sangat panjang. `filter_var` menerima tautan hingga kapasitas kolom `TEXT`.
 */
final class HttpsUrl implements ValidationRule
{
    /** Kapasitas kolom `pesanan.tautan_pengiriman` (MySQL TEXT). */
    public const MAX_LENGTH = 65535;

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value)) {
            $fail('Link jasa pengiriman harus berupa teks.');

            return;
        }

        $url = trim($value);

        if ($url === '') {
            $fail('Link jasa pengiriman wajib diisi.');

            return;
        }

        if (strlen($url) > self::MAX_LENGTH) {
            $fail('Link jasa pengiriman maksimal 65.535 karakter.');

            return;
        }

        if (preg_match('/[\x00-\x1F\x7F]/', $url) === 1) {
            $fail('Link jasa pengiriman mengandung karakter yang tidak valid.');

            return;
        }

        if (stripos($url, 'https://') !== 0) {
            $fail('Link jasa pengiriman harus diawali dengan https://.');

            return;
        }

        if (filter_var($url, FILTER_VALIDATE_URL) === false) {
            $fail('Link jasa pengiriman harus berupa URL yang valid.');

            return;
        }

        $host = parse_url($url, PHP_URL_HOST);

        if (! is_string($host) || $host === '') {
            $fail('Link jasa pengiriman harus memiliki alamat tujuan.');
        }
    }
}
