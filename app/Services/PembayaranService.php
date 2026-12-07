<?php

namespace App\Services;

use App\Models\Pembayaran;
use App\Models\Pesanan;
use App\Models\RiwayatStatusPesanan;
use App\Support\BatasPembayaran;
use App\Support\Waktu;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use RuntimeException;

/**
 * Alur pembayaran di sisi pembeli (SKPL FR-13, FR-14, FR-17, FR-18, FR-27).
 *
 * Semua perubahan status dilakukan dalam transaksi dengan row lock agar
 * tidak terjadi pembayaran ganda atau pesanan tetap "Diterima" padahal
 * sudah lewat batas.
 *
 * Catatan penting: pembatalan otomatis tetap harus tersimpan meskipun
 * permintaan ditolak. Karena itu pengecekan kedaluwarsa mengembalikan
 * sentinel `null` dari dalam transaksi (sehingga pembatalan ikut commit),
 * lalu pengecualian validasi dilempar setelah transaksi selesai.
 */
final class PembayaranService
{
    public function __construct(
        private readonly MetodePembayaranService $metode,
        private readonly PembatalanOtomatisService $pembatalan,
    ) {}

    /**
     * Tandai pembeli sudah memilih "Jadi Memesan" (FR-13).
     */
    public function konfirmasi(Pesanan $pesanan): Pesanan
    {
        $hasil = DB::transaction(function () use ($pesanan): ?Pesanan {
            $terkunci = $this->kunci($pesanan->pesanan_id);

            if ($this->batalkanBilaKedaluwarsa($terkunci)) {
                return null;
            }

            if ($terkunci->status !== 'Diterima') {
                throw ValidationException::withMessages([
                    'pesanan' => 'Konfirmasi pembayaran hanya tersedia untuk pesanan berstatus Diterima.',
                ]);
            }

            // Idempoten: konfirmasi ulang tidak menggeser waktu konfirmasi.
            if ($terkunci->konfirmasi_bayar_pada === null) {
                $terkunci->update([
                    'konfirmasi_bayar_pada' => Waktu::sekarang(),
                ]);
            }

            return $terkunci->refresh();
        });

        if (! $hasil instanceof Pesanan) {
            throw $this->pesanKedaluwarsa($pesanan);
        }

        return $hasil;
    }

    /**
     * Unggah bukti pembayaran pertama kali (FR-14).
     */
    public function unggahBukti(
        Pesanan $pesanan,
        string $metodeBayar,
        UploadedFile $file,
    ): Pembayaran {
        $hasil = $this->simpanBukti($pesanan, $metodeBayar, $file, false);

        if (! $hasil instanceof Pembayaran) {
            throw $this->pesanKedaluwarsa($pesanan);
        }

        return $hasil;
    }

    /**
     * Unggah ulang bukti setelah ditolak admin (FR-17).
     */
    public function unggahUlangBukti(
        Pesanan $pesanan,
        string $metodeBayar,
        UploadedFile $file,
    ): Pembayaran {
        $hasil = $this->simpanBukti($pesanan, $metodeBayar, $file, true);

        if (! $hasil instanceof Pembayaran) {
            throw $this->pesanKedaluwarsa($pesanan);
        }

        return $hasil;
    }

