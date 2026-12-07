<?php

namespace App\Http\Middleware;

use App\Services\PembatalanOtomatisService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Pemeriksaan batas pembayaran saat pesanan diakses (SKPL FR-32).
 *
 * Penjadwal berkala tetap menjadi jalur utama; middleware ini memastikan
 * status pesanan selalu mutakhir ketika halaman terkait dibuka, tanpa
 * menunggu tick penjadwal berikutnya.
 */
class PeriksaBatasPembayaran
{
    public function __construct(
        private readonly PembatalanOtomatisService $pembatalan,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user !== null) {
            // Admin memeriksa seluruh pesanan; pembeli cukup pesanannya sendiri.
            $this->pembatalan->batalkanKedaluwarsa(
                $user->is_admin ? null : $user->id,
            );
        }

        return $next($request);
    }
}
