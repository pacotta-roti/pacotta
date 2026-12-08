<?php

namespace App\Services;

use App\Models\Pembayaran;
use App\Models\Pesanan;
use App\Models\RiwayatStatusPesanan;
use App\Support\BatasPembayaran;
use App\Support\Waktu;
use Illuminate\Support\Facades\DB;

/**
 * Pembatalan otomatis karena melewati batas pembayaran.
 *
 * - `Dibuat` dan `Diterima` adalah status yang dapat di-cancel.
 * - Order `Diterima` + attempt `Menunggu` yang diunggah tepat waktu dilindungi
 *   agar admin terlambat memeriksa tidak membatalkan order otomatis.
 * - Proof `Tidak Valid`, no proof, proof terlambat, atau attempt `Tidak Valid`
 *   + deadline lewat mengikuti expiry `Dibatalkan`.
 * - Tidak ada transisi payment `Kedaluwarsa`.
 * - Idempoten + concurrency-safe + history append-only.
 */
final class PembatalanOtomatisService
{
    /** @var list<string> */
    public const STATUS_DAPAT_DIBATALKAN = [
        'Dibuat',
        'Diterima',
    ];

    public const ALASAN = 'Batas waktu pembayaran terlewat.';

    /**
     * Sapu pesanan kedaluwarsa. Bila `$pembeliId` diisi, hanya pesanan
     * milik pembeli tersebut yang diproses.
     */
    public function batalkanKedaluwarsa(?int $pembeliId = null): int
    {
        // Filter kandidat + evaluasi cutoff tepat di `BatasPembayaran`.
        // Jangan memakai pembandingan DATE terhadap kolom datetime database.
        $query = Pesanan::query()
            ->whereIn('status', self::STATUS_DAPAT_DIBATALKAN);

        if ($pembeliId !== null) {
            $query->where('pembeli_id', $pembeliId);
        }

        $jumlah = 0;

        foreach ($query->get(['pesanan_id']) as $pesanan) {
            if ($this->batalkanPesanan($pesanan->pesanan_id)) {
                $jumlah++;
            }
        }

        return $jumlah;
    }

    /**
     * Batalkan satu pesanan bila memang sudah melewati batas pembayaran.
     * Aman dipanggil dari dalam transaksi lain.
     */
    public function batalkanJikaKedaluwarsa(Pesanan $pesanan): bool
    {
        if (! in_array($pesanan->status, self::STATUS_DAPAT_DIBATALKAN, true)) {
            return false;
        }

        if (! BatasPembayaran::sudahLewat($pesanan)) {
            return false;
        }

        return $this->batalkanPesanan($pesanan->pesanan_id);
    }

    private function batalkanPesanan(int $pesananId): bool
    {
        return DB::transaction(function () use ($pesananId): bool {
            $pesanan = Pesanan::query()
                ->lockForUpdate()
                ->find($pesananId);

            if (! $pesanan instanceof Pesanan) {
                return false;
            }

            // Re-check status + timely payment after obtaining row lock.
            if (! in_array($pesanan->status, self::STATUS_DAPAT_DIBATALKAN, true)) {
                return false;
            }

            if (! BatasPembayaran::sudahLewat($pesanan)) {
                return false;
            }

            if ($pesanan->status === 'Diterima' && $this->memilikiBuktiMenungguTepatWaktu($pesanan)) {
                return false;
            }

            $statusLama = $pesanan->status;

            $pesanan->update([
                'status' => 'Dibatalkan',
                'dibatalkan_pada' => Waktu::sekarang(),
                'dibatalkan_oleh' => 'Sistem',
                'alasan_pembatalan' => self::ALASAN,
            ]);

            // Tidak mengubah attempt `Menunggu` → `Kedaluwarsa`.
            // Karena order hanya di-cancel bila tidak ada `Menunggu` timely,
            // attempt pending yang masih ada bukan attempt yang dilindungi.
            RiwayatStatusPesanan::catat(
                $pesanan,
                $statusLama,
                'Dibatalkan',
                'Sistem',
                null,
                null,
                'Dibatalkan otomatis karena melewati batas pembayaran H-1 19.00 WIB.',
            );

            return true;
        }, attempts: 3);
    }

    private function memilikiBuktiMenungguTepatWaktu(Pesanan $pesanan): bool
    {
        $deadline = BatasPembayaran::untukPesanan($pesanan)->getTimestamp();

        /** @var Pembayaran|null $attemptTerbaru */
        $attemptTerbaru = $pesanan->pembayaran()
            ->orderByDesc('pembayaran_id')
            ->first(['pembayaran_id', 'status_validasi', 'diunggah_pada']);

        return $attemptTerbaru instanceof Pembayaran
            && $attemptTerbaru->status_validasi === 'Menunggu'
            && $attemptTerbaru->diunggah_pada->getTimestamp() <= $deadline;
    }
}
