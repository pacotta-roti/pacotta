<?php

namespace Tests\Feature\Admin;

use App\Models\CustomKarakter;
use App\Models\ItemPesanan;
use App\Models\Menu;
use App\Models\Pesanan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CustomKarakterReferenceTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_view_private_image_reference_with_private_headers(): void
    {
        Storage::fake('local');
        Storage::fake('public');

        $path = 'custom-karakter/1/referensi.png';
        Storage::disk('local')->putFileAs(
            'custom-karakter/1',
            UploadedFile::fake()->image('referensi.png'),
            'referensi.png',
        );

        $custom = $this->createCustomKarakter($path);
        $admin = User::factory()->create(['is_admin' => true]);

        $response = $this->actingAs($admin)->get(route('admin.custom-karakter.foto', [
            'custom_karakter' => $custom->custom_id,
        ]));

        $response->assertOk();
        $this->assertNotSame('', $response->streamedContent());
        $this->assertSame('image/png', $response->headers->get('Content-Type'));
        $this->assertSame('nosniff', $response->headers->get('X-Content-Type-Options'));

        $cacheControl = (string) $response->headers->get('Cache-Control');
        $this->assertStringContainsString('private', $cacheControl);
        $this->assertStringContainsString('no-store', $cacheControl);
        $this->assertStringNotContainsString('public', $cacheControl);

        Storage::disk('public')->assertMissing($path);
    }

    public function test_admin_can_view_private_pdf_reference(): void
    {
        Storage::fake('local');

        $path = 'custom-karakter/1/referensi.pdf';
        $contents = "%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF";
        Storage::disk('local')->put($path, $contents);

        $custom = $this->createCustomKarakter($path);
        $admin = User::factory()->create(['is_admin' => true]);

        $response = $this->actingAs($admin)->get(route('admin.custom-karakter.foto', $custom->custom_id));

        $response->assertOk();
        $this->assertSame('application/pdf', $response->headers->get('Content-Type'));
        $this->assertSame($contents, $response->streamedContent());
    }

    public function test_guest_non_admin_and_inactive_admin_cannot_view_reference(): void
    {
        Storage::fake('local');

        $path = 'custom-karakter/1/referensi.png';
        Storage::disk('local')->put($path, 'not-needed-for-auth-check');
        $custom = $this->createCustomKarakter($path);
        $url = route('admin.custom-karakter.foto', $custom->custom_id);

        $this->get($url)->assertRedirect(route('admin.login'));
        $this->actingAs(User::factory()->create())->get($url)->assertForbidden();
        $this->actingAs(User::factory()->inactive()->create(['is_admin' => true]))
            ->get($url)->assertRedirect(route('admin.login'));
    }

    public function test_missing_null_unsafe_or_disallowed_reference_returns_404_for_admin(): void
    {
        Storage::fake('local');
        $admin = User::factory()->create(['is_admin' => true]);

        $invalidPaths = [
            null,
            '',
            'custom/referensi.png',
            'menu/referensi.png',
            'public/referensi.png',
            'custom-karakter/../referensi.png',
            'custom-karakter/1/../referensi.png',
            'custom-karakter/1/referensi.png/..',
            'custom-karakter/1/referensi.svg',
            'custom-karakter/1/referensi.pdf.exe',
            '/custom-karakter/1/referensi.png',
            'custom-karakter\\1\\referensi.png',
            'https://example.com/referensi.png',
            'file://referensi.png',
            'custom-karakter/1/referensi.png',
        ];

        foreach ($invalidPaths as $path) {
            $custom = $this->createCustomKarakter($path);

            $this->actingAs($admin)->get(route('admin.custom-karakter.foto', $custom->custom_id))
                ->assertNotFound();

            $custom->delete();
        }
    }

    public function test_berkas_referensi_rusak_tidak_dilayani_sebagai_gambar(): void
    {
        Storage::fake('local');

        $path = 'custom-karakter/1/rusak.jpg';
        Storage::disk('local')->put($path, 'INI BUKAN GAMBAR VALID');

        $custom = $this->createCustomKarakter($path);
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->get(route('admin.custom-karakter.foto', $custom->custom_id))
            ->assertNotFound();
    }

    public function test_admin_cannot_use_reference_route_to_read_other_private_storage_files(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('menu/referensi.png', 'private');
        Storage::disk('local')->put('custom-karakter/1/referensi.svg', '<svg></svg>');

        $custom = $this->createCustomKarakter('menu/referensi.png');
        $admin = User::factory()->create(['is_admin' => true]);

        $this->actingAs($admin)->get(route('admin.custom-karakter.foto', $custom->custom_id))
            ->assertNotFound();
    }

    private function createCustomKarakter(?string $referencePath): CustomKarakter
    {
        $menu = Menu::query()->create([
            'nama_menu' => 'Strawberry Cake',
            'deskripsi' => 'Kue stroberi',
            'harga_dasar' => 10000,
            'gambar_menu' => null,
            'kategori' => 'Cake',
            'tersedia' => true,
        ]);

        $pesanan = Pesanan::factory()->create();
        $orderItem = ItemPesanan::create([
            'pesanan_id' => $pesanan->pesanan_id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'catatan_item' => null,
            'harga_satuan' => 10000,
            'nama_menu_snapshot' => $menu->nama_menu,
        ]);

        return CustomKarakter::create([
            'item_id' => $orderItem->item_id,
            'foto_referensi_path' => $referencePath,
            'catatan' => null,
            'harga_final' => null,
            'admin_id' => null,
            'ditetapkan_pada' => null,
        ]);
    }
}
