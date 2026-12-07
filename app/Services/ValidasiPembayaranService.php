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
 * Keputusan admin atas bukti pembayaran (SKPL FR-15, FR-16).
 *
 * Validasi hanya sah bila:
 * - pesanan masih `Menunggu Validasi` dan bukti masih `Menunggu`;
 * - waktu server belum melewati batas pembayaran;
 * - nominal sama dengan total final yang terkunci;
 * - referensi transaksi belum dipakai pembayaran lain;
 * - hanya satu pembayaran valid per pesanan.
 *
 * Seperti alur pembeli, pembatalan otomatis harus tetap tersimpan walau
 * keputusan admin ditolak. Karena itu sentinel `null` dikembalikan dari
 * dalam transaksi, dan pengecualian dilempar setelah commit.
 */
final class ValidasiPembayaranService
{
    public function __construct(
        private readonly PembatalanOtomatisService $pembatalan,
    ) {}

    public function validasi(
        Pembayaran $pembayaran,
        User $admin,
        float $nominal,
        string $referensi,
        ?string $catatan,
    ): Pembayaran {
        $hasil = DB::transaction(function () use ($pembayaran, $admin, $nominal, $referensi, $catatan): ?Pembayaran {
            [$pesanan, $terkunci] = $this->kunci($pembayaran);

            if ($this->batalkanBilaKedaluwarsa($pesanan)) {
                return null;
            }

            $this->pastikanBisaDiputuskan($pesanan, $terkunci);

            if (! $this->nominalSesuai($nominal, (float) $pesanan->total_harga)) {
                throw ValidationException::withMessages([
                    'nominal_pembayaran' => 'Nominal pembayaran harus sama dengan total final pesanan.',
                ]);
            }

            $referensi = trim($referensi);

            $referensiDipakai = Pembayaran::query()
                ->where('referensi_transaksi', $referensi)
                ->where('pembayaran_id', '!=', $terkunci->pembayaran_id)
                ->exists();

            if ($referensiDipakai) {
                throw ValidationException::withMessages([
                    'referensi_transaksi' => 'Referensi transaksi sudah dipakai pembayaran lain.',
                ]);
            }

            $statusLama = $pesanan->status;

            $terkunci->update([
                'status_validasi' => 'Valid',
                'nominal_pembayaran' => $nominal,
                'referensi_transaksi' => $referensi,
                'divalidasi_pada' => Waktu::sekarang(),
                'admin_id' => $admin->id,
                'catatan_validasi' => $catatan,
            ]);

            $pesanan->update([
                'status' => 'Dibayar',
                'dibayar_pada' => Waktu::sekarang(),
            ]);

            RiwayatStatusPesanan::catat(
                $pesanan,
                $statusLama,
                'Dibayar',
                'Admin',
                null,
                $admin,
                'Pembayaran divalidasi admin. Pesanan dikunci.',
            );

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
        $hasil = DB::transaction(function () use ($pembayaran, $admin, $alasan): ?Pembayaran {
            [$pesanan, $terkunci] = $this->kunci($pembayaran);

            if ($this->batalkanBilaKedaluwarsa($pesanan)) {
                return null;
            }

            $this->pastikanBisaDiputuskan($pesanan, $terkunci);

            $statusLama = $pesanan->status;

            $terkunci->update([
                'status_validasi' => 'Tidak Valid',
                'divalidasi_pada' => Waktu::sekarang(),
                'admin_id' => $admin->id,
                'catatan_validasi' => $alasan,
            ]);

            $pesanan->update([
                'status' => 'Bukti Tidak Valid',
            ]);

            RiwayatStatusPesanan::catat(
                $pesanan,
                $statusLama,
                'Bukti Tidak Valid',
                'Admin',
                null,
                $admin,
                'Bukti pembayaran ditolak: '.$alasan,
            );

            return $terkunci->refresh();
        });

        if (! $hasil instanceof Pembayaran) {
            throw ValidationException::withMessages([
                'pesanan' => 'Pesanan sudah dibatalkan karena batas pembayaran terlewat.',
            ]);
        }

        return $hasil;
    }

    private function pastikanBisaDiputuskan(Pesanan $pesanan, Pembayaran $pembayaran): void
    {
        if ($pesanan->status !== 'Menunggu Validasi') {
            throw ValidationException::withMessages([
                'pesanan' => 'Pesanan tidak sedang menunggu validasi pembayaran.',
            ]);
        }

        if ($pembayaran->status_validasi !== 'Menunggu') {
            throw ValidationException::withMessages([
                'pembayaran' => 'Bukti pembayaran ini sudah diputuskan.',
            ]);
        }

        if (BatasPembayaran::sudahLewat($pesanan)) {
            throw ValidationException::withMessages([
                'pesanan' => 'Batas pembayaran sudah terlewat; validasi tidak dapat diselesaikan.',
            ]);
        }
    }

    /**
     * Batalkan pesanan bila batas pembayaran sudah lewat.
     *
     * @return bool `true` bila pesanan berstatus Dibatalkan dan pemrosesan
     *              harus dihentikan.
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
        // Urutan lock selalu pesanan lalu pembayaran agar konsisten dengan
        // alur pembeli dan terhindar dari deadlock.
        $pesanan = Pesanan::query()
            ->lockForUpdate()
            ->findOrFail($pembayaran->pesanan_id);

        $terkunci = Pembayaran::query()
            ->lockForUpdate()
            ->findOrFail($pembayaran->pembayaran_id);

        return [$pesanan, $terkunci];
    }

    private function nominalSesuai(float $nominal, float $total): bool
    {
        return abs(round($nominal, 2) - round($total, 2)) < 0.005;
    }
}
