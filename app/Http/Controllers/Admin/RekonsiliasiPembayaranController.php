<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RekonsiliasiPembayaranRequest;
use App\Http\Requests\Admin\SelesaikanRekonsiliasiRequest;
use App\Models\RekonsiliasiPembayaran;
use App\Models\User;
use App\Support\Waktu;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Rekonsiliasi pembayaran manual (FR-35).
 *
 * Kasus dicatat untuk keterlacakan. Tindakan ini tidak pernah mengaktifkan
 * kembali pesanan yang sudah `Dibatalkan`/final; refund dilakukan di luar
 * sistem.
 */
class RekonsiliasiPembayaranController extends Controller
{
    /**
     * Catat kasus baru (terlambat, kurang, lebih, ganda, dana sebelum pembatalan).
     */
    public function store(RekonsiliasiPembayaranRequest $request): RedirectResponse
    {
        $admin = $request->user();

        if (! $admin instanceof User) {
            abort(403);
        }

        RekonsiliasiPembayaran::create([
            'pesanan_id' => (int) $request->validated('pesanan_id'),
            'admin_id' => $admin->id,
            'jenis_masalah' => (string) $request->validated('jenis_masalah'),
            'nominal_dana' => $this->angka($request->validated('nominal_dana')),
            'referensi_transaksi' => $this->teks($request->validated('referensi_transaksi')),
            'status_kasus' => 'Terbuka',
            'keputusan' => $this->teks($request->validated('keputusan')),
            'keterangan' => $this->teks($request->validated('keterangan')),
        ]);

        return back()->with('success', 'Kasus rekonsiliasi dicatat.');
    }

    /**
     * Tandai kasus selesai beserta keputusan dan bukti penyelesaian.
     */
    public function selesaikan(
        SelesaikanRekonsiliasiRequest $request,
        RekonsiliasiPembayaran $rekonsiliasi,
    ): RedirectResponse {
        $bukti = null;

        $file = $request->file('bukti_penyelesaian');

        if ($file instanceof UploadedFile) {
            $path = $file->store(
                'rekonsiliasi-penyelesaian/'.$rekonsiliasi->rekonsiliasi_id,
                'local',
            );

            if (! is_string($path)) {
                throw new RuntimeException('Bukti penyelesaian gagal disimpan.');
            }

            $bukti = $path;
        }

        $rekonsiliasi->update([
            'status_kasus' => 'Selesai',
            'keputusan' => (string) $request->validated('keputusan'),
            'nominal_refund' => $this->angka($request->validated('nominal_refund')),
            'keterangan' => $this->teks($request->validated('keterangan')) ?? $rekonsiliasi->keterangan,
            'bukti_penyelesaian' => $bukti ?? $rekonsiliasi->bukti_penyelesaian,
            'diselesaikan_pada' => Waktu::sekarang(),
        ]);

        return back()->with(
            'success',
            'Kasus rekonsiliasi ditandai selesai. Refund dilakukan di luar sistem.',
        );
    }

    /**
     * Alirkan berkas bukti penyelesaian (privat).
     */
    public function buktiPenyelesaian(Request $request, RekonsiliasiPembayaran $rekonsiliasi): StreamedResponse
    {
        $user = $request->user();

        abort_unless($user !== null && (bool) $user->is_admin, 403);
        abort_if($rekonsiliasi->bukti_penyelesaian === null, 404, 'Bukti penyelesaian tidak tersedia.');

        /** @var FilesystemAdapter $disk */
        $disk = Storage::disk('local');

        abort_unless($disk->exists($rekonsiliasi->bukti_penyelesaian), 404);

        return $disk->response($rekonsiliasi->bukti_penyelesaian);
    }

    private function teks(mixed $nilai): ?string
    {
        if (! is_string($nilai)) {
            return null;
        }

        $nilai = trim($nilai);

        return $nilai !== '' ? $nilai : null;
    }

    private function angka(mixed $nilai): ?float
    {
        return is_numeric($nilai) ? (float) $nilai : null;
    }
}
