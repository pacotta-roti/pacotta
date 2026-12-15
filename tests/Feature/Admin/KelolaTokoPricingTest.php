<?php

namespace Tests\Feature\Admin;

use App\Models\AdditionalItem;
use App\Models\CustomKarakter;
use App\Models\ItemPesanan;
use App\Models\ItemPesananAdditionalItem;
use App\Models\Menu;
use App\Models\Pesanan;
use App\Models\User;
use App\Support\BatasPembayaran;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class KelolaTokoPricingTest extends TestCase
{
    use RefreshDatabase;

    public function test_final_total_includes_menu_additional_custom_per_unit_shipping_and_custom_is_per_kue(): void
    {
        Storage::fake('local');
        $order = $this->pesanan('delivery');
        $itemOne = $this->item($order, 'Kue A', 3, '50000');
        $itemTwo = $this->item($order, 'Kue B', 2, '40000');

        $additional = AdditionalItem::query()->create([
            'kode' => 'LILIN',
            'nama_item' => 'Lilin',
            'harga_default' => 5000,
            'aktif' => true,
        ]);

        ItemPesananAdditionalItem::query()->create([
            'item_id' => $itemOne->item_id,
            'additional_id' => $additional->additional_id,
            'nama_item_snapshot' => 'Lilin',
            'jumlah' => 3,
            'harga_satuan_snapshot' => '5000.00',
            'diedit_oleh_admin' => false,
        ]);

        $this->custom($itemOne);

        $response = $this->postKonfirmasi($order, [
            'biaya_pengiriman' => '12000.00',
            'custom_harga' => [[
                'item_id' => $itemOne->item_id,
                'harga_final' => '25000.00',
            ]],
        ]);

        $response->assertRedirect()->assertSessionHasNoErrors();

        $order->refresh();
        $custom = $itemOne->customKarakter()->firstOrFail();

        // menu 150.000 + additional 15.000 + custom (25.000×3)
        // + menu 80.000 + ongkir 12.000 = 332.000
        $this->assertSame('332000.00', $order->total_harga);
        $this->assertSame('12000.00', $order->biaya_pengiriman);
        $this->assertSame('Diterima', $order->status);
        $this->assertSame('25000.00', $custom->harga_final);
        $this->assertSame(auth('web')->id(), $custom->admin_id);
        $this->assertNotNull($custom->ditetapkan_pada);
        $this->assertNotNull($order->admin_finalisasi_id);
        $this->assertNotNull($order->difinalisasi_pada);
        $this->assertSame(1, $order->riwayatStatusPesanan()
            ->where('status_lama', 'Dibuat')
            ->where('status_baru', 'Diterima')
            ->where('diubah_oleh', 'Admin')
            ->count());
    }

    public function test_custom_harga_zero_is_explicitly_free_and_custom_missing_price_blocks_approval(): void
    {
        Storage::fake('local');
        $order = $this->pesanan('pick_up');
        $item = $this->item($order, 'Kue Custom', 4, '50000');
        $this->custom($item);

        $this->postKonfirmasi($order, ['custom_harga' => []])
            ->assertSessionHasErrors('custom_harga');

        $order->refresh();
        $this->assertSame('Dibuat', $order->status);
        $this->assertSame('0.00', $order->biaya_pengiriman);
        $this->assertNull($item->customKarakter()->firstOrFail()->harga_final);

        $this->postKonfirmasi($order, [
            'custom_harga' => [[
                'item_id' => $item->item_id,
                'harga_final' => 0,
            ]],
        ])->assertSessionHasNoErrors();

        $order->refresh();
        $custom = $item->customKarakter()->firstOrFail();

        // 4 kue × Rp50.000; custom per kue Rp0; pick-up shipping Rp0.
        $this->assertSame('200000.00', $order->total_harga);
        $this->assertSame('0.00', $custom->harga_final);
    }

    public function test_custom_without_valid_private_photo_blocks_approval(): void
    {
        $order = $this->pesanan();
        $item = $this->item($order, 'Kue Custom', 1, '50000');

        CustomKarakter::query()->create([
            'item_id' => $item->item_id,
            'foto_referensi_path' => null,
            'catatan' => null,
            'harga_final' => null,
        ]);

        $this->postKonfirmasi($order, [
            'custom_harga' => [[
                'item_id' => $item->item_id,
                'harga_final' => 0,
            ]],
        ])->assertSessionHasErrors('custom_harga');

        $this->assertSame('Dibuat', $order->fresh()->status);
        $this->assertSame('0.00', $order->fresh()->biaya_pengiriman);
    }

    public function test_unknown_custom_item_or_invalid_payload_does_not_partially_change_order_or_custom(): void
    {
        Storage::fake('local');
        $order = $this->pesanan();
        $item = $this->item($order, 'Kue', 1, '50000');
        $custom = $this->custom($item);
        $order->update(['total_harga' => '50000.00']);

        $this->postKonfirmasi($order, [
            'biaya_pengiriman' => '10000',
            'custom_harga' => [[
                'item_id' => $item->item_id,
                'harga_final' => '25000',
            ], [
                'item_id' => 999999,
                'harga_final' => '25000',
            ]],
        ])->assertSessionHasErrors();

        $order->refresh();
        $custom->refresh();

        $this->assertSame('Dibuat', $order->status);
        $this->assertSame('0.00', $order->biaya_pengiriman);
        $this->assertSame('50000.00', $order->total_harga);
        $this->assertNull($custom->harga_final);
        $this->assertNull($custom->admin_id);
        $this->assertSame(0, $order->riwayatStatusPesanan()->where('status_baru', 'Diterima')->count());
    }

    public function test_pickup_shipping_is_zero_and_custom_free_order_without_custom_can_be_approved(): void
    {
        $order = $this->pesanan('pick_up');
        $this->item($order, 'Kue', 2, '30000');

        $this->postKonfirmasi($order, [
            'biaya_pengiriman' => '99999',
            'custom_harga' => [],
        ])->assertSessionHasNoErrors();

        $order->refresh();

        $this->assertSame('0.00', $order->biaya_pengiriman);
        $this->assertSame('60000.00', $order->total_harga);
        $this->assertSame('Diterima', $order->status);
    }

    public function test_order_rejection_requires_reason_and_is_atomic(): void
    {
        $order = $this->pesanan();
        $this->item($order, 'Kue', 1, '50000');

        $this->postTolak($order, '')->assertSessionHasErrors('alasan_penolakan');
        $this->assertSame('Dibuat', $order->fresh()->status);
        $this->assertSame(0, $order->riwayatStatusPesanan()->where('status_baru', 'Ditolak')->count());

        $this->postTolak($order, 'Kapasitas tidak tersedia')->assertSessionHasNoErrors();

        $order->refresh();
        $this->assertSame('Ditolak', $order->status);
        $this->assertSame('Kapasitas tidak tersedia', $order->catatan_penolakan);
        $this->assertSame(1, $order->riwayatStatusPesanan()
            ->where('status_lama', 'Dibuat')
            ->where('status_baru', 'Ditolak')
            ->where('diubah_oleh', 'Admin')
            ->count());
    }

    public function test_order_cannot_be_approved_twice_or_after_expiry(): void
    {
        $order = $this->pesanan();
        $this->item($order, 'Kue', 1, '50000');

        $this->postKonfirmasi($order, ['biaya_pengiriman' => 10000])
            ->assertSessionHasNoErrors();
        $order->refresh();
        $total = $order->total_harga;

        $this->postKonfirmasi($order, ['biaya_pengiriman' => 20000])
            ->assertSessionHasErrors('pesanan');

        $this->assertSame($total, $order->fresh()->total_harga);

        $expired = $this->pesanan();
        $expired->update([
            'tanggal_pelaksanaan' => CarbonImmutable::now('Asia/Jakarta')->toDateString(),
            'batas_pembayaran_pada' => CarbonImmutable::now('UTC')->subMinute(),
        ]);
        $this->item($expired, 'Kue', 1, '50000');

        $this->postKonfirmasi($expired, ['biaya_pengiriman' => 10000])
            ->assertSessionHasErrors('pesanan');

        $this->assertSame('Dibuat', $expired->fresh()->status);
        $this->assertSame('0.00', $expired->fresh()->biaya_pengiriman);
    }

    public function test_non_admin_cannot_approve_or_reject(): void
    {
        $order = $this->pesanan();
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post(route('admin.kelola-toko.konfirmasi', $order->pesanan_id), [
                'action' => 'konfirmasi',
                'biaya_pengiriman' => 0,
            ])
            ->assertForbidden();
    }

    public function test_admin_extra_cost_is_added_to_total_and_persisted(): void
    {
        $order = $this->pesanan('pick_up');
        $item = $this->item($order, 'Kue', 2, '50000');

        $lilin = AdditionalItem::query()->create([
            'kode' => 'LILIN',
            'nama_item' => 'Lilin',
            'harga_default' => '1000.00',
            'aktif' => true,
        ]);

        ItemPesananAdditionalItem::query()->create([
            'item_id' => $item->item_id,
            'additional_id' => $lilin->additional_id,
            'nama_item_snapshot' => 'Lilin',
            'jumlah' => $item->jumlah,
            'harga_satuan_snapshot' => '1000.00',
            'diedit_oleh_admin' => false,
        ]);

        $this->postKonfirmasi($order, [
            'biaya_tambahan' => '7500',
        ])->assertSessionHasNoErrors();

        $order->refresh();

        // Menu 2×50.000 + additional 2×1.000 + tambahan 7.500.
        $this->assertSame('109500.00', $order->total_harga);
        $this->assertSame('7500.00', $order->biaya_tambahan);
        $this->assertSame(1, $item->itemPesananAdditionalItem()->count());
    }

    public function test_existing_additional_snapshots_are_counted_but_not_editable(): void
    {
        $order = $this->pesanan('pick_up');
        $item = $this->item($order, 'Kue', 3, '50000');

        $lilin = AdditionalItem::query()->create([
            'kode' => 'LILIN',
            'nama_item' => 'Lilin',
            'harga_default' => '5000.00',
            'aktif' => true,
        ]);

        $pisauKue = AdditionalItem::query()->create([
            'kode' => 'PISAU_KUE',
            'nama_item' => 'Pisau kue',
            'harga_default' => '2000.00',
            'aktif' => true,
        ]);

        ItemPesananAdditionalItem::query()->create([
            'item_id' => $item->item_id,
            'additional_id' => $lilin->additional_id,
            'nama_item_snapshot' => 'Lilin',
            'jumlah' => $item->jumlah,
            'harga_satuan_snapshot' => '5000.00',
            'diedit_oleh_admin' => false,
        ]);

        ItemPesananAdditionalItem::query()->create([
            'item_id' => $item->item_id,
            'additional_id' => $pisauKue->additional_id,
            'nama_item_snapshot' => 'Pisau kue',
            'jumlah' => $item->jumlah,
            'harga_satuan_snapshot' => '2000.00',
            'diedit_oleh_admin' => false,
        ]);

        $this->postKonfirmasi($order, [
            'biaya_tambahan' => '0',
        ])->assertSessionHasNoErrors();

        // 3×50.000 + 3×5.000 + 3×2.000.
        $this->assertSame(2, $item->itemPesananAdditionalItem()->count());
        $this->assertSame('171000.00', $order->fresh()->total_harga);
    }

    public function test_unchanged_additional_keeps_original_snapshot_and_admin_edit_flag(): void
    {
        $order = $this->pesanan('pick_up');
        $item = $this->item($order, 'Kue', 1, '50000');

        $lilin = AdditionalItem::query()->create([
            'kode' => 'LILIN',
            'nama_item' => 'Lilin',
            'harga_default' => '5000.00',
            'aktif' => true,
        ]);

        $existing = ItemPesananAdditionalItem::query()->create([
            'item_id' => $item->item_id,
            'additional_id' => $lilin->additional_id,
            'nama_item_snapshot' => 'Lilin snapshot lama',
            'jumlah' => $item->jumlah,
            'harga_satuan_snapshot' => '700.00',
            'diedit_oleh_admin' => false,
        ]);
        $existingAdditionalPesananId = (int) $existing->item_pesanan_additional_id;

        // Harga master berubah; snapshot order tetap dipertahankan.
        $lilin->update(['harga_default' => '9000.00', 'nama_item' => 'Lilin baru']);

        $this->postKonfirmasi($order, [
            'biaya_tambahan' => '300',
        ])->assertSessionHasNoErrors();

        $freshExisting = ItemPesananAdditionalItem::query()->findOrFail($existingAdditionalPesananId);
        $this->assertSame((int) $existing->additional_id, (int) $freshExisting->additional_id);
        $this->assertSame('Lilin snapshot lama', $freshExisting->nama_item_snapshot);
        $this->assertSame('700.00', (string) $freshExisting->harga_satuan_snapshot);
        $this->assertFalse((bool) $freshExisting->diedit_oleh_admin);
        $this->assertNull($freshExisting->diedit_pada);

        // Menu 50.000 + additional snapshot 700 + tambahan 300.
        $this->assertSame('51000.00', $order->fresh()->total_harga);
    }

    public function test_invalid_biaya_tambahan_is_rejected_atomically(): void
    {
        $order = $this->pesanan('pick_up');
        $this->item($order, 'Kue', 1, '50000');
        $order->update(['total_harga' => '50000.00']);

        foreach (['-1', 'abc', '1.234', 'Rp1000'] as $invalid) {
            $this->postKonfirmasi($order, [
                'biaya_tambahan' => $invalid,
            ])->assertSessionHasErrors('biaya_tambahan');

            $this->assertSame('Dibuat', $order->fresh()->status);
            $this->assertSame('50000.00', (string) $order->fresh()->total_harga);
            $this->assertSame('0.00', (string) $order->fresh()->biaya_tambahan);
        }
    }

    public function test_extra_cost_cannot_be_changed_after_diterima(): void
    {
        $order = $this->pesanan('pick_up');
        $this->item($order, 'Kue', 1, '50000');

        $this->postKonfirmasi($order, [
            'biaya_tambahan' => '5000',
        ])->assertSessionHasNoErrors();

        $order->refresh();
        $totalAfterConfirm = (string) $order->total_harga;

        $this->postKonfirmasi($order, [
            'biaya_tambahan' => '9000',
        ])->assertSessionHasErrors('pesanan');

        $this->assertSame('Diterima', $order->fresh()->status);
        $this->assertSame($totalAfterConfirm, (string) $order->fresh()->total_harga);
        $this->assertSame('5000.00', (string) $order->fresh()->biaya_tambahan);
    }

    /** @param array<string, mixed> $payload */
    private function postKonfirmasi(Pesanan $order, array $payload): TestResponse
    {
        $this->actingAs(User::factory()->admin()->create());

        return $this->post(
            route('admin.kelola-toko.konfirmasi', $order->pesanan_id),
            [
                'action' => 'konfirmasi',
                'biaya_pengiriman' => 0,
                'custom_harga' => [],
                ...$payload,
            ],
        );
    }

    private function postTolak(Pesanan $order, string $reason): TestResponse
    {
        $this->actingAs(User::factory()->admin()->create());

        return $this->post(
            route('admin.kelola-toko.tolak', $order->pesanan_id),
            ['action' => 'tolak', 'alasan_penolakan' => $reason],
        );
    }

    private function pesanan(string $metode = 'delivery'): Pesanan
    {
        $pembeli = User::factory()->create();
        $tanggalPelaksanaan = CarbonImmutable::now('Asia/Jakarta')->addDays(3)->toDateString();

        return Pesanan::query()->create([
            'pembeli_id' => $pembeli->id,
            'nomor_pesanan' => 'PCT-'.fake()->unique()->lexify('????????'),
            'nama_pembeli' => $pembeli->name,
            'kontak_pembeli' => '6281234567890',
            'metode_pengambilan' => $metode,
            'alamat_pengiriman' => $metode === 'delivery' ? 'Jl. Contoh No. 1' : null,
            'tanggal_pelaksanaan' => $tanggalPelaksanaan,
            'catatan_custom' => null,
            'biaya_pengiriman' => 0,
            'total_harga' => '0.00',
            'status' => 'Dibuat',
            'batas_pembayaran_pada' => BatasPembayaran::untuk($tanggalPelaksanaan),
            'admin_finalisasi_id' => null,
        ]);
    }

    private function item(Pesanan $order, string $nama, int $jumlah, string $harga): ItemPesanan
    {
        $menu = Menu::query()->create([
            'nama_menu' => $nama,
            'deskripsi' => $nama,
            'harga_dasar' => $harga,
            'kategori' => 'Cake',
            'tersedia' => true,
        ]);

        return ItemPesanan::query()->create([
            'pesanan_id' => $order->pesanan_id,
            'menu_id' => $menu->menu_id,
            'jumlah' => $jumlah,
            'catatan_item' => null,
            'harga_satuan' => $harga,
            'nama_menu_snapshot' => $nama,
        ]);
    }

    private function custom(ItemPesanan $item): CustomKarakter
    {
        $path = 'custom-karakter/test/'.$item->item_id.'.png';
        Storage::disk('local')->put($path, 'referensi');

        return CustomKarakter::query()->create([
            'item_id' => $item->item_id,
            'foto_referensi_path' => $path,
            'catatan' => null,
            'harga_final' => null,
            'admin_id' => null,
            'ditetapkan_pada' => null,
        ]);
    }
}
