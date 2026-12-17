<?php

namespace App\Services;

/**
 * Menyediakan daftar metode pembayaran manual yang siap dipakai.
 *
 * Satu-satunya sumber data QRIS/BCA adalah `config/pacotta.php`
 * (`payment_methods`) sebagaimana sudah ditetapkan repo. Metode yang
 * konfigurasinya belum lengkap tidak ditampilkan: jangan pernah menampilkan
 * QRIS atau nomor rekening kosong/palsu kepada pembeli.
 */
final class MetodePembayaranService
{
    public const QRIS = 'QRIS';

    public const BCA_TRANSFER = 'BCA_TRANSFER';

    /**
     * Daftar metode yang siap dipakai beserta snapshot instruksinya.
     *
     * @return list<array<string, mixed>>
     */
    public function daftar(): array
    {
        $hasil = [];

        foreach ($this->urutanMetode() as $metode) {
            $instruksi = $this->dariKonfigurasi($metode);

            if ($instruksi !== null) {
                $hasil[] = $instruksi;
            }
        }

        return $hasil;
    }

    /**
     * Instruksi untuk satu metode, atau `null` bila metode tidak tersedia.
     *
     * @return array<string, mixed>|null
     */
    public function instruksi(string $metode): ?array
    {
        return $this->dariKonfigurasi($metode);
    }

    /**
     * @return list<string>
     */
    public function urutanMetode(): array
    {
        return [
            self::QRIS,
            self::BCA_TRANSFER,
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function dariKonfigurasi(string $metode): ?array
    {
        if ($metode === self::QRIS) {
            $gambar = $this->teks('pacotta.payment_methods.qris_image_path');

            if (
                $gambar === null
                || ! is_file(public_path(ltrim($gambar, '/')))
            ) {
                return null;
            }

            return [
                'metode_bayar' => self::QRIS,
                'nama_tampilan' => 'QRIS',
                'qr_image_path' => $gambar,
            ];
        }

        if ($metode === self::BCA_TRANSFER) {
            $namaPemilik = $this->teks('pacotta.payment_methods.bca_account_name');
            $nomorRekening = $this->teks('pacotta.payment_methods.bca_account_number');

            if ($namaPemilik === null || $nomorRekening === null) {
                return null;
            }

            return [
                'metode_bayar' => self::BCA_TRANSFER,
                'nama_tampilan' => 'Transfer BCA',
                'nama_bank' => 'BCA',
                'nama_pemilik_rekening' => $namaPemilik,
                'nomor_rekening' => $nomorRekening,
                'instruksi' => $this->teks('pacotta.payment_methods.bca_instructions'),
            ];
        }

        return null;
    }

    private function teks(string $kunci): ?string
    {
        $nilai = config($kunci);

        if (! is_string($nilai)) {
            return null;
        }

        $nilai = trim($nilai);

        return $nilai !== '' ? $nilai : null;
    }
}
