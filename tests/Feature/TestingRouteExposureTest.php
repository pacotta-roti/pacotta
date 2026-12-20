<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TestingRouteExposureTest extends TestCase
{
    use RefreshDatabase;

    public function test_route_e2e_hanya_terdaftar_saat_environment_testing(): void
    {
        $this->assertSame('testing', app()->environment());

        $this->postJson('/_e2e/time', ['now' => now()->toIso8601String()])
            ->assertOk()
            ->assertJsonStructure(['now', 'now_jakarta']);

        $this->postJson('/_e2e/run-expiry-scheduler')
            ->assertOk()
            ->assertJsonStructure(['output']);

        // Bukti guard source-level: routes hanya didaftarkan saat app()->environment('testing').
        $routesSource = file_get_contents(base_path('routes/web.php'));
        $this->assertIsString($routesSource);
        $this->assertStringContainsString("if (app()->environment('testing')) {", $routesSource);
        $this->assertStringContainsString("Route::post('/_e2e/time'", $routesSource);
        $this->assertStringContainsString("Route::post('/_e2e/run-expiry-scheduler'", $routesSource);
    }
}
