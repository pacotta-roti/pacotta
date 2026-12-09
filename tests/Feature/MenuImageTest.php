<?php

namespace Tests\Feature;

use App\Models\Menu;
use App\Services\MenuSerializer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use RuntimeException;
use Tests\TestCase;

class MenuImageTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');
    }

    public function test_katalog_uses_image_from_menu_directory(): void
    {
        $this->createMenu('basque_the-og.png');
        Storage::disk('public')->put(
            'menu/basque_the-og.png',
            $this->pngContents()
        );

        $imageUrl = route('product-images.show', [
            'filename' => 'basque_the-og.png',
        ]);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('katalog')
                ->where('products.0.image', $imageUrl));
    }

    public function test_katalog_uses_fallback_when_menu_image_is_missing(): void
    {
        $this->createMenu('missing.png');

        $fallbackUrl = asset('images/strawberry-shortcake.png');

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('katalog')
                ->where('products.0.image', $fallbackUrl));
    }

    public function test_product_image_is_served_from_menu_directory(): void
    {
        Storage::disk('public')->put('menu/foo.png', $this->pngContents());

        $this->get(route('product-images.show', ['filename' => 'foo.png']))
            ->assertOk()
            ->assertHeader('Content-Type', 'image/png');
    }

    public function test_product_image_is_not_served_from_old_directory(): void
    {
        Storage::disk('public')->put('product-images/foo.png', $this->pngContents());

        $this->get(route('product-images.show', ['filename' => 'foo.png']))
            ->assertNotFound();
    }

    public function test_image_url_accepts_bare_and_menu_prefixed_filenames(): void
    {
        Storage::disk('public')->put('menu/foo.png', $this->pngContents());

        $imageUrl = route('product-images.show', ['filename' => 'foo.png']);

        $this->assertSame($imageUrl, MenuSerializer::imageUrl('foo.png'));
        $this->assertSame($imageUrl, MenuSerializer::imageUrl('menu/foo.png'));
    }

    public function test_invalid_image_paths_use_fallback(): void
    {
        $fallbackUrl = asset('images/strawberry-shortcake.png');
        $invalidValues = [
            null,
            '',
            '../foo.png',
            'menu/../foo.png',
            'menu/menu/foo.png',
            'product-images/foo.png',
            'menu/foo.webp',
            'foo.webp',
            'menu/foo.png/extra',
        ];

        foreach ($invalidValues as $invalidValue) {
            $this->assertSame($fallbackUrl, MenuSerializer::imageUrl($invalidValue));
        }
    }

    private function createMenu(string $gambarMenu): Menu
    {
        return Menu::create([
            'nama_menu' => 'Test Menu',
            'deskripsi' => 'Test description',
            'harga_dasar' => 25000,
            'gambar_menu' => $gambarMenu,
            'kategori' => 'Test',
            'tersedia' => true,
        ]);
    }

    private function pngContents(): string
    {
        $contents = file_get_contents(public_path('images/strawberry-shortcake.png'));

        if ($contents === false) {
            throw new RuntimeException('Fallback PNG test asset could not be read.');
        }

        return $contents;
    }
}
