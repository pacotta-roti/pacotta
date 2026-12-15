<?php

namespace App\Support;

use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Penampil berkas referensi custom karakter yang tersimpan di disk privat.
 * Dipakai oleh portal pembeli, keranjang, dan admin agar aturan path dan
 * tipe berkas tetap sama.
 */
final class ReferensiCustom
{
    public const PREFIX = 'custom-karakter/';

    public static function response(?string $path): StreamedResponse
    {
        abort_unless(is_string($path) && $path !== '', 404);

        return BerkasPrivat::response($path, self::PREFIX);
    }

    public static function isSafePath(string $path): bool
    {
        return BerkasPrivat::isSafePath($path, self::PREFIX);
    }
}
