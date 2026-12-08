<?php

namespace Tests\Feature\Pembayaran;

use App\Models\Pembayaran;
use App\Models\Pesanan;
use App\Models\RiwayatStatusPesanan;
use App\Models\User;
use App\Services\PembatalanOtomatisService;
use App\Support\BatasPembayaran;
use App\Support\Waktu;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Artisan;

class PembatalanOtomatisPhase5Test extends PembayaranTestCase
{
    public function test_batas_scheduler_18_59_59_19_00_00_19_00_01_wib(): void
    {
        $pesanan = $this->pesananDibatalkanKandidat('Diterima');
        $deadline = BatasPembayaran::untukPesanan($pesanan);

        try {
            CarbonImmutable::setTestNow($deadline->subSecond());
            Artisan::call('pembayaran:batalkan-kedaluwarsa');
            $this->assertSame('Diterima', $pesanan->fresh()->status);
            $this->assertSame(0, $this->historyCount($pesanan, 'Dibatalkan'));

            CarbonImmutable::setTestNow($deadline);
            Artisan::call('pembayaran:batalkan-kedaluwarsa');
            $this->assertSame('Diterima', $pesanan->fresh()->status);
            $this->assertSame(0, $this->historyCount($pesanan, 'Dibatalkan'));

            CarbonImmutable::setTestNow($deadline->addSecond());
            Artisan::call('pembayaran:batalkan-kedaluwarsa');
            $this->assertSame('Dibatalkan', $pesanan->fresh()->status);
            $this->assertSame(1, $this->historyCount($pesanan, 'Dibatalkan'));
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_dibuat_dan_diterima_dibatalkan_hanya_saat_expired_dan_no_proof_diterima(): void
    {
        $pembeli = $this->pembeli();
        $dibuat = $this->pesananDibatalkanKandidat('Dibuat', $pembeli);
        $diterima = $this->pesananDibatalkanKandidat('Diterima', $pembeli);
        $deadline = BatasPembayaran::untukPesanan($dibuat);

        try {
            CarbonImmutable::setTestNow($deadline->addSecond());
            Artisan::call('pembayaran:batalkan-kedaluwarsa');

            $this->assertSame('Dibatalkan', $dibuat->fresh()->status);
            $this->assertSame('Dibatalkan', $diterima->fresh()->status);
            $this->assertSame('Sistem', $dibuat->fresh()->dibatalkan_oleh);
            $this->assertSame('Sistem', $diterima->fresh()->dibatalkan_oleh);
            $this->assertNotNull($dibuat->fresh()->dibatalkan_pada);
            $this->assertNotNull($diterima->fresh()->dibatalkan_pada);
            $this->assertNotSame('Kedaluwarsa', $dibuat->fresh()->status);
            $this->assertNotSame('Kedaluwarsa', $diterima->fresh()->status);
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_diterima_tidak_dibatalkan_bila_proof_menunggu_tepat_waktu(): void
    {
        $pesanan = $this->pesananDibatalkanKandidat('Diterima');
        $deadline = BatasPembayaran::untukPesanan($pesanan);
        $payment = Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Menunggu',
            'diunggah_pada' => $deadline,
        ]);
        $before = $payment->fresh()->getAttributes();

        try {
            CarbonImmutable::setTestNow($deadline->addDay());
            Artisan::call('pembayaran:batalkan-kedaluwarsa');

            $this->assertSame('Diterima', $pesanan->fresh()->status);
            $this->assertSame($before, $payment->fresh()->getAttributes());
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_diterima_dibatalkan_bila_attempt_terbaru_tidak_valid(): void
    {
        $pesanan = $this->pesananDibatalkanKandidat('Diterima');
        $deadline = BatasPembayaran::untukPesanan($pesanan);

        Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Menunggu',
            'diunggah_pada' => $deadline->subMinute(),
        ]);
        $payment = Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Tidak Valid',
            'diunggah_pada' => $deadline->subSecond(),
            'divalidasi_pada' => $deadline->subSecond(),
            'catatan_validasi' => 'Bukti tidak terbaca.',
        ]);
        $before = $payment->fresh()->getAttributes();

        try {
            CarbonImmutable::setTestNow($deadline->addMinute());
            Artisan::call('pembayaran:batalkan-kedaluwarsa');

            $this->assertSame('Dibatalkan', $pesanan->fresh()->status);
            $this->assertSame($before, $payment->fresh()->getAttributes());
            $this->assertSame(1, Pembayaran::query()->where('pesanan_id', $pesanan->pesanan_id)->where('status_validasi', 'Menunggu')->count());
            $this->assertSame(0, Pembayaran::query()->where('pesanan_id', $pesanan->pesanan_id)->where('status_validasi', 'Kedaluwarsa')->count());
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_diterima_dibatalkan_bila_attempt_menunggu_terbaru_terlambat(): void
    {
        $pesanan = $this->pesananDibatalkanKandidat('Diterima');
        $deadline = BatasPembayaran::untukPesanan($pesanan);

        Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Menunggu',
            'diunggah_pada' => $deadline->subMinute(),
        ]);
        Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Menunggu',
            'diunggah_pada' => $deadline->addMinute(),
        ]);

        try {
            CarbonImmutable::setTestNow($deadline->addMinutes(2));
            Artisan::call('pembayaran:batalkan-kedaluwarsa');
            $this->assertSame('Dibatalkan', $pesanan->fresh()->status);
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_diterima_tidak_dibatalkan_bila_retry_menunggu_terbaru_tepat_waktu(): void
    {
        // Ini memeriksa attempt terbaru, bukan mencari satu attempt lama yang menyelamatkan order.
        $pesanan = $this->pesananDibatalkanKandidat('Diterima');
        $deadline = BatasPembayaran::untukPesanan($pesanan);

        Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Tidak Valid',
            'diunggah_pada' => $deadline->subMinutes(2),
        ]);
        Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_validasi' => 'Menunggu',
            'diunggah_pada' => $deadline->subMinute(),
        ]);

        try {
            CarbonImmutable::setTestNow($deadline->addMinute());
            Artisan::call('pembayaran:batalkan-kedaluwarsa');
            // Latest attempt `Menunggu` timely, bukan `Menunggu` late: order masih dilindungi.
            $this->assertSame('Diterima', $pesanan->fresh()->status);
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_status_lain_tidak_dibatalkan_dan_terminal_tidak_diulang(): void
    {
        $pembeli = $this->pembeli();
        $protected = [
            'Diproses',
            'Dikirim',
            'Diambil',
            'Selesai',
            'Ditolak',
            'Dibatalkan',
        ];
        $orders = [];

        foreach ($protected as $status) {
            $order = $this->pesananDibatalkanKandidat($status, $pembeli);
            $orders[$status] = $order;
        }

        // `Ditolak` + `Dibatalkan` perlu history terminal lama, pastikan tidak menambah lagi.
        foreach (['Ditolak', 'Dibatalkan'] as $status) {
            RiwayatStatusPesanan::create([
                'pesanan_id' => $orders[$status]->pesanan_id,
                'status_lama' => 'Dibuat',
                'status_baru' => $status,
                'diubah_oleh' => 'Admin',
                'pembeli_id' => null,
                'admin_id' => null,
                'keterangan' => null,
                'diubah_pada' => Waktu::sekarang(),
            ]);
        }

        $historyBefore = RiwayatStatusPesanan::query()->count();

        try {
            CarbonImmutable::setTestNow(Waktu::sekarang()->addYear());
            Artisan::call('pembayaran:batalkan-kedaluwarsa');
            Artisan::call('pembayaran:batalkan-kedaluwarsa');

            foreach ($orders as $status => $order) {
                $this->assertSame($status, $order->fresh()->status);
            }

            $this->assertSame($historyBefore, RiwayatStatusPesanan::query()->count());
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_dua_scheduler_run_paralel_sekuensial_tidak_menambah_history_ganda_dan_append_only(): void
    {
        $pesanan = $this->pesananDibatalkanKandidat('Diterima');
        $deadline = BatasPembayaran::untukPesanan($pesanan);
        RiwayatStatusPesanan::create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_lama' => null,
            'status_baru' => 'Dibuat',
            'diubah_oleh' => 'Pembeli',
            'pembeli_id' => $pesanan->pembeli_id,
            'admin_id' => null,
            'keterangan' => 'Pesanan dibuat.',
            'diubah_pada' => $deadline->subDay(),
        ]);

        try {
            CarbonImmutable::setTestNow($deadline->addSecond());

            // Tidak ada scheduler run paralel dengan pcntl di Windows; dua run dalam
            // transaksi berurutan memverifikasi recheck + idempotency. Lock DB di
            // service menjaga concurrency ketika MySQL dipakai.
            $first = app(PembatalanOtomatisService::class)->batalkanKedaluwarsa();
            $second = app(PembatalanOtomatisService::class)->batalkanKedaluwarsa();

            $this->assertSame(1, $first);
            $this->assertSame(0, $second);
            $this->assertSame(2, RiwayatStatusPesanan::query()->where('pesanan_id', $pesanan->pesanan_id)->count());
            $this->assertSame(1, $this->historyCount($pesanan, 'Dibatalkan'));
            $this->assertSame(1, RiwayatStatusPesanan::query()->where('pesanan_id', $pesanan->pesanan_id)->whereNull('status_lama')->where('status_baru', 'Dibuat')->count());

            $transition = RiwayatStatusPesanan::query()
                ->where('pesanan_id', $pesanan->pesanan_id)
                ->where('status_baru', 'Dibatalkan')
                ->sole();
            $this->assertSame('Diterima', $transition->status_lama);
            $this->assertSame('Sistem', $transition->diubah_oleh);
            $this->assertNotNull($transition->diubah_pada);
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_riwayat_status_tidak_dapat_diubah(): void
    {
        $history = $this->historyBaru();

        $this->expectException(\RuntimeException::class);
        $history->update(['keterangan' => 'Diubah.']);
    }

    public function test_riwayat_status_tidak_dapat_dihapus(): void
    {
        $history = $this->historyBaru();

        $this->expectException(\RuntimeException::class);
        $history->delete();
    }

    private function historyBaru(): RiwayatStatusPesanan
    {
        $pesanan = $this->pesananDibatalkanKandidat('Dibuat');

        return RiwayatStatusPesanan::create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_lama' => null,
            'status_baru' => 'Dibuat',
            'diubah_oleh' => 'Pembeli',
            'pembeli_id' => $pesanan->pembeli_id,
            'admin_id' => null,
            'keterangan' => null,
            'diubah_pada' => Waktu::sekarang(),
        ]);
    }

    private function pesananDibatalkanKandidat(string $status, ?User $pembeli = null): Pesanan
    {
        $pembeli ??= $this->pembeli();

        return $this->pesanan($pembeli, [
            'status' => $status,
            'tanggal_pelaksanaan' => $this->tanggalHariIni(),
            'total_harga' => 100000,
        ]);
    }

    private function historyCount(Pesanan $pesanan, string $statusBaru): int
    {
        return RiwayatStatusPesanan::query()
            ->where('pesanan_id', $pesanan->pesanan_id)
            ->where('status_baru', $statusBaru)
            ->count();
    }
}
