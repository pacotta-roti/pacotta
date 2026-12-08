<?php

namespace App\Services;

use App\Models\Pembayaran;
use App\Models\Pesanan;
use App\Models\RiwayatStatusPesanan;
use App\Support\BatasPembayaran;
use App\Support\Waktu;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;

/**
 * Alur pembayaran sisi pembeli.
 *
 * Order status tetap `Diterima`; validasi hanya berubah pada record attempt.
 * Semua perubahan sensitif memakai transaction + row lock + recheck.
 */
final class PembayaranService
{
    public function __construct(
        private readonly MetodePembayaranService $metode,
        private readonly PembatalanOtomatisService $pembatalan,
    ) {}

    /**
     * Backward-compatible konfirmasi; upload proof juga menyetel timestamp ini.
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
     * Unggah bukti pembayaran pertama kali.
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
     * Unggah ulang bukti setelah attempt terbaru ditolak admin.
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
     * Batalkan pesanan oleh pembeli. Tidak tersedia setelah ada proof.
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

            $sudahAdaBukti = $terkunci->pembayaran()->exists();

            if ($sudahAdaBukti) {
                throw ValidationException::withMessages([
                    'pesanan' => 'Pembatalan mandiri tidak tersedia setelah pernah upload bukti pembayaran.',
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

        $pembayaranAttempts = $pesanan->pembayaran()
            ->orderByDesc('pembayaran_id')
            ->get();

        $attemptTerbaru = $pembayaranAttempts->first();
        $adaBukti = $pembayaranAttempts->isNotEmpty();
        $adaBuktiMenunggu = $pembayaranAttempts->contains(
            fn (Pembayaran $bayar): bool => $bayar->status_validasi === 'Menunggu',
        );
        $adaBuktiValid = $pembayaranAttempts->contains(
            fn (Pembayaran $bayar): bool => $bayar->status_validasi === 'Valid',
        );

        $pembayaran = $pembayaranAttempts
            ->map(fn (Pembayaran $bayar): array => [
                'pembayaran_id' => (string) $bayar->pembayaran_id,
                'metode_bayar' => $bayar->metode_bayar,
                'status_validasi' => $bayar->status_validasi,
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
                    && $pesanan->konfirmasi_bayar_pada === null
                    && ! $kedaluwarsa,
                'bisa_unggah' => $pesanan->status === 'Diterima'
                    && ! $kedaluwarsa
                    && ! $adaBukti,
                'bisa_unggah_ulang' => $pesanan->status === 'Diterima'
                    && ! $kedaluwarsa
                    && ! $adaBuktiMenunggu
                    && ! $adaBuktiValid
                    && $attemptTerbaru instanceof Pembayaran
                    && $attemptTerbaru->status_validasi === 'Tidak Valid',
                'bisa_batal' => in_array($pesanan->status, ['Dibuat', 'Diterima'], true)
                    && ! $adaBukti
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
        $path = null;

        try {
            return DB::transaction(function () use ($pesanan, $metodeBayar, $file, $ulang, &$path): ?Pembayaran {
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

                $storedPath = $file->store(
                    'bukti-pembayaran/'.$terkunci->pesanan_id,
                    'local',
                );

                if (! is_string($storedPath) || $storedPath === '') {
                    throw new RuntimeException('Bukti pembayaran gagal disimpan.');
                }

                $path = $storedPath;

                $diunggahPada = Waktu::sekarang();

                $pembayaran = Pembayaran::create([
                    'pesanan_id' => $terkunci->pesanan_id,
                    'metode_bayar' => $metodeBayar,
                    'file_bukti' => $storedPath,
                    'status_validasi' => 'Menunggu',
                    'diunggah_pada' => $diunggahPada,
                    'detail_pembayaran_snapshot' => [
                        ...$instruksi,
                        'diambil_pada' => $diunggahPada->toIso8601String(),
                    ],
                ]);

                // `konfirmasi_bayar_pada` = first proof; order status unchanged.
                if ($terkunci->konfirmasi_bayar_pada === null) {
                    $terkunci->update([
                        'konfirmasi_bayar_pada' => $diunggahPada,
                    ]);
                }

                return $pembayaran;
            });
        } catch (Throwable $exception) {
            if ($path !== null) {
                Storage::disk('local')->delete($path);
            }

            throw $exception;
        }
    }

    private function pastikanBisaUnggah(Pesanan $pesanan, bool $ulang): void
    {
        if ($pesanan->status !== 'Diterima') {
            throw ValidationException::withMessages([
                'bukti' => $ulang
                    ? 'Unggah ulang hanya tersedia untuk pesanan Diterima.'
                    : 'Bukti hanya dapat diunggah setelah pesanan diterima.',
            ]);
        }

        $attempts = $pesanan->pembayaran()
            ->orderByDesc('pembayaran_id')
            ->get();

        if ($attempts->contains(fn (Pembayaran $bayar): bool => $bayar->status_validasi === 'Menunggu')) {
            throw ValidationException::withMessages([
                'bukti' => 'Masih ada bukti yang menunggu validasi admin.',
            ]);
        }

        if ($attempts->contains(fn (Pembayaran $bayar): bool => $bayar->status_validasi === 'Valid')) {
            throw ValidationException::withMessages([
                'bukti' => 'Pembayaran sudah valid; tidak ada upload bukti baru.',
            ]);
        }

        /** @var Pembayaran|null $attemptTerbaru */
        $attemptTerbaru = $attempts->first();

        if ($ulang) {
            if (! $attemptTerbaru instanceof Pembayaran || $attemptTerbaru->status_validasi !== 'Tidak Valid') {
                throw ValidationException::withMessages([
                    'bukti' => 'Unggah ulang hanya tersedia setelah attempt terbaru Tidak Valid.',
                ]);
            }
        } elseif ($attempts->isNotEmpty()) {
            throw ValidationException::withMessages([
                'bukti' => $attemptTerbaru?->status_validasi === 'Tidak Valid'
                    ? 'Unggah ulang hanya tersedia melalui endpoint unggah ulang.'
                    : 'Bukti untuk pesanan ini sudah pernah diunggah.',
            ]);
        }
    }

    /**
     * Batalkan pesanan bila batas pembayaran sudah lewat.
     *
     * @return bool `true` bila pesanan berstatus Dibatalkan dan proses dihentikan.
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
