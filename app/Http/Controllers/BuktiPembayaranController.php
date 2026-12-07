<?php

namespace App\Http\Controllers;

use App\Models\Pembayaran;
use App\Models\Pesanan;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Akses berkas bukti pembayaran yang disimpan privat.
 *
 * Bukti tidak pernah diekspos lewat disk `public`. Berkas hanya dialirkan
 * setelah otorisasi: pemilik pesanan untuk pembeli, atau admin untuk panel
 * admin.
 */
class BuktiPembayaranController extends Controller
{
    /**
     * Bukti untuk pembeli: harus pemilik pesanan.
     */
    public function show(Request $request, Pesanan $pesanan, Pembayaran $pembayaran): StreamedResponse
    {
        abort_unless(
            $pembayaran->pesanan_id === $pesanan->pesanan_id,
            404,
            'Bukti pembayaran tidak ditemukan pada pesanan ini.',
        );

        $user = $request->user();

        abort_unless(
            $user !== null && $user->id === $pesanan->pembeli_id,
            403,
            'Pesanan ini bukan milik Anda.',
        );

        return $this->alirkan($pembayaran);
    }

    /**
     * Bukti untuk admin.
     */
    public function showAdmin(Request $request, Pembayaran $pembayaran): StreamedResponse
    {
        $user = $request->user();

        abort_unless($user !== null && (bool) $user->is_admin, 403);

        return $this->alirkan($pembayaran);
    }

    private function alirkan(Pembayaran $pembayaran): StreamedResponse
    {
        /** @var FilesystemAdapter $disk */
        $disk = Storage::disk('local');

        abort_unless(
            $disk->exists($pembayaran->file_bukti),
            404,
            'Berkas bukti pembayaran tidak ditemukan.',
        );

        return $disk->response($pembayaran->file_bukti);
    }
}
