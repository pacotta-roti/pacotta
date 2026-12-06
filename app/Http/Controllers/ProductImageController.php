<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ProductImageController extends Controller
{
    public function show(string $filename): BinaryFileResponse
    {
        // Hanya izinkan PNG, JPG, dan JPEG.
        abort_unless(
            preg_match('/\A[A-Za-z0-9_-]+\.(?:png|jpe?g)\z/i', $filename),
            404
        );

        $disk = Storage::disk('public');
        $path = 'product-images/'.$filename;

        abort_unless($disk->exists($path), 404);

        // Pastikan MIME file sesuai dengan format gambar yang diizinkan.
        $mimeType = $disk->mimeType($path);

        abort_unless(
            in_array($mimeType, ['image/png', 'image/jpeg'], true),
            404
        );

        return response()->file($disk->path($path), [
            'Content-Type' => $mimeType,
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }
}
