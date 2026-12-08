<?php

namespace Tests\Feature\Pembayaran;

use App\Support\BatasPembayaran;
use Carbon\CarbonImmutable;

class BatasPembayaranTest extends PembayaranTestCase
{
    public function test_batas_adalah_h_minus_satu_pukul_19_wib(): void
    {
        $batas = BatasPembayaran::untuk('2026-12-10');

        $this->assertSame(
            '2026-12-09T19:00:00+07:00',
            $batas->setTimezone('Asia/Jakarta')->toIso8601String(),
        );

        // Disimpan/dibandingkan dalam UTC agar konsisten dengan config app.
        $this->assertSame('2026-12-09T12:00:00+00:00', $batas->toIso8601String());
    }

    public function test_memakai_batas_pembayaran_pada_terpenuhi_bukan_menghitung_ulang_dari_tanggal(): void
    {
        $pesanan = $this->pesanan($this->pembeli(), [
            'tanggal_pelaksanaan' => '2026-12-10',
            'batas_pembayaran_pada' => BatasPembayaran::untuk('2026-12-10'),
        ]);

        $stored = CarbonImmutable::parse('2026-12-08T12:00:00+00:00');
        $pesanan->batas_pembayaran_pada = $stored;
        $pesanan->tanggal_pelaksanaan = CarbonImmutable::parse('2026-12-30');

        $this->assertSame(
            $stored->getTimestamp(),
            BatasPembayaran::untukPesanan($pesanan)->getTimestamp(),
        );
    }

    public function test_tepat_19_wib_masih_diperbolehkan_dan_sedetik_setelahnya_ditolak(): void
    {
        $pesanan = $this->pesanan($this->pembeli(), [
            'tanggal_pelaksanaan' => '2026-12-10',
            'batas_pembayaran_pada' => BatasPembayaran::untuk('2026-12-10'),
        ]);

        try {
            CarbonImmutable::setTestNow(
                CarbonImmutable::parse('2026-12-09 18:59:59', 'Asia/Jakarta'),
            );
            $this->assertFalse(BatasPembayaran::sudahLewat($pesanan));

            CarbonImmutable::setTestNow(
                CarbonImmutable::parse('2026-12-09 19:00:00', 'Asia/Jakarta'),
            );
            $this->assertFalse(BatasPembayaran::sudahLewat($pesanan));

            CarbonImmutable::setTestNow(
                CarbonImmutable::parse('2026-12-09 19:00:01', 'Asia/Jakarta'),
            );
            $this->assertTrue(BatasPembayaran::sudahLewat($pesanan));
        } finally {
            CarbonImmutable::setTestNow();
        }
    }
}
