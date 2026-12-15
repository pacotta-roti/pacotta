<?php

namespace App\Support;

use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Akses berkas privat (referensi custom & bukti pembayaran).
 *
 * MIME dideteksi dari isi berkas, bukan ekstensi, lalu dicocokkan dengan
 * isi sebenarnya (JPEG/PNG via getimagesize, PDF via header). Dengan begitu
 * berkas teks yang di-rename menjadi `.jpg` tidak pernah dilayani.
 */
final class BerkasPrivat
{
    /** @var list<string> */
    public const MIME_GAMBAR_PDF = [
        'image/jpeg',
        'image/png',
        'application/pdf',
    ];

    /** @var list<string> */
    private const EKSTENSI_DIIZINKAN = ['jpg', 'jpeg', 'png', 'pdf'];

    public static function response(string $path, string $prefix): StreamedResponse
    {
        $mimeType = self::mimeType($path, $prefix);

        abort_unless($mimeType !== null, 404);

        /** @var FilesystemAdapter $disk */
        $disk = Storage::disk('local');

        $response = $disk->response(
            $path,
            basename($path),
            [
                'Cache-Control' => 'private, no-store',
                'X-Content-Type-Options' => 'nosniff',
            ],
            'inline',
        );

        $response->headers->set('Content-Type', $mimeType);

        return $response;
    }

    /**
     * MIME berkas bila path aman, berkas ada, dan isinya valid; selain itu null.
     */
    public static function mimeType(string $path, string $prefix): ?string
    {
        if (! self::isSafePath($path, $prefix)) {
            return null;
        }

        /** @var FilesystemAdapter $disk */
        $disk = Storage::disk('local');

        if (! $disk->exists($path) || ! $disk->fileExists($path)) {
            return null;
        }

        $absolutePath = $disk->path($path);

        if (! is_file($absolutePath) || ! is_readable($absolutePath)) {
            return null;
        }

        $mimeType = self::detectMimeType($absolutePath);

        if (
            $mimeType === null
            || ! in_array($mimeType, self::MIME_GAMBAR_PDF, true)
        ) {
            return null;
        }

        return self::contentMatchesMime($absolutePath, $mimeType)
            ? $mimeType
            : null;
    }

    public static function tersedia(string $path, string $prefix): bool
    {
        return self::mimeType($path, $prefix) !== null;
    }

    public static function isSafePath(string $path, string $prefix): bool
    {
        if (
            $path === ''
            || str_contains($path, "\0")
            || str_contains($path, '\\')
            || str_starts_with($path, '/')
            || preg_match('/^[A-Za-z]:/', $path) === 1
            || ! str_starts_with($path, $prefix)
        ) {
            return false;
        }

        foreach (explode('/', $path) as $segment) {
            if ($segment === '' || $segment === '.' || $segment === '..') {
                return false;
            }
        }

        $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));

        return in_array($extension, self::EKSTENSI_DIIZINKAN, true);
    }

    private static function detectMimeType(string $absolutePath): ?string
    {
        $finfo = finfo_open(FILEINFO_MIME_TYPE);

        if ($finfo !== false) {
            $mimeType = finfo_file($finfo, $absolutePath);
            finfo_close($finfo);

            if (is_string($mimeType) && $mimeType !== '') {
                return strtolower($mimeType);
            }
        }

        $mimeType = mime_content_type($absolutePath);

        return is_string($mimeType) ? strtolower($mimeType) : null;
    }

    private static function contentMatchesMime(
        string $absolutePath,
        string $mimeType,
    ): bool {
        if ($mimeType === 'application/pdf') {
            $handle = fopen($absolutePath, 'rb');

            if ($handle === false) {
                return false;
            }

            $header = fread($handle, 5);
            fclose($handle);

            return is_string($header) && str_starts_with($header, '%PDF-');
        }

        $imageInfo = @getimagesize($absolutePath);

        if ($imageInfo === false) {
            return false;
        }

        return match ($mimeType) {
            'image/jpeg' => $imageInfo[2] === IMAGETYPE_JPEG,
            'image/png' => $imageInfo[2] === IMAGETYPE_PNG,
            default => false,
        };
    }
}
