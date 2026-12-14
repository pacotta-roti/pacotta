<?php

namespace Tests\Feature;

use App\Models\AdditionalItem;
use App\Models\Menu;
use App\Services\MenuSerializer;
use Database\Seeders\AdditionalItemSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdditionalItemTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeder_inserts_confirmed_prices_and_descriptions(): void
    {
        // Hapus baris hasil migrasi agar jalur insert seeder benar-benar diuji.
        AdditionalItem::query()
            ->where('kode', AdditionalItem::SIMPLE_DESIGN_KODE)
            ->delete();

        config([
            'pacotta.additional_item_prices.LILIN' => 2500,
            'pacotta.additional_item_prices.PISAU_KUE' => 3000,
            'pacotta.additional_item_prices.KARTU_UCAPAN' => 15000,
            'pacotta.additional_item_prices.PAPER_BAG' => 2000,
            'pacotta.additional_item_prices.SIMPLE_DESIGN' => 6000,
        ]);

        (new AdditionalItemSeeder)->run();

        $expected = [
            'LILIN' => ['harga' => 2500.0, 'deskripsi' => '1pc rosegold swirld candle'],
            'PISAU_KUE' => ['harga' => 3000.0, 'deskripsi' => '1pc knife and 2 mini candles'],
            'KARTU_UCAPAN' => ['harga' => 15000.0, 'deskripsi' => 'Include transparent box 20x20 cm, 2 mini candles, ribbon, and gift card'],
            'PAPER_BAG' => ['harga' => 2000.0, 'deskripsi' => '1pc mini paperbag'],
            'SIMPLE_DESIGN' => ['harga' => 6000.0, 'deskripsi' => 'Simple design on cookie/fudgy, include text, ribbon, and gift card'],
        ];

        foreach ($expected as $kode => $values) {
            $additional = AdditionalItem::query()->where('kode', $kode)->firstOrFail();

            $this->assertSame($values['harga'], (float) $additional->harga_default);
            $this->assertSame($values['deskripsi'], $additional->deskripsi);
            $this->assertTrue($additional->aktif);
        }
    }

    public function test_seeder_backfills_empty_description_without_overwriting_existing_one(): void
    {
        AdditionalItem::create([
            'kode' => 'LILIN',
            'nama_item' => 'Rosegold candle',
            'deskripsi' => 'Deskripsi dari toko',
            'harga_default' => 2500,
            'aktif' => true,
        ]);

        AdditionalItem::create([
            'kode' => 'PAPER_BAG',
            'nama_item' => 'Paperbag',
            'deskripsi' => null,
            'harga_default' => 2000,
            'aktif' => true,
        ]);

        (new AdditionalItemSeeder)->run();

        $this->assertSame(
            'Deskripsi dari toko',
            AdditionalItem::query()->where('kode', 'LILIN')->firstOrFail()->deskripsi,
        );

        $this->assertSame(
            '1pc mini paperbag',
            AdditionalItem::query()->where('kode', 'PAPER_BAG')->firstOrFail()->deskripsi,
        );
    }

    public function test_product_serializer_exposes_additional_item_description(): void
    {
        $menu = Menu::create([
            'nama_menu' => 'Menu Test',
            'deskripsi' => 'Menu test',
            'harga_dasar' => 50000,
            'gambar_menu' => null,
            'kategori' => 'Cake',
            'tersedia' => true,
        ]);

        $additional = AdditionalItem::create([
            'kode' => 'PAPER_BAG',
            'nama_item' => 'Paperbag',
            'deskripsi' => '1pc mini paperbag',
            'harga_default' => 2000,
            'aktif' => true,
        ]);

        $menu->additionalItems()->attach($additional);

        $product = MenuSerializer::product($menu->refresh());

        $this->assertSame('1pc mini paperbag', $product['additionalItems'][0]['description']);
        $this->assertSame('Paperbag', $product['additionalItems'][0]['label']);
        $this->assertSame(2000.0, $product['additionalItems'][0]['price']);
    }

    public function test_price_sync_migration_updates_confirmed_prices_and_keeps_existing_description(): void
    {
        $lilin = AdditionalItem::create([
            'kode' => 'LILIN',
            'nama_item' => 'Rosegold candle',
            'deskripsi' => 'Deskripsi manual toko',
            'harga_default' => 9999,
            'aktif' => true,
        ]);

        $giftPackage = AdditionalItem::create([
            'kode' => 'KARTU_UCAPAN',
            'nama_item' => 'Gift package',
            'deskripsi' => null,
            'harga_default' => 0,
            'aktif' => true,
        ]);

        $migration = require database_path(
            'migrations/2026_12_12_000003_sync_additional_item_prices_and_descriptions.php'
        );

        $migration->up();
        $migration->up();

        $this->assertSame(2500.0, (float) $lilin->fresh()->harga_default);
        $this->assertSame('Deskripsi manual toko', $lilin->fresh()->deskripsi);

        $this->assertSame(15000.0, (float) $giftPackage->fresh()->harga_default);
        $this->assertSame(
            'Include transparent box 20x20 cm, 2 mini candles, ribbon, and gift card',
            $giftPackage->fresh()->deskripsi,
        );
    }
}
