<?php

namespace App\Services;

use App\Models\Pembayaran;
use App\Models\Pesanan;
use App\Models\RiwayatStatusPesanan;
use App\Models\User;
use App\Support\BatasPembayaran;
use App\Support\Waktu;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Keputusan admin atas proof pembayaran.
 *
 * Accept proof atomik: latest attempt `Menunggu` → `Valid`, payment timestamps,
 * order `Diterima` → `Diproses`, + history. Reject proof hanya mengubah attempt.
 */
final class ValidasiPembayaranService
{
    public function __construct(
        private readonly PembatalanOtomatisService $pembatalan,
    ) {}

    public function validasi(
        Pembayaran $pembayaran,
        User $admin,
        ?string $catatan = null,
    ): Pembayaran {
        $hasil = DB::transaction(function () use ($pembayaran, $admin, $catatan): ?Pembayaran {
            [$pesanan, $terkunci] = $this->kunci($pembayaran);

            if ($this->batalkanBilaKedaluwarsa($pesanan)) {
                return null;
            }

            $this->pastikanBisaDiputuskan($pesanan, $terkunci, $pembayaran);

            $diubahPada = Waktu::sekarang();
            $statusLama = $pesanan->status;

            $terkunci->update([
                'status_validasi' => 'Valid',
                'divalidasi_pada' => $diubahPada,
                'admin_id' => $admin->id,
                'catatan_validasi' => $this->teks($catatan),
            ]);

            $pesanan->update([
                'status' => 'Diproses',
                'dibayar_pada' => $diubahPada,
            ]);

            RiwayatStatusPesanan::create([
                'pesanan_id' => $pesanan->pesanan_id,
                'status_lama' => $statusLama,
                'status_baru' => 'Diproses',
                'diubah_oleh' => 'Admin',
                'pembeli_id' => null,
                'admin_id' => $admin->id,
                'keterangan' => 'Bukti pembayaran valid + dana diterima. Pesanan langsung Diproses.',
                'diubah_pada' => $diubahPada,
            ]);

            return $terkunci->refresh();
        });

        if (! $hasil instanceof Pembayaran) {
            throw ValidationException::withMessages([
                'pesanan' => 'Pesanan sudah dibatalkan karena batas pembayaran terlewat.',
            ]);
        }

        return $hasil;
    }

    public function tolak(
        Pembayaran $pembayaran,
        User $admin,
        string $alasan,
    ): Pembayaran {
        $alasan = trim($alasan);

        if ($alasan === '') {
            throw ValidationException::withMessages([
                'alasan' => 'Alasan penolakan wajib diisi.',
            ]);
        }

        $hasil = DB::transaction(function () use ($pembayaran, $admin, $alasan): ?Pembayaran {
            [$pesanan, $terkunci] = $this->kunci($pembayaran);

            if ($this->batalkanBilaKedaluwarsa($pesanan)) {
                return null;
            }

            $this->pastikanBisaDiputuskan($pesanan, $terkunci, $pembayaran);

            $terkunci->update([
                'status_validasi' => 'Tidak Valid',
                'divalidasi_pada' => Waktu::sekarang(),
                'admin_id' => $admin->id,
                'catatan_validasi' => $alasan,
            ]);

            // Order status tetap `Diterima`; tidak ada fake order history.
            // Jika deadline sudah lewat, expiry menangani Dibatalkan setelah reject.
            if ($this->pembatalan->batalkanJikaKedaluwarsa($pesanan->refresh())) {
                return $terkunci->refresh();
            }

            return $terkunci->refresh();
        });

        if (! $hasil instanceof Pembayaran) {
            throw ValidationException::withMessages([
                'pesanan' => 'Pesanan sudah dibatalkan karena batas pembayaran terlewat.',
            ]);
        }

        return $hasil;
    }

    private function pastikanBisaDiputuskan(
        Pesanan $pesanan,
        Pembayaran $pembayaran,
        Pembayaran $pembayaranDiminta,
    ): void {
        if ($pesanan->status !== 'Diterima') {
            throw ValidationException::withMessages([
                'pesanan' => 'Pesanan tidak sedang menunggu validasi pembayaran.',
            ]);
        }

        if ($pembayaran->status_validasi !== 'Menunggu') {
            throw ValidationException::withMessages([
                'pembayaran' => 'Bukti pembayaran ini sudah diputuskan.',
            ]);
        }

        if ($pembayaran->pembayaran_id !== $pembayaranDiminta->pembayaran_id) {
            throw ValidationException::withMessages([
                'pembayaran' => 'Validasi hanya boleh untuk attempt terbaru.',
            ]);
        }

        if ($pembayaran->pesanan_id !== $pesanan->pesanan_id) {
            throw ValidationException::withMessages([
                'pembayaran' => 'Bukti pembayaran tidak cocok dengan pesanan.',
            ]);
        }

        $deadline = BatasPembayaran::untukPesanan($pesanan);
        $diunggahPada = $pembayaran->diunggah_pada;

        if ($diunggahPada->getTimestamp() > $deadline->getTimestamp()) {
            throw ValidationException::withMessages([
                'pembayaran' => 'Bukti pembayaran diunggah terlambat.',
            ]);
        }

        // Conflict1 Opsi A: jangan menolak admin hanya karena admin terlambat,
        // selama scheduler tidak membatalkan order + proof timely `Menunggu`.
    }

    private function teks(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $value = trim($value);

        return $value !== '' ? $value : null;
    }

    /**
     * @return bool `true` bila pesanan berstatus Dibatalkan dan proses dihentikan.
     */
    private function batalkanBilaKedaluwarsa(Pesanan $pesanan): bool
    {
        $this->pembatalan->batalkanJikaKedaluwarsa($pesanan);
        $pesanan->refresh();

        return $pesanan->status === 'Dibatalkan';
    }

    /**
     * @return array{0: Pesanan, 1: Pembayaran}
     */
    private function kunci(Pembayaran $pembayaran): array
    {
        // Lock order first + payment second; pilih attempt terbaru di server.
        $pesanan = Pesanan::query()
            ->lockForUpdate()
            ->findOrFail($pembayaran->pesanan_id);

        $terkunci = Pembayaran::query()
            ->where('pesanan_id', $pesanan->pesanan_id)
            ->orderByDesc('pembayaran_id')
            ->lockForUpdate()
            ->firstOrFail();

        return [$pesanan, $terkunci];
    }
}
