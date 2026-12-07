<?php

namespace App\Services;

use App\Models\Pesanan;
use App\Models\RiwayatStatusPesanan;
use App\Support\BatasPembayaran;
use App\Support\Waktu;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Pembatalan otomatis karena melewati batas pembayaran (SKPL FR-32).
 *
 * Aturan:
 * - Berlaku untuk `Dibuat`, `Diterima`, `Menunggu Validasi`, `Bukti Tidak Valid`.
 *   Pesanan `Dibuat` yang tidak pernah ditinjau admin tetap harus dibatalkan.
 * - `Dibayar` tidak pernah dibatalkan, termasuk bila divalidasi tepat waktu.
 * - Bukti yang masih `Menunggu` ditandai `Kedaluwarsa`, bukan `Valid`.
 * - Idempoten: status dicek ulang di dalam transaksi + row lock sehingga
 *   pemrosesan berulang tidak membuat riwayat ganda.
 */
final class PembatalanOtomatisService
{
    /** @var list<string> */
    public const STATUS_DAPAT_DIBATALKAN = [
        'Dibuat',
        'Diterima',
        'Menunggu Validasi',
        'Bukti Tidak Valid',
    ];

    public const ALASAN = 'Batas waktu pembayaran terlewat.';

    /**
     * Sapu pesanan kedaluwarsa. Bila `$pembeliId` diisi, hanya pesanan
     * milik pembeli tersebut yang diproses.
     */
    public function batalkanKedaluwarsa(?int $pembeliId = null): int
    {
        // Batas pembayaran selalu H-1 19.00 WIB, sehingga kandidat hanya
        // pesanan dengan pelaksanaan paling lambat besok (WIB).
        $batasTanggal = CarbonImmutable::now(BatasPembayaran::ZONA_WAKTU)
            ->addDay()
            ->toDateString();

        $query = Pesanan::query()
            ->whereIn('status', self::STATUS_DAPAT_DIBATALKAN)
            ->where('tanggal_pelaksanaan', '<=', $batasTanggal);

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

            // Cek ulang setelah memperoleh row lock: request lain mungkin
            // sudah membatalkan atau membayar pesanan ini.
            if (! in_array($pesanan->status, self::STATUS_DAPAT_DIBATALKAN, true)) {
                return false;
            }

            if (! BatasPembayaran::sudahLewat($pesanan)) {
                return false;
            }

            $statusLama = $pesanan->status;

            $pesanan->update([
                'status' => 'Dibatalkan',
                'dibatalkan_pada' => Waktu::sekarang(),
                'dibatalkan_oleh' => 'Sistem',
                'alasan_pembatalan' => self::ALASAN,
            ]);

            $pesanan->pembayaran()
                ->where('status_validasi', 'Menunggu')
                ->update([
                    'status_validasi' => 'Kedaluwarsa',
                    'divalidasi_pada' => Waktu::sekarang(),
                    'catatan_validasi' => 'Kedaluwarsa otomatis: batas pembayaran terlewat.',
                ]);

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
        });
    }
}