    /**
     * Batalkan pesanan oleh pembeli (FR-18). Tidak tersedia setelah
     * pembeli mengonfirmasi pembayaran; arahkan ke admin untuk rekonsiliasi.
     */
    public function batalkan(Pesanan $pesanan, ?string $alasan): Pesanan
    {
        $hasil = DB::transaction(function () use ($pesanan, $alasan): ?Pesanan {
            $terkunci = $this->kunci($pesanan->pesanan_id);

            if ($this->batalkanBilaKedaluwarsa($terkunci)) {
                return null;
            }

            if (! in_array($terkunci->status, ['Dibuat', 'Diterima'], true)) {
                throw ValidationException::withMessages([
                    'pesanan' => 'Pesanan ini tidak dapat dibatalkan sendiri.',
                ]);
            }

            if ($terkunci->konfirmasi_bayar_pada !== null) {
                throw ValidationException::withMessages([
                    'pesanan' => 'Pembatalan mandiri tidak tersedia setelah konfirmasi pembayaran. Hubungi admin untuk rekonsiliasi.',
                ]);
            }

            $statusLama = $terkunci->status;

            $terkunci->update([
                'status' => 'Dibatalkan',
                'dibatalkan_pada' => Waktu::sekarang(),
                'dibatalkan_oleh' => 'Pembeli',
                'alasan_pembatalan' => $this->alasanPembatalan($alasan),
            ]);

            RiwayatStatusPesanan::catat(
                $terkunci,
                $statusLama,
                'Dibatalkan',
                'Pembeli',
                $terkunci->pembeli,
                null,
                'Pembeli membatalkan pesanan.',
            );

            return $terkunci->refresh();
        });

        if (! $hasil instanceof Pesanan) {
            throw $this->pesanKedaluwarsa($pesanan);
        }

        return $hasil;
    }

    /**
     * Data yang dibutuhkan halaman pembayaran pembeli.
     *
     * @return array<string, mixed>
     */
    public function ringkasan(Pesanan $pesanan): array
    {
        $kedaluwarsa = BatasPembayaran::sudahLewat($pesanan);

        $adaBuktiMenunggu = $pesanan->pembayaran()
            ->where('status_validasi', 'Menunggu')
            ->exists();

        $sudahKonfirmasi = $pesanan->konfirmasi_bayar_pada !== null;

        $pembayaran = $pesanan->pembayaran()
            ->orderByDesc('pembayaran_id')
            ->get()
            ->map(fn (Pembayaran $bayar): array => [
                'pembayaran_id' => (string) $bayar->pembayaran_id,
                'metode_bayar' => $bayar->metode_bayar,
                'status_validasi' => $bayar->status_validasi,
                'nominal_pembayaran' => $bayar->nominal_pembayaran !== null
                    ? (float) $bayar->nominal_pembayaran
                    : null,
                'referensi_transaksi' => $bayar->referensi_transaksi,
                'diunggah_pada' => Waktu::keIso($bayar->diunggah_pada),
                'divalidasi_pada' => Waktu::keIso($bayar->divalidasi_pada),
                'catatan_validasi' => $bayar->catatan_validasi,
                'aktif' => $bayar->status_validasi === 'Menunggu',
                'instruksi' => $bayar->detail_pembayaran_snapshot,
            ])
            ->values()
            ->all();

        return [
            'pesanan' => [
                'id' => (string) $pesanan->pesanan_id,
                'nomor_pesanan' => $pesanan->nomor_pesanan,
                'status' => $pesanan->status,
                'total_harga' => (float) $pesanan->total_harga,
                'tanggal_pelaksanaan' => $pesanan->tanggal_pelaksanaan->format('Y-m-d'),
                'batas_pembayaran_pada' => BatasPembayaran::untukPesanan($pesanan)
                    ->setTimezone(BatasPembayaran::ZONA_WAKTU)
                    ->toIso8601String(),
                'konfirmasi_bayar_pada' => Waktu::keIso($pesanan->konfirmasi_bayar_pada),
                'kedaluwarsa' => $kedaluwarsa,
            ],
            'pembayaran' => $pembayaran,
            'metode' => $this->metode->daftar(),
            'aksi' => [
                'bisa_konfirmasi' => $pesanan->status === 'Diterima'
                    && ! $sudahKonfirmasi
                    && ! $kedaluwarsa,
                'bisa_unggah' => $pesanan->status === 'Diterima'
                    && $sudahKonfirmasi
                    && ! $kedaluwarsa
                    && ! $adaBuktiMenunggu,
                'bisa_unggah_ulang' => $pesanan->status === 'Bukti Tidak Valid'
                    && ! $kedaluwarsa
                    && ! $adaBuktiMenunggu,
                'bisa_batal' => in_array($pesanan->status, ['Dibuat', 'Diterima'], true)
                    && ! $sudahKonfirmasi
                    && ! $kedaluwarsa,
            ],
        ];
    }

