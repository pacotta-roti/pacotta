<?php

namespace App\Http\Controllers;

use App\Models\Pembayaran;
use App\Models\Pesanan;
use App\Support\BerkasPrivat;
use Illuminate\Http\Request;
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
    private const PREFIX = 'bukti-pembayaran/';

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
        return BerkasPrivat::response(
            (string) $pembayaran->file_bukti,
            self::PREFIX,
        );
    }
}
