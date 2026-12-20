<?php

namespace Tests\Feature;

use App\Models\KeranjangItem;
use App\Models\Menu;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class KeranjangReferenceSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_reference_owner_dapat_akses_dan_non_owner_guest_inactive_ditolak(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $inactive = User::factory()->inactive()->create();
        $menu = $this->menu();

        $path = 'custom-karakter/'.$owner->id.'/ref.png';
        Storage::disk('local')->put($path, file_get_contents(public_path('images/strawberry-shortcake.png')));

        $item = KeranjangItem::create([
            'user_id' => $owner->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
            'foto_referensi_path' => $path,
        ]);

        $route = route('keranjang.items.reference', ['keranjang_item' => $item->keranjang_item_id]);
        $update = route('keranjang.items.reference.update', ['keranjang_item' => $item->keranjang_item_id]);
        $destroy = route('keranjang.items.reference.destroy', ['keranjang_item' => $item->keranjang_item_id]);

        $this->get($route)->assertRedirect(route('login'));

        $this->actingAs($owner)->get($route)->assertOk();

        $this->actingAs($other)->get($route)->assertNotFound();
        $this->actingAs($other)->post($update, ['reference_file' => UploadedFile::fake()->image('x.png')])->assertNotFound();
        $this->actingAs($other)->delete($destroy)->assertNotFound();

        $this->actingAs($inactive)->get($route)->assertRedirect(route('login'));
        $this->actingAs($inactive)->post($update, ['reference_file' => UploadedFile::fake()->image('x.png')])->assertRedirect(route('login'));
        $this->actingAs($inactive)->delete($destroy)->assertRedirect(route('login'));

        $this->assertTrue(Storage::disk('local')->exists($path));
        $this->assertSame($path, $item->fresh()->foto_referensi_path);
    }

    public function test_reference_path_tidak_aman_dan_file_hilang_menghasilkan_404(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $menu = $this->menu();

        $item = KeranjangItem::create([
            'user_id' => $owner->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
            'foto_referensi_path' => '../rahasia.png',
        ]);

        $this->actingAs($owner)
            ->get(route('keranjang.items.reference', ['keranjang_item' => $item->keranjang_item_id]))
            ->assertNotFound();

        $item->update(['foto_referensi_path' => 'custom-karakter/'.$owner->id.'/missing.png']);

        $this->actingAs($owner)
            ->get(route('keranjang.items.reference', ['keranjang_item' => $item->keranjang_item_id]))
            ->assertNotFound();
    }

    public function test_update_reference_membersihkan_file_baru_dan_mempertahankan_file_lama_jika_db_gagal(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $menu = $this->menu();

        $oldPath = 'custom-karakter/'.$owner->id.'/old.png';
        Storage::disk('local')->put($oldPath, 'old');

        $item = KeranjangItem::create([
            'user_id' => $owner->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
            'foto_referensi_path' => $oldPath,
        ]);

        // Fault injection: file baru sudah disimpan controller, lalu transaksi DB gagal.
        KeranjangItem::saving(function (): void {
            throw new \RuntimeException('DB gagal saat update referensi keranjang.');
        });

        try {
            $this->actingAs($owner)->post(route('keranjang.items.reference.update', $item), [
                'reference_file' => UploadedFile::fake()->image('baru.png'),
            ]);
            $this->fail('Request seharusnya gagal karena update keranjang dipaksa gagal.');
        } catch (\RuntimeException) {
            // Expected.
        } finally {
            KeranjangItem::clearBootedModels();
        }

        // File lama harus tetap ada (belum commit penggantian), file baru harus dibersihkan.
        $this->assertTrue(Storage::disk('local')->exists($oldPath));
        $files = collect(Storage::disk('local')->allFiles('custom-karakter/'.$owner->id))
            ->reject(fn (string $file): bool => $file === $oldPath)
            ->values()
            ->all();
        $this->assertSame([], $files, 'File referensi baru harus dihapus saat transaksi DB gagal.');
    }

    private function menu(): Menu
    {
        return Menu::create([
            'nama_menu' => 'Kue Uji',
            'deskripsi' => 'desc',
            'harga_dasar' => 10000,
            'gambar_menu' => null,
            'kategori' => 'Cake',
            'tersedia' => true,
        ]);
    }
}
