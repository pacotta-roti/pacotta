<?php

namespace Tests\Feature\Pembayaran;

use Illuminate\Console\Scheduling\Event;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SchedulerRegistrationTest extends TestCase
{
    use RefreshDatabase;
    public function test_pembatalan_kedaluwarsa_scheduled_once_every_minute_without_overlapping(): void
    {
        $events = app(Schedule::class)->events();

        $matching = array_values(array_filter(
            $events,
            fn (Event $event): bool => str_contains((string) $event->command, 'pembayaran:batalkan-kedaluwarsa'),
        ));

        $this->assertCount(1, $matching);
        $this->assertSame('* * * * *', $matching[0]->expression);
        $this->assertTrue($matching[0]->withoutOverlapping);
    }

    public function test_wb_sys_005_command_batalkan_kedaluwarsa_bisa_dijalankan_langsung(): void
    {
        $this->artisan('pembayaran:batalkan-kedaluwarsa')
            ->expectsOutput('0 pesanan dibatalkan otomatis karena melewati batas pembayaran.')
            ->assertExitCode(0);
    }
}
