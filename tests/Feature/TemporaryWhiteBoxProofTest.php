<?php

namespace Tests\Feature;

use App\Models\KeranjangItem;
use App\Models\ItemPesanan;
use App\Models\Menu;
use App\Models\Pembayaran;
use App\Models\Pesanan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class TemporaryWhiteBoxProofTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'pacotta.payment_methods.qris_image_path' => 'images/qris.png',
            'pacotta.payment_methods.bca_account_name' => 'Pacotta',
            'pacotta.payment_methods.bca_account_number' => '1234567890',
            'pacotta.payment_methods.bca_instructions' => 'Transfer sesuai nominal final.',
        ]);
    }

    public function test_adm_23_action_must_match_endpoint(): void
    {
        $admin = User::factory()->admin()->create();
        $buyer = User::factory()->create();
        $menu = $this->menu();
        $order = Pesanan::factory()->for($buyer, 'pembeli')->create([
            'status' => 'Dibuat',
            'metode_pengambilan' => 'pick_up',
        ]);
        $item = ItemPesanan::create([
            'pesanan_id' => $order->pesanan_id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'catatan_item' => null,
            'harga_satuan' => 10000,
            'nama_menu_snapshot' => $menu->nama_menu,
        ]);
        $otherOrder = Pesanan::factory()->for($buyer, 'pembeli')->create([
            'status' => 'Dibuat',
            'metode_pengambilan' => 'pick_up',
        ]);
        $otherItem = ItemPesanan::create([
            'pesanan_id' => $otherOrder->pesanan_id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'catatan_item' => null,
            'harga_satuan' => 10000,
            'nama_menu_snapshot' => $menu->nama_menu,
        ]);

        $this->assertSame('Dibuat', $order->fresh()->status);

        $confirmResponse = $this->actingAs($admin)
            ->from(route('admin.kelola-toko'))
            ->post(route('admin.kelola-toko.konfirmasi', $order), [
                'action' => 'tolak',
                'alasan_penolakan' => 'Aksi tidak cocok.',
                'biaya_pengiriman' => 0,
                'custom_harga' => [],
                'additional_selection' => [
                    ['item_id' => $item->item_id, 'additional_ids' => []],
                ],
            ]);

        $confirmStatus = $confirmResponse->getStatusCode();
        $confirmLocation = $confirmResponse->headers->get('Location');
        $confirmResponse->assertSessionHasErrors([
            'additional_selection' => 'Semua baris pesanan harus memiliki pilihan additional; item_id harus valid.',
        ]);
        $confirmErrors = [
            'additional_selection' => [
                'Semua baris pesanan harus memiliki pilihan additional; item_id harus valid.',
            ],
        ];
        $confirmException = $this->responseException($confirmResponse);
        $confirmStatusAfter = $order->fresh()->status;

        $this->assertSame('Dibuat', $otherOrder->fresh()->status);

        $rejectResponse = $this->actingAs($admin)
            ->from(route('admin.kelola-toko'))
            ->post(route('admin.kelola-toko.tolak', $otherOrder), [
                'action' => 'konfirmasi',
                'alasan_penolakan' => 'Aksi tidak cocok.',
                'biaya_pengiriman' => 0,
                'custom_harga' => [],
                'additional_selection' => [
                    ['item_id' => $otherItem->item_id, 'additional_ids' => []],
                ],
            ]);

        $rejectStatus = $rejectResponse->getStatusCode();
        $rejectLocation = $rejectResponse->headers->get('Location');
        $rejectErrors = [];
        $rejectException = $this->responseException($rejectResponse);
        $rejectStatusAfter = $otherOrder->fresh()->status;

        fwrite(STDOUT, json_encode([
            'konfirmasi_endpoint_action_tolak' => [
                'status_before' => 'Dibuat',
                'status_after' => $confirmStatusAfter,
                'http_status' => $confirmStatus,
                'redirect' => $confirmLocation,
                'session_errors' => $confirmErrors,
                'exception' => $confirmException,
            ],
            'tolak_endpoint_action_konfirmasi' => [
                'status_before' => 'Dibuat',
                'status_after' => $rejectStatusAfter,
                'http_status' => $rejectStatus,
                'redirect' => $rejectLocation,
                'session_errors' => $rejectErrors,
                'exception' => $rejectException,
            ],
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE).PHP_EOL);

        $this->assertSame(302, $confirmStatus);
        $this->assertSame(route('admin.kelola-toko'), $confirmLocation);
        $this->assertSame('Dibuat', $confirmStatusAfter);

        $this->assertSame(500, $rejectStatus);
        $this->assertNull($rejectLocation);
        $this->assertSame([], $rejectErrors);
        $this->assertSame('Dibuat', $rejectStatusAfter);
        $this->assertSame('ErrorException', $rejectException['class']);
        $this->assertStringContainsString(
            'Undefined array key "alasan_penolakan"',
            $rejectException['message'],
        );
    }

    public function test_pay_18_reupload_keeps_and_exposes_old_proof(): void
    {
        Storage::fake('local');

        $buyer = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $order = Pesanan::factory()->for($buyer, 'pembeli')->create([
            'status' => 'Diterima',
            'konfirmasi_bayar_pada' => now(),
        ]);

        $this->actingAs($buyer)
            ->postJson(route('pembayaran.bukti.store', $order), [
                'metode_bayar' => 'QRIS',
                'bukti' => UploadedFile::fake()->image('bukti-lama.png'),
            ])
            ->assertOk();

        $old = Pembayaran::query()
            ->where('pesanan_id', $order->pesanan_id)
            ->firstOrFail();
        $oldPath = $old->file_bukti;

        $this->actingAs($admin)
            ->post(route('admin.pembayaran.tolak', $old), [
                'alasan' => 'Bukti tidak terbaca.',
            ])
            ->assertRedirect();

        $this->assertSame('Tidak Valid', $old->fresh()->status_validasi);

        $this->actingAs($buyer)
            ->postJson(route('pembayaran.bukti.ulang', $order), [
                'metode_bayar' => 'QRIS',
                'bukti' => UploadedFile::fake()->image('bukti-baru.png'),
            ])
            ->assertOk();

        $new = Pembayaran::query()
            ->where('pesanan_id', $order->pesanan_id)
            ->whereKeyNot($old->pembayaran_id)
            ->firstOrFail();

        Storage::disk('local')->assertExists($oldPath);
        $this->assertSame($oldPath, $old->fresh()->file_bukti);
        $this->assertNotSame($oldPath, $new->file_bukti);

        $this->actingAs($buyer)
            ->get(route('pembayaran.bukti.show', [$order, $old]))
            ->assertOk();

        $this->actingAs($admin)
            ->get(route('admin.pembayaran.bukti', $old))
            ->assertOk();
    }

    public function test_cart_25_delete_one_item_deletes_its_reference_file(): void
    {
        Storage::fake('local');

        $user = User::factory()->create();
        $menu = $this->menu();
        $path = 'custom-karakter/'.$user->id.'/referensi.png';
        Storage::disk('local')->put($path, 'image');

        $item = KeranjangItem::create([
            'user_id' => $user->id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'dicentang' => true,
            'foto_referensi_path' => $path,
        ]);

        $this->actingAs($user)
            ->delete(route('keranjang.items.destroy', $item))
            ->assertRedirect();

        $this->assertDatabaseMissing('keranjang_item', [
            'keranjang_item_id' => $item->keranjang_item_id,
        ]);
        Storage::disk('local')->assertMissing($path);
    }

    public function test_cart_26_delete_all_deletes_all_reference_files(): void
    {
        Storage::fake('local');

        $user = User::factory()->create();
        $menu = $this->menu();
        $paths = [
            'custom-karakter/'.$user->id.'/referensi-1.png',
            'custom-karakter/'.$user->id.'/referensi-2.pdf',
        ];

        foreach ($paths as $path) {
            Storage::disk('local')->put($path, 'reference');
            KeranjangItem::create([
                'user_id' => $user->id,
                'menu_id' => $menu->menu_id,
                'jumlah' => 1,
                'dicentang' => true,
                'foto_referensi_path' => $path,
            ]);
        }

        $this->actingAs($user)
            ->delete(route('keranjang.items.destroy-all'))
            ->assertRedirect();

        $this->assertDatabaseCount('keranjang_item', 0);

        foreach ($paths as $path) {
            Storage::disk('local')->assertMissing($path);
        }
    }

    private function menu(): Menu
    {
        return Menu::create([
            'nama_menu' => 'Cake Temporary',
            'deskripsi' => 'Fixture test sementara',
            'harga_dasar' => 10000,
            'gambar_menu' => null,
            'kategori' => 'Cake',
            'tersedia' => true,
        ]);
    }

    /**
     * @return array{class: string, message: string}
     */
    private function responseException(TestResponse $response): array
    {
        $exception = $response->exceptions->first();

        if (! is_object($exception)) {
            return ['class' => '', 'message' => ''];
        }

        return [
            'class' => class_basename($exception),
            'message' => $exception->getMessage(),
        ];
    }
}
