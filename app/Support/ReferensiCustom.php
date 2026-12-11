<?php

namespace App\Support;

use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Penampil berkas referensi custom karakter yang tersimpan di disk privat.
 * Dipakai oleh portal pembeli, keranjang, dan admin agar aturan path dan
 * tipe berkas tetap sama.
 */
final class ReferensiCustom
{
    public static function response(?string $path): StreamedResponse
    {
        abort_unless(is_string($path) && $path !== '', 404);
        abort_unless(self::isSafePath($path), 404);

        /** @var FilesystemAdapter $disk */
        $disk = Storage::disk('local');

        abort_unless($disk->exists($path), 404);
        abort_unless($disk->fileExists($path), 404);

        $mimeType = $disk->mimeType($path);
        $allowedMimeTypes = [
            'image/jpeg',
            'image/png',
            'application/pdf',
        ];

        abort_unless(
            is_string($mimeType) && in_array($mimeType, $allowedMimeTypes, true),
            404,
        );

        return $disk->response(
            $path,
            basename($path),
            [
                'Cache-Control' => 'private, no-store',
                'X-Content-Type-Options' => 'nosniff',
            ],
            'inline',
        );
    }

    public static function isSafePath(string $path): bool
    {
        if (
            $path === ''
            || str_contains($path, "\0")
            || str_contains($path, '\\')
            || str_starts_with($path, '/')
            || preg_match('/^[A-Za-z]:/', $path) === 1
            || ! str_starts_with($path, 'custom-karakter/')
        ) {
            return false;
        }

        foreach (explode('/', $path) as $segment) {
            if ($segment === '' || $segment === '.' || $segment === '..') {
                return false;
            }
        }

        $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));

        return in_array($extension, ['jpg', 'jpeg', 'png', 'pdf'], true);
    }
}
