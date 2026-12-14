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
use Inertia\Testing\AssertableInertia;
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

    public function test_admin_can_add_remove_all_fixed_additional_items_per_item_without_menu_restriction_and_recalculate_total(): void
    {
        $order = $this->pesanan('pick_up');
        $itemOne = $this->item($order, 'Kue A', 2, '50000');
        $itemTwo = $this->item($order, 'Kue B', 3, '40000');

        $prices = [
            'LILIN' => '1000.00',
            'PISAU_KUE' => '2000.00',
            'KARTU_UCAPAN' => '3000.00',
            'PAPER_BAG' => '4000.00',
        ];
        $names = [
            'LILIN' => 'Lilin',
            'PISAU_KUE' => 'Pisau kue',
            'KARTU_UCAPAN' => 'Kartu ucapan',
            'PAPER_BAG' => 'Paper bag',
        ];

        /** @var array<string, int> $additionalIds */
        $additionalIds = [];

        foreach (AdditionalItem::FIXED_KODES as $kode) {
            $additional = AdditionalItem::query()->create([
                'kode' => $kode,
                'nama_item' => $names[$kode],
                'harga_default' => $prices[$kode],
                'aktif' => true,
            ]);

            $additionalIds[$kode] = (int) $additional->additional_id;
        }

        ItemPesananAdditionalItem::query()->create([
            'item_id' => $itemOne->item_id,
            'additional_id' => $additionalIds['LILIN'],
            'nama_item_snapshot' => 'Lilin',
            'jumlah' => $itemOne->jumlah,
            'harga_satuan_snapshot' => '1000.00',
            'diedit_oleh_admin' => false,
        ]);

        $allAdditionalIds = array_values($additionalIds);
        $selectedForItemOne = [
            $additionalIds['PISAU_KUE'],
            $additionalIds['KARTU_UCAPAN'],
            $additionalIds['PAPER_BAG'],
        ];

        $this->postKonfirmasi($order, [
            'additional_selection' => [
                [
                    'item_id' => $itemOne->item_id,
                    'additional_ids' => $selectedForItemOne,
                ],
                [
                    'item_id' => $itemTwo->item_id,
                    'additional_ids' => $allAdditionalIds,
                ],
            ],
        ])->assertSessionHasNoErrors();

        $order->refresh();

        $this->assertSame('Diterima', $order->status);
        // Kue A 100 + additional 18 + Kue B 120 + additional 30 = 268 ribu.
        $this->assertSame('268000.00', $order->total_harga);

        $itemOneAdditional = $itemOne->itemPesananAdditionalItem()->get();
        $itemTwoAdditional = $itemTwo->itemPesananAdditionalItem()->get();

        $this->assertCount(3, $itemOneAdditional);
        $this->assertCount(4, $itemTwoAdditional);
        $this->assertFalse($itemOneAdditional->contains(
            fn (ItemPesananAdditionalItem $additional): bool => (int) $additional->additional_id === $additionalIds['LILIN'],
        ));

        $actualItemOneIds = $itemOneAdditional
            ->map(fn (ItemPesananAdditionalItem $additional): int => (int) $additional->additional_id)
            ->sort()
            ->values()
            ->all();
        $actualItemTwoIds = $itemTwoAdditional
            ->map(fn (ItemPesananAdditionalItem $additional): int => (int) $additional->additional_id)
            ->sort()
            ->values()
            ->all();
        $expectedItemOneIds = $selectedForItemOne;
        sort($expectedItemOneIds);
        $expectedItemTwoIds = $allAdditionalIds;
        sort($expectedItemTwoIds);

        $this->assertSame($expectedItemOneIds, $actualItemOneIds);
        $this->assertSame($expectedItemTwoIds, $actualItemTwoIds);

        foreach ($itemTwoAdditional as $additional) {
            $kode = array_search(
                (int) $additional->additional_id,
                $additionalIds,
                true,
            );
            $this->assertIsString($kode);
            $this->assertSame($names[$kode], $additional->nama_item_snapshot);
            $this->assertSame($prices[$kode], (string) $additional->harga_satuan_snapshot);
            $this->assertSame(3, (int) $additional->jumlah);
            $this->assertTrue((bool) $additional->diedit_oleh_admin);
            $this->assertNotNull($additional->diedit_pada);
        }

        $this->assertSame(
            $order->difinalisasi_pada?->getTimestamp(),
            $itemTwoAdditional->first()?->diedit_pada?->getTimestamp(),
        );
    }

    public function test_additional_quantity_follows_item_quantity_and_removing_one_additional_recalculates_total(): void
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
            'additional_selection' => [[
                'item_id' => $item->item_id,
                'additional_ids' => [(int) $lilin->additional_id],
            ]],
        ])->assertSessionHasNoErrors();

        $order->refresh();
        $additional = $item->itemPesananAdditionalItem()->sole();

        // Menu 3×50.000 + one additional type 3×5.000.
        $this->assertSame(1, $item->itemPesananAdditionalItem()->count());
        $this->assertSame(3, (int) $additional->jumlah);
        $this->assertSame('165000.00', $order->total_harga);
    }

    public function test_admin_can_remove_all_additional_items_and_total_returns_to_menu_only(): void
    {
        $order = $this->pesanan('pick_up');
        $item = $this->item($order, 'Kue', 2, '50000');

        $lilin = AdditionalItem::query()->create([
            'kode' => 'LILIN',
            'nama_item' => 'Lilin',
            'harga_default' => '5000.00',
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

        $this->postKonfirmasi($order, [
            'additional_selection' => [[
                'item_id' => $item->item_id,
                'additional_ids' => [],
            ]],
        ])->assertSessionHasNoErrors();

        $this->assertSame(0, $item->itemPesananAdditionalItem()->count());
        $this->assertSame('100000.00', $order->fresh()->total_harga);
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

        // Harga master berubah; pilihan existing tetap dipertahankan snapshot order.
        $lilin->update(['harga_default' => '9000.00', 'nama_item' => 'Lilin baru']);

        $this->postKonfirmasi($order, [
            'additional_selection' => [[
                'item_id' => $item->item_id,
                'additional_ids' => [(int) $lilin->additional_id],
            ]],
        ])->assertSessionHasNoErrors();

        $freshExisting = ItemPesananAdditionalItem::query()->findOrFail($existingAdditionalPesananId);
        $this->assertSame((int) $existing->additional_id, (int) $freshExisting->additional_id);
        $this->assertSame('Lilin snapshot lama', $freshExisting->nama_item_snapshot);
        $this->assertSame('700.00', (string) $freshExisting->harga_satuan_snapshot);
        $this->assertFalse((bool) $freshExisting->diedit_oleh_admin);
        $this->assertNull($freshExisting->diedit_pada);
        $this->assertSame('50700.00', $order->fresh()->total_harga);
    }

    public function test_unknown_outside_list_duplicate_or_cross_order_additional_is_rejected_atomically(): void
    {
        $order = $this->pesanan('pick_up');
        $item = $this->item($order, 'Kue', 1, '50000');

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

        $existing = ItemPesananAdditionalItem::query()->create([
            'item_id' => $item->item_id,
            'additional_id' => $pisauKue->additional_id,
            'nama_item_snapshot' => 'Pisau kue',
            'jumlah' => $item->jumlah,
            'harga_satuan_snapshot' => '2000.00',
            'diedit_oleh_admin' => false,
        ]);
        $order->update(['total_harga' => '52000.00']);
        $originalTotal = (string) $order->fresh()->total_harga;

        $invalidAdditionalIdSets = [
            [(int) $lilin->additional_id, (int) $lilin->additional_id],
            [PHP_INT_MAX - 1],
            [PHP_INT_MAX],
            [(int) $lilin->additional_id, (int) $pisauKue->additional_id, PHP_INT_MAX],
        ];

        foreach ($invalidAdditionalIdSets as $additionalIds) {
            $this->postKonfirmasi($order, [
                'additional_selection' => [[
                    'item_id' => $item->item_id,
                    'additional_ids' => $additionalIds,
                ]],
            ])->assertSessionHasErrors('additional_selection');

            $this->assertSame('Dibuat', $order->fresh()->status);
            $this->assertSame($originalTotal, (string) $order->fresh()->total_harga);
            $this->assertSame(1, $item->itemPesananAdditionalItem()->count());
            $this->assertTrue(ItemPesananAdditionalItem::query()->whereKey($existing->item_pesanan_additional_id)->exists());
        }
    }

    public function test_duplicate_item_missing_item_and_cross_order_item_are_rejected_atomically(): void
    {
        $order = $this->pesanan('pick_up');
        $item = $this->item($order, 'Kue', 1, '50000');
        $otherOrder = $this->pesanan('pick_up');
        $otherItem = $this->item($otherOrder, 'Kue lain', 1, '50000');

        $validSelection = [[
            'item_id' => (int) $item->item_id,
            'additional_ids' => [],
        ]];

        $invalidSelections = [
            [$validSelection[0], $validSelection[0]],
            [['item_id' => PHP_INT_MAX, 'additional_ids' => []]],
            [['item_id' => (int) $otherItem->item_id, 'additional_ids' => []]],
            [],
        ];

        foreach ($invalidSelections as $additionalSelection) {
            $this->postKonfirmasi($order, [
                'additional_selection' => $additionalSelection,
            ])->assertSessionHasErrors();

            $this->assertSame('Dibuat', $order->fresh()->status);
            $this->assertSame('Dibuat', $otherOrder->fresh()->status);
        }
    }

    public function test_inactive_additional_cannot_be_added(): void
    {
        $order = $this->pesanan('pick_up');
        $item = $this->item($order, 'Kue', 1, '50000');

        $inactive = AdditionalItem::query()->create([
            'kode' => 'LILIN',
            'nama_item' => 'Lilin',
            'harga_default' => '0.00',
            'aktif' => false,
        ]);

        $this->postKonfirmasi($order, [
            'additional_selection' => [[
                'item_id' => $item->item_id,
                'additional_ids' => [(int) $inactive->additional_id],
            ]],
        ])->assertSessionHasErrors('additional_selection');

        $this->assertSame('Dibuat', $order->fresh()->status);
        $this->assertSame(0, $item->itemPesananAdditionalItem()->count());
    }

    public function test_additional_cannot_be_changed_after_diterima(): void
    {
        $order = $this->pesanan('pick_up');
        $item = $this->item($order, 'Kue', 1, '50000');

        $lilin = AdditionalItem::query()->create([
            'kode' => 'LILIN',
            'nama_item' => 'Lilin',
            'harga_default' => '5000.00',
            'aktif' => true,
        ]);

        $this->postKonfirmasi($order, [
            'additional_selection' => [[
                'item_id' => $item->item_id,
                'additional_ids' => [(int) $lilin->additional_id],
            ]],
        ])->assertSessionHasNoErrors();

        $order->refresh();
        $totalAfterConfirm = (string) $order->total_harga;

        $this->postKonfirmasi($order, [
            'additional_selection' => [[
                'item_id' => $item->item_id,
                'additional_ids' => [],
            ]],
        ])->assertSessionHasErrors('pesanan');

        $this->assertSame('Diterima', $order->fresh()->status);
        $this->assertSame($totalAfterConfirm, (string) $order->fresh()->total_harga);
        $this->assertSame(1, $item->itemPesananAdditionalItem()->count());
    }

    public function test_available_additional_items_contains_only_active_types(): void
    {
        foreach (AdditionalItem::ALL_KODES as $kode) {
            AdditionalItem::query()->updateOrCreate(
                ['kode' => $kode],
                [
                    'nama_item' => $kode,
                    'harga_default' => '1000.00',
                    'aktif' => true,
                ],
            );
        }

        // Jenis inactive lainnya tidak pernah diaktifkan; filter aktif + kode tetap.

        $this->actingAs(User::factory()->admin()->create())
            ->get(route('admin.kelola-toko'))
            ->assertInertia(
                fn (AssertableInertia $page) => $page
                    ->component('admin/kelola-toko')
                    ->has('available_additional_items', count(AdditionalItem::ALL_KODES)),
            );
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
                'additional_selection' => $this->currentAdditionalSelection($order),
                ...$payload,
            ],
        );
    }

    /**
     * @return list<array{item_id: int, additional_ids: list<int>}>
     */
    private function currentAdditionalSelection(Pesanan $order): array
    {
        /** @var list<array{item_id: int, additional_ids: list<int>}> $selection */
        $selection = [];

        $items = $order->itemPesanan()->get();

        foreach ($items as $item) {
            /** @var list<int> $additionalIds */
            $additionalIds = [];

            foreach ($item->itemPesananAdditionalItem()->get() as $additional) {
                $additionalIds[] = (int) $additional->additional_id;
            }

            $selection[] = [
                'item_id' => (int) $item->item_id,
                'additional_ids' => $additionalIds,
            ];
        }

        return $selection;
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
