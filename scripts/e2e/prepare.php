<?php

use Illuminate\Support\Facades\DB;

require __DIR__.'/../../vendor/autoload.php';

$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$menuId = DB::table('menu')
    ->whereNull('deleted_at')
    ->orderBy('menu_id')
    ->value('menu_id');

if ($menuId === null) {
    throw new RuntimeException('Menu E2E tidak ditemukan.');
}

$additionalIds = DB::table('additional_item')
    ->where('aktif', true)
    ->pluck('additional_id');

if ($additionalIds->count() !== 4) {
    throw new RuntimeException('Keempat additional item aktif wajib tersedia.');
}

$now = now();

foreach ($additionalIds as $additionalId) {
    DB::table('menu_additional_item')->updateOrInsert(
        [
            'menu_id' => $menuId,
            'additional_id' => $additionalId,
        ],
        [
            'created_at' => $now,
            'updated_at' => $now,
        ],
    );
}