    private function simpanBukti(
        Pesanan $pesanan,
        string $metodeBayar,
        UploadedFile $file,
        bool $ulang,
    ): ?Pembayaran {
        return DB::transaction(function () use ($pesanan, $metodeBayar, $file, $ulang): ?Pembayaran {
            $terkunci = $this->kunci($pesanan->pesanan_id);

            if ($this->batalkanBilaKedaluwarsa($terkunci)) {
                return null;
            }

            $this->pastikanBisaUnggah($terkunci, $ulang);

            $instruksi = $this->metode->instruksi($metodeBayar);

            if ($instruksi === null) {
                throw ValidationException::withMessages([
                    'metode_bayar' => 'Metode pembayaran belum tersedia. Hubungi admin.',
                ]);
            }

            $path = $file->store(
                'bukti-pembayaran/'.$terkunci->pesanan_id,
                'local',
            );

            if (! is_string($path)) {
                throw new RuntimeException('Bukti pembayaran gagal disimpan.');
            }

            $pembayaran = Pembayaran::create([
                'pesanan_id' => $terkunci->pesanan_id,
                'metode_bayar' => $metodeBayar,
                'file_bukti' => $path,
                'status_validasi' => 'Menunggu',
                'diunggah_pada' => Waktu::sekarang(),
                'detail_pembayaran_snapshot' => [
                    ...$instruksi,
                    'diambil_pada' => Waktu::sekarang()->toIso8601String(),
                ],
            ]);

            $statusLama = $terkunci->status;

            $terkunci->update([
                'status' => 'Menunggu Validasi',
            ]);

            RiwayatStatusPesanan::catat(
                $terkunci,
                $statusLama,
                'Menunggu Validasi',
                'Pembeli',
                $terkunci->pembeli,
                null,
                $ulang
                    ? 'Pembeli mengunggah ulang bukti pembayaran.'
                    : 'Pembeli mengunggah bukti pembayaran.',
            );

            return $pembayaran;
        });
    }

    private function pastikanBisaUnggah(Pesanan $pesanan, bool $ulang): void
    {
        $statusDiizinkan = $ulang ? 'Bukti Tidak Valid' : 'Diterima';

        if ($pesanan->status !== $statusDiizinkan) {
            throw ValidationException::withMessages([
                'bukti' => $ulang
                    ? 'Unggah ulang hanya tersedia saat status Bukti Tidak Valid.'
                    : 'Bukti hanya dapat diunggah setelah pesanan diterima.',
            ]);
        }

        if ($pesanan->konfirmasi_bayar_pada === null) {
            throw ValidationException::withMessages([
                'bukti' => 'Konfirmasi pembayaran belum dilakukan.',
            ]);
        }

        $masihMenunggu = $pesanan->pembayaran()
            ->where('status_validasi', 'Menunggu')
            ->exists();

        if ($masihMenunggu) {
            throw ValidationException::withMessages([
                'bukti' => 'Masih ada bukti yang menunggu validasi admin.',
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

    private function pesanKedaluwarsa(Pesanan $pesanan): ValidationException
    {
        return ValidationException::withMessages([
            'pesanan' => BatasPembayaran::sudahLewat($pesanan)
                ? 'Pesanan sudah dibatalkan karena batas pembayaran terlewat.'
                : 'Pesanan sudah dibatalkan.',
        ]);
    }

    private function alasanPembatalan(?string $alasan): string
    {
        $alasan = $alasan !== null ? trim($alasan) : '';

        if ($alasan === '') {
            return 'Dibatalkan oleh pembeli.';
        }

        return mb_substr($alasan, 0, 255);
    }

    private function kunci(int $pesananId): Pesanan
    {
        return Pesanan::query()
            ->lockForUpdate()
            ->findOrFail($pesananId);
    }
}
