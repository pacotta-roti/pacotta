<?php

use App\Models\AdditionalItem;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $additionalIds = DB::table('additional_item')
            ->whereIn('kode', AdditionalItem::FIXED_KODES)
            ->pluck('additional_id')
            ->map(fn ($id): int => (int) $id)
            ->values()
            ->all();

        if ($additionalIds === []) {
            return;
        }

        $menuIds = DB::table('menu')
            ->whereNull('deleted_at')
            ->pluck('menu_id')
            ->map(fn ($id): int => (int) $id)
            ->values()
            ->all();

        if ($menuIds === []) {
            return;
        }

        $now = now();
        $rows = [];

        foreach ($menuIds as $menuId) {
            foreach ($additionalIds as $additionalId) {
                $rows[] = [
                    'menu_id' => $menuId,
                    'additional_id' => $additionalId,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }
        }

        DB::table('menu_additional_item')->insertOrIgnore($rows);
    }

    public function down(): void
    {
        // Cannot distinguish pivot rows created here from pre-existing rows.
    }
};
