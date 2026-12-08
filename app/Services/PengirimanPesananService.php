<?php

namespace App\Services;

use App\Models\Pesanan;
use App\Models\RiwayatStatusPesanan;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Fulfillment pesanan setelah pembayaran dinyatakan valid.
 *
 * `Diproses` → `Dikirim` (delivery) atau `Diambil` (pick_up),
 * lalu `Dikirim`/`Diambil` → `Selesai`. Semua update + history atomik.
 */
final class PengirimanPesananService
{
    /** @var list<string> */
    public const STATUS_SIAP_SELESAI = [
        'Dikirim',
        'Diambil',
    ];

    public function kirim(
        Pesanan $pesanan,
        User $admin,
        ?string $tautanPengiriman = null,
    ): Pesanan {
        $this->pastikanAdmin($admin);

        return DB::transaction(function () use ($pesanan, $admin, $tautanPengiriman): Pesanan {
            $terkunci = $this->kunci($pesanan);

            if ($terkunci->status !== 'Diproses') {
                throw ValidationException::withMessages([
                    'pesanan' => 'Kirim pesanan hanya dapat dilakukan saat pesanan berstatus Diproses.',
                ]);
            }

            $statusLama = $terkunci->status;
            $pickUp = $terkunci->metode_pengambilan === 'pick_up';
            $statusBaru = $pickUp ? 'Diambil' : 'Dikirim';
            $update = ['status' => $statusBaru];

            if (! $pickUp) {
                $update['tautan_pengiriman'] = $this->tautanPengiriman($tautanPengiriman);
            }

            $terkunci->update($update);

            RiwayatStatusPesanan::catat(
                $terkunci,
                $statusLama,
                $statusBaru,
                'Admin',
                admin: $admin,
                keterangan: $pickUp
                    ? 'Kue siap diambil.'
                    : 'Pesanan dikirim melalui Shopee Instant.',
            );

            return $terkunci->refresh();
        });
    }

    public function selesai(Pesanan $pesanan, User $admin): Pesanan
    {
        $this->pastikanAdmin($admin);

        return DB::transaction(function () use ($pesanan, $admin): Pesanan {
            $terkunci = $this->kunci($pesanan);

            if (! in_array($terkunci->status, self::STATUS_SIAP_SELESAI, true)) {
                throw ValidationException::withMessages([
                    'pesanan' => 'Pesanan selesai hanya dapat dilakukan setelah pesanan Dikirim atau Diambil.',
                ]);
            }

            $statusLama = $terkunci->status;

            $terkunci->update(['status' => 'Selesai']);

            RiwayatStatusPesanan::catat(
                $terkunci,
                $statusLama,
                'Selesai',
                'Admin',
                admin: $admin,
                keterangan: 'Serah terima pesanan dikonfirmasi.',
            );

            return $terkunci->refresh();
        });
    }

    private function pastikanAdmin(User $admin): void
    {
        if (! $admin->is_admin) {
            abort(403);
        }
    }

    private function kunci(Pesanan $pesanan): Pesanan
    {
        return Pesanan::query()
            ->lockForUpdate()
            ->findOrFail($pesanan->pesanan_id);
    }

    private function tautanPengiriman(?string $tautanPengiriman): string
    {
        $tautan = trim((string) $tautanPengiriman);

        if ($tautan === '') {
            throw ValidationException::withMessages([
                'tautan_pengiriman' => 'Link jasa pengiriman Shopee Instant wajib diisi.',
            ]);
        }

        if (filter_var($tautan, FILTER_VALIDATE_URL) === false) {
            throw ValidationException::withMessages([
                'tautan_pengiriman' => 'Link jasa pengiriman harus berupa URL yang valid.',
            ]);
        }

        if (mb_strlen($tautan) > 255) {
            throw ValidationException::withMessages([
                'tautan_pengiriman' => 'Link jasa pengiriman maksimal 255 karakter.',
            ]);
        }

        return $tautan;
    }
}
