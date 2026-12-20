<?php

namespace Tests\Unit;

use App\Support\Waktu;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class WaktuTest extends TestCase
{
    public function test_wb_sys_006_sekarang_menggunakan_cache_e2e_now_saat_testing_dan_fallback_utc(): void
    {
        Cache::forget('e2e.now');

        $now = Waktu::sekarang();
        $this->assertSame('UTC', $now->timezoneName);

        Cache::put('e2e.now', '2026-12-08 10:00:00+07:00');
        $fromCache = Waktu::sekarang();
        $this->assertSame('2026-12-08T03:00:00+00:00', $fromCache->toIso8601String());
        Cache::forget('e2e.now');

        if (! app()->environment('testing')) {
            $this->markTestIncomplete('Cabang non-testing Waktu::sekarang() tidak bisa diverifikasi aman karena env proses test adalah testing.');
        }

        // Cabang non-testing butuh perubahan APP_ENV proses yang tidak aman di test ini.
        $this->markTestIncomplete('Cabang non-testing Waktu::sekarang() (tanpa cache e2e.now) tidak diverifikasi karena mengubah env runtime dapat bocor ke test lain.');
    }
}
