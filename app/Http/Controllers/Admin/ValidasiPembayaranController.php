<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\TolakPembayaranRequest;
use App\Http\Requests\Admin\ValidasiPembayaranRequest;
use App\Models\Pembayaran;
use App\Models\User;
use App\Services\ValidasiPembayaranService;
use Illuminate\Http\RedirectResponse;

/**
 * Keputusan admin atas bukti pembayaran (FR-15, FR-16).
 */
class ValidasiPembayaranController extends Controller
{
    public function __construct(
        private readonly ValidasiPembayaranService $validasi,
    ) {}

    public function validasi(
        ValidasiPembayaranRequest $request,
        Pembayaran $pembayaran,
    ): RedirectResponse {
        $admin = $request->user();

        if (! $admin instanceof User || ! $admin->is_admin) {
            abort(403);
        }

        $this->validasi->validasi(
            $pembayaran,
            $admin,
            $this->teks($request->validated('catatan_validasi')),
        );

        $nomor = $this->nomorPesanan($pembayaran);

        return back()->with(
            'success',
            'Pembayaran pesanan '.$nomor.' dinyatakan valid. Status pesanan menjadi Diproses.',
        );
    }

    public function tolak(
        TolakPembayaranRequest $request,
        Pembayaran $pembayaran,
    ): RedirectResponse {
        $admin = $request->user();

        if (! $admin instanceof User || ! $admin->is_admin) {
            abort(403);
        }

        $this->validasi->tolak(
            $pembayaran,
            $admin,
            (string) $request->validated('alasan'),
        );

        $nomor = $this->nomorPesanan($pembayaran);

        return back()->with(
            'success',
            'Bukti pembayaran pesanan '.$nomor.' ditolak. Order tetap Diterima; pembeli dapat mengunggah ulang sebelum batas waktu.',
        );
    }

    private function nomorPesanan(Pembayaran $pembayaran): string
    {
        return (string) $pembayaran->pesanan()->value('nomor_pesanan');
    }

    private function teks(mixed $nilai): ?string
    {
        if (! is_string($nilai)) {
            return null;
        }

        $nilai = trim($nilai);

        return $nilai !== '' ? $nilai : null;
    }
}
