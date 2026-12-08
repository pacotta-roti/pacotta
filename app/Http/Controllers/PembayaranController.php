<?php

namespace App\Http\Controllers;

use App\Http\Requests\Pembayaran\BatalkanPesananRequest;
use App\Http\Requests\Pembayaran\UnggahBuktiRequest;
use App\Models\Pesanan;
use App\Services\PembayaranService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;

/**
 * Endpoint pembayaran sisi pembeli.
 *
 * Modul ini sengaja backend-only: kontrak data dikirim sebagai JSON agar
 * tim frontend dapat membangun halaman pembayaran tanpa perlu mengubah
 * controller milik modul pesanan.
 */
class PembayaranController extends Controller
{
    public function __construct(
        private readonly PembayaranService $pembayaran,
    ) {}

    /**
     * Ringkasan status pembayaran satu pesanan milik pembeli yang login.
     */
    public function show(Request $request, Pesanan $pesanan): JsonResponse
    {
        $this->pastikanPemilik($request, $pesanan);

        // Middleware batas pembayaran dapat membatalkan pesanan setelah
        // route model binding dibuat, jadi baca ulang status terbaru.
        $pesanan->refresh();

        return response()->json($this->pembayaran->ringkasan($pesanan));
    }

    /**
     * Simpan konfirmasi "Jadi Memesan" (FR-13).
     */
    public function konfirmasi(Request $request, Pesanan $pesanan): JsonResponse|RedirectResponse
    {
        $this->pastikanPemilik($request, $pesanan);

        $this->pembayaran->konfirmasi($pesanan);

        return $this->jawab($request, 'Konfirmasi pembayaran disimpan. Silakan lanjutkan pembayaran.', [
            'pesanan_id' => (string) $pesanan->pesanan_id,
        ]);
    }

    /**
     * Unggah bukti pembayaran (FR-14).
     */
    public function unggahBukti(UnggahBuktiRequest $request, Pesanan $pesanan): JsonResponse|RedirectResponse
    {
        $this->pastikanPemilik($request, $pesanan);

        $file = $request->file('bukti');

        if (! $file instanceof UploadedFile) {
            throw ValidationException::withMessages([
                'bukti' => 'Bukti pembayaran wajib diunggah.',
            ]);
        }

        $pembayaran = $this->pembayaran->unggahBukti(
            $pesanan,
            (string) $request->validated('metode_bayar'),
            $file,
        );

        return $this->jawab($request, 'Bukti pembayaran diterima dan menunggu validasi admin.', [
            'pembayaran_id' => (string) $pembayaran->pembayaran_id,
        ]);
    }

    /**
     * Unggah ulang bukti yang ditolak admin (FR-17).
     */
    public function unggahUlang(UnggahBuktiRequest $request, Pesanan $pesanan): JsonResponse|RedirectResponse
    {
        $this->pastikanPemilik($request, $pesanan);

        $file = $request->file('bukti');

        if (! $file instanceof UploadedFile) {
            throw ValidationException::withMessages([
                'bukti' => 'Bukti pembayaran wajib diunggah.',
            ]);
        }

        $pembayaran = $this->pembayaran->unggahUlangBukti(
            $pesanan,
            (string) $request->validated('metode_bayar'),
            $file,
        );

        return $this->jawab($request, 'Bukti pembayaran baru diterima dan menunggu validasi admin.', [
            'pembayaran_id' => (string) $pembayaran->pembayaran_id,
        ]);
    }

    /**
     * Batalkan pesanan oleh pembeli (FR-18).
     */
    public function batalkan(BatalkanPesananRequest $request, Pesanan $pesanan): JsonResponse|RedirectResponse
    {
        $this->pastikanPemilik($request, $pesanan);

        $this->pembayaran->batalkan(
            $pesanan,
            $this->teks($request->validated('alasan')),
        );

        return $this->jawab($request, 'Pesanan berhasil dibatalkan.', [
            'pesanan_id' => (string) $pesanan->pesanan_id,
        ]);
    }

    private function pastikanPemilik(Request $request, Pesanan $pesanan): void
    {
        $user = $request->user();

        abort_unless(
            $user !== null && $user->id === $pesanan->pembeli_id,
            403,
            'Pesanan ini bukan milik Anda.',
        );
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function jawab(Request $request, string $pesan, array $data = []): JsonResponse|RedirectResponse
    {
        if ($request->expectsJson()) {
            return response()->json(['message' => $pesan, ...$data]);
        }

        return back()->with('success', $pesan);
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
