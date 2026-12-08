<?php

namespace App\Console\Commands;

use App\Services\PembatalanOtomatisService;
use Illuminate\Console\Command;

/**
 * Jalur penjadwal untuk FR-32 (pembatalan otomatis H-1 19.00 WIB).
 */
class BatalkanPesananKedaluwarsa extends Command
{
    protected $signature = 'pembayaran:batalkan-kedaluwarsa';

    protected $description = 'Batalkan pesanan melewati batas pembayaran H-1 19.00 WIB tanpa membatalkan proof timely yang masih menunggu validasi.';

    public function handle(PembatalanOtomatisService $pembatalan): int
    {
        $jumlah = $pembatalan->batalkanKedaluwarsa();

        $this->info("{$jumlah} pesanan dibatalkan otomatis karena melewati batas pembayaran.");

        return self::SUCCESS;
    }
}
