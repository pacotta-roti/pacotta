<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// FR-32: pembatalan otomatis saat batas pembayaran (H-1 19.00 WIB) terlewat.
Schedule::command('pembayaran:batalkan-kedaluwarsa')
    ->everyMinute()
    ->withoutOverlapping();
