<?php

namespace App\Support;

use App\Models\Pesanan;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use DateTimeInterface;

/**
 * Satu-satunya sumber perhitungan batas pembayaran.
 *
 * Aturan bisnis (SKPL BR-16/BR-19): batas pembayaran adalah H-1 dari
 * `tanggal_pelaksanaan` pukul 19.00.00 WIB. Pada tepat 19.00.00 WIB aksi
 * masih diperbolehkan; setelahnya ditolak.
 *
 * Nilai dikembalikan dalam UTC agar konsisten dengan `config('app.timezone')`
 * dan dengan serialisasi `toISOString()` yang dipakai halaman Inertia.
 */
final class BatasPembayaran
{
    public const ZONA_WAKTU = 'Asia/Jakarta';

    public const JAM_BATAS = 19;

    /**
     * Hitung batas pembayaran (UTC) dari tanggal pelaksanaan.
     */
    public static function untuk(DateTimeInterface|string $tanggalPelaksanaan): CarbonImmutable
    {
        $tanggal = $tanggalPelaksanaan instanceof DateTimeInterface
            ? $tanggalPelaksanaan->format('Y-m-d')
            : $tanggalPelaksanaan;

        return CarbonImmutable::parse(
            $tanggal.' '.self::JAM_BATAS.':00:00',
            self::ZONA_WAKTU,
        )
            ->subDay()
            ->utc();
    }

    /**
     * Batas pembayaran untuk sebuah pesanan.
     *
     * `batas_pembayaran_pada` sudah dihitung + disimpan saat order dibuat.
     * Data lama yang inkonsisten memerlukan audit + backfill terpisah; jangan
     * menghitung ulang dari `tanggal_pelaksanaan` sebagai pengganti data ini.
     */
    public static function untukPesanan(Pesanan $pesanan): CarbonImmutable
    {
        return CarbonImmutable::instance($pesanan->batas_pembayaran_pada)->utc();
    }

    /**
     * Apakah batas pembayaran pesanan sudah terlewat?
     */
    public static function sudahLewat(
        Pesanan $pesanan,
        ?CarbonInterface $sekarang = null,
    ): bool {
        $sekarang ??= CarbonImmutable::now();

        return $sekarang->greaterThan(self::untukPesanan($pesanan));
    }
}
