<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\AdminOrderReviewRequest;
use App\Models\AdditionalItem;
use App\Models\CustomKarakter;
use App\Models\ItemPesanan;
use App\Models\ItemPesananAdditionalItem;
use App\Models\Pesanan;
use App\Models\RiwayatStatusPesanan;
use App\Models\User;
use App\Support\BatasPembayaran;
use App\Support\Money;
use App\Support\Waktu;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class KelolaTokoController extends Controller
{
    /**
     * Tampilkan daftar pesanan masuk (status Dibuat) yang perlu direview admin.
     * Ini adalah halaman Kelola Toko.
     */
    public function index(Request $request): Response
    {
        $query = Pesanan::with([
            'pembeli',
            'itemPesanan.menu',
            'itemPesanan.itemPesananAdditionalItem.additionalItem',
            'itemPesanan.customKarakter',
        ])
            ->where('status', 'Dibuat')
            ->orderBy('batas_pembayaran_pada')
            ->orderByDesc('created_at');

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('nomor_pesanan', 'like', '%'.$search.'%')
                    ->orWhere('nama_pembeli', 'like', '%'.$search.'%')
                    ->orWhere('kontak_pembeli', 'like', '%'.$search.'%');
            });
        }

        $pesanan = $query->get();

        $orders = [];

        foreach ($pesanan as $p) {
            $items = $p->itemPesanan->map(function (ItemPesanan $item): array {
                $additional = $item->itemPesananAdditionalItem->map(
                    /**
                     * @return array{additional_id: string, nama_item: string, jumlah: int, harga_satuan: float}
                     */
                    function (ItemPesananAdditionalItem $add): array {
                        return [
                            'additional_id' => (string) $add->additional_id,
                            'nama_item' => $add->nama_item_snapshot,
                            'jumlah' => (int) $add->jumlah,
                            'harga_satuan' => (float) $add->harga_satuan_snapshot,
                        ];
                    },
                );

                $custom = $item->customKarakter;

                return [
                    'item_id' => (string) $item->item_id,
                    'menu_id' => (string) $item->menu_id,
                    'nama_menu' => $item->nama_menu_snapshot,
                    'jumlah' => (int) $item->jumlah,
                    'catatan_item' => $item->catatan_item,
                    'harga_satuan' => (float) $item->harga_satuan,
                    'additional_items' => $additional,
                    'custom_karakter' => $custom ? [
                        'custom_id' => (string) $custom->custom_id,
                        'foto_referensi_path' => $custom->foto_referensi_path,
                        'foto_referensi_url' => is_string($custom->foto_referensi_path) && $custom->foto_referensi_path !== ''
                            ? route('admin.custom-karakter.foto', $custom->custom_id)
                            : null,
                        'catatan' => $custom->catatan,
                        'harga_final' => $custom->harga_final !== null
                            ? (float) $custom->harga_final
                            : null,
                        'ditetapkan_pada' => $custom->ditetapkan_pada,
                        'admin_id' => $custom->admin_id,
                    ] : null,
                ];
            });

            // Hitung subtotal dari server (tanpa ongkir dan custom yang belum dihargai)
            $subtotalCents = 0;

            foreach ($p->itemPesanan as $item) {
                $subtotalCents += Money::toCents($item->harga_satuan) * (int) $item->jumlah;

                foreach ($item->itemPesananAdditionalItem as $add) {
                    $subtotalCents += Money::toCents($add->harga_satuan_snapshot) * (int) $add->jumlah;
                }
            }

            $orders[] = [
                'id' => (string) $p->pesanan_id,
                'order_number' => $p->nomor_pesanan,
                'status' => $p->status,
                'customer_name' => $p->nama_pembeli,
                'customer_phone' => $p->kontak_pembeli,
                'delivery_type' => $p->metode_pengambilan,
                'delivery_address' => $p->alamat_pengiriman,
                'tanggal_pelaksanaan' => $p->tanggal_pelaksanaan,
                'batas_pembayaran_pada' => $p->batas_pembayaran_pada,
                'subtotal' => (float) Money::fromCents($subtotalCents),
                'biaya_pengiriman' => (float) $p->biaya_pengiriman,
                'total_harga' => (float) $p->total_harga,
                'catatan_penolakan' => $p->catatan_penolakan,
                'created_at' => $p->created_at,
                'items' => $items,
                'has_pending_custom' => $items->contains(
                    fn (array $item): bool => $item['custom_karakter'] !== null && $item['custom_karakter']['harga_final'] === null,
                ),
            ];
        }
        $statuses = [
            'Semua status' => null,
            'Dibuat' => 'Dibuat',
        ];

        $availableAdditionalItems = AdditionalItem::query()
            ->where('aktif', true)
            ->whereIn('kode', AdditionalItem::FIXED_KODES)
            ->orderBy('kode')
            ->get()
            ->map(fn (AdditionalItem $additional): array => [
                'additional_id' => (string) $additional->additional_id,
                'nama_item' => $additional->nama_item,
                'harga_satuan' => (float) $additional->harga_default,
            ])
            ->values()
            ->all();

        return Inertia::render('admin/kelola-toko', [
            'orders' => $orders,
            'statuses' => $statuses,
            'filters' => $request->only(['search']),
            'available_additional_items' => $availableAdditionalItems,
        ]);
    }

    /**
     * Konfirmasi pesanan: set ongkir + harga custom, hitung total, kunci,
     * ubah status menjadi Diterima, set deadline H-1 19:00 WIB.
     * Digunakan dari halaman Kelola Toko via ConfirmFinalBillModal.
     */
    public function konfirmasi(AdminOrderReviewRequest $request, Pesanan $pesanan): RedirectResponse
    {
        $validated = $request->validated();

        if (
            array_key_exists('pesanan_id', $validated)
            && $validated['pesanan_id'] !== null
            && (int) $validated['pesanan_id'] !== $pesanan->pesanan_id
        ) {
            throw ValidationException::withMessages([
                'pesanan' => 'ID pesanan pada route dan payload tidak cocok.',
            ]);
        }

        $admin = $request->user();

        if (! $admin instanceof User || ! $admin->is_admin) {
            abort(403);
        }

        $customHargaInput = $validated['custom_harga'] ?? [];

        if (! is_array($customHargaInput)) {
            throw ValidationException::withMessages([
                'custom_harga' => 'Harga custom harus berupa array.',
            ]);
        }

        $additionalSelectionInput = $validated['additional_selection'] ?? [];

        $nomorPesanan = DB::transaction(function () use (
            $pesanan,
            $admin,
            $validated,
            $customHargaInput,
            $additionalSelectionInput
        ): string {
            $pesananTerkunci = Pesanan::query()
                ->lockForUpdate()
                ->findOrFail($pesanan->pesanan_id);

            if ($pesananTerkunci->status !== 'Dibuat') {
                throw ValidationException::withMessages([
                    'pesanan' => 'Pesanan tidak lagi berstatus Dibuat.',
                ]);
            }

            if (BatasPembayaran::sudahLewat($pesananTerkunci)) {
                throw ValidationException::withMessages([
                    'pesanan' => 'Batas pembayaran sudah terlewat.',
                ]);
            }

            $pesananTerkunci->load([
                'itemPesanan.customKarakter',
                'itemPesanan.itemPesananAdditionalItem',
            ]);

            /** @var array<int, int> $customInputs */
            $customInputs = [];

            foreach ($customHargaInput as $customHarga) {
                if (! is_array($customHarga)) {
                    throw ValidationException::withMessages([
                        'custom_harga' => 'Setiap harga custom harus berupa object.',
                    ]);
                }

                $itemId = (int) ($customHarga['item_id'] ?? 0);
                $hargaFinal = $customHarga['harga_final'] ?? null;

                if (array_key_exists($itemId, $customInputs)) {
                    throw ValidationException::withMessages([
                        'custom_harga' => 'Harga custom per baris hanya boleh diisi satu kali.',
                    ]);
                }

                try {
                    $customInputs[$itemId] = Money::toCents($hargaFinal);
                } catch (InvalidArgumentException) {
                    throw ValidationException::withMessages([
                        'custom_harga' => 'Harga custom harus berupa angka >= 0 maksimal 2 digit desimal.',
                    ]);
                }
            }

            /** @var array<int, CustomKarakter> $customItems */
            $customItems = [];

            foreach ($pesananTerkunci->itemPesanan as $item) {
                $custom = $item->customKarakter;

                if ($custom instanceof CustomKarakter) {
                    $customItems[$item->item_id] = $custom;
                }
            }

            $customItemIds = array_keys($customItems);
            $providedItemIds = array_keys($customInputs);

            $missingItemIds = array_diff($customItemIds, $providedItemIds);
            $unknownItemIds = array_diff($providedItemIds, $customItemIds);

            if ($missingItemIds !== [] || $unknownItemIds !== []) {
                throw ValidationException::withMessages([
                    'custom_harga' => 'Semua baris custom harus dihargai; item_id custom harus valid.',
                ]);
            }

            // Custom hanya boleh dihargai jika record custom + foto referensi valid.
            foreach ($customItems as $itemId => $custom) {
                $fotoReferensiPath = $custom->foto_referensi_path;

                if (
                    ! is_string($fotoReferensiPath)
                    || trim($fotoReferensiPath) === ''
                    || ! Storage::disk('local')->fileExists($fotoReferensiPath)
                ) {
                    throw ValidationException::withMessages([
                        'custom_harga' => 'Foto referensi custom karakter wajib tersedia.',
                    ]);
                }
            }

            $diubahPada = Waktu::sekarang();

            /** @var list<int> $orderItemIds */
            $orderItemIds = [];

            foreach ($pesananTerkunci->itemPesanan as $item) {
                $orderItemIds[] = (int) $item->item_id;
            }

            $additionalSelection = $this->normalizeAdditionalSelection(
                $additionalSelectionInput,
                $orderItemIds,
            );

            /** @var array<int, AdditionalItem> $additionalItemsById */
            $additionalItemsById = [];

            $fixedAdditionalItems = AdditionalItem::query()
                ->whereIn('kode', AdditionalItem::FIXED_KODES)
                ->get();

            foreach ($fixedAdditionalItems as $additionalItem) {
                $additionalItemsById[(int) $additionalItem->additional_id] = $additionalItem;
            }

            foreach ($pesananTerkunci->itemPesanan as $item) {
                $itemId = (int) $item->item_id;
                $jumlah = (int) $item->jumlah;
                $desiredAdditionalIds = $additionalSelection[$itemId];

                /** @var list<int> $currentAdditionalIds */
                $currentAdditionalIds = [];

                foreach ($item->itemPesananAdditionalItem as $add) {
                    $currentAdditionalIds[] = (int) $add->additional_id;
                }

                foreach ($desiredAdditionalIds as $additionalId) {
                    if (! array_key_exists($additionalId, $additionalItemsById)) {
                        throw ValidationException::withMessages([
                            'additional_selection' => 'Jenis additional di luar daftar ditolak.',
                        ]);
                    }
                }

                $idsToRemove = array_values(array_diff(
                    $currentAdditionalIds,
                    $desiredAdditionalIds,
                ));

                $idsToAdd = array_values(array_diff(
                    $desiredAdditionalIds,
                    $currentAdditionalIds,
                ));

                if ($idsToRemove !== []) {
                    ItemPesananAdditionalItem::query()
                        ->where('item_id', $itemId)
                        ->whereIn('additional_id', $idsToRemove)
                        ->delete();
                }

                foreach ($idsToAdd as $additionalId) {
                    $additionalItem = $additionalItemsById[$additionalId];

                    if (! $additionalItem->aktif) {
                        throw ValidationException::withMessages([
                            'additional_selection' => 'Jenis additional tidak aktif.',
                        ]);
                    }

                    ItemPesananAdditionalItem::create([
                        'item_id' => $itemId,
                        'additional_id' => $additionalItem->additional_id,
                        'nama_item_snapshot' => $additionalItem->nama_item,
                        'jumlah' => $jumlah,
                        'harga_satuan_snapshot' => (string) $additionalItem->harga_default,
                        'diedit_oleh_admin' => true,
                        'diedit_pada' => $diubahPada,
                    ]);
                }
            }

            $pesananTerkunci->load([
                'itemPesanan.customKarakter',
                'itemPesanan.itemPesananAdditionalItem',
            ]);

            $totalHargaCents = 0;

            foreach ($pesananTerkunci->itemPesanan as $item) {
                $itemId = (int) $item->item_id;
                $jumlah = (int) $item->jumlah;

                $totalHargaCents += Money::toCents($item->harga_satuan) * $jumlah;

                foreach ($item->itemPesananAdditionalItem as $add) {
                    $totalHargaCents += Money::toCents($add->harga_satuan_snapshot) * (int) $add->jumlah;
                }

                if (isset($customInputs[$itemId])) {
                    $totalHargaCents += $customInputs[$itemId] * $jumlah;
                }
            }

            if ($pesananTerkunci->metode_pengambilan === 'delivery') {
                try {
                    $biayaPengirimanCents = Money::toCents($validated['biaya_pengiriman'] ?? null);
                } catch (InvalidArgumentException) {
                    throw ValidationException::withMessages([
                        'biaya_pengiriman' => 'Biaya pengiriman harus berupa angka >= 0.',
                    ]);
                }
            } else {
                // Pick-up tidak dikenakan ongkir, walaupun payload mengirim angka.
                $biayaPengirimanCents = 0;
            }

            $totalHargaCents += $biayaPengirimanCents;

            // Harga custom, shipping, total, status, actor, timestamp,
            // dan history disimpan dalam satu transaksi.
            foreach ($customItems as $itemId => $custom) {
                $custom->update([
                    'harga_final' => Money::fromCents($customInputs[$itemId]),
                    'admin_id' => $admin->id,
                    'ditetapkan_pada' => $diubahPada,
                ]);
            }

            $pesananTerkunci->update([
                'biaya_pengiriman' => Money::fromCents($biayaPengirimanCents),
                'total_harga' => Money::fromCents($totalHargaCents),
                'status' => 'Diterima',
                'difinalisasi_pada' => $diubahPada,
                'admin_finalisasi_id' => $admin->id,
            ]);

            RiwayatStatusPesanan::create([
                'pesanan_id' => $pesananTerkunci->pesanan_id,
                'status_lama' => 'Dibuat',
                'status_baru' => 'Diterima',
                'diubah_oleh' => 'Admin',
                'admin_id' => $admin->id,
                'keterangan' => 'Pesanan dikonfirmasi. Harga dan deadline terkunci.',
                'diubah_pada' => $diubahPada,
            ]);

            return $pesananTerkunci->nomor_pesanan;
        });

        return redirect()
            ->route('admin.daftar-pesanan')
            ->with('success', 'Pesanan '.$nomorPesanan.' dikonfirmasi. Status: Diterima.');
    }

    /**
     * Validasi pilihan additional final per baris kue.
     *
     * @param  list<int>  $orderItemIds
     * @return array<int, list<int>>
     */
    private function normalizeAdditionalSelection(mixed $input, array $orderItemIds): array
    {
        if (! is_array($input)) {
            throw ValidationException::withMessages([
                'additional_selection' => 'Pilihan additional harus berupa array.',
            ]);
        }

        /** @var array<int, list<int>> $selection */
        $selection = [];

        foreach ($input as $entry) {
            if (! is_array($entry)) {
                throw ValidationException::withMessages([
                    'additional_selection' => 'Setiap pilihan additional harus berupa object.',
                ]);
            }

            $itemId = $this->integerId($entry['item_id'] ?? null);

            if ($itemId === null || $itemId < 1) {
                throw ValidationException::withMessages([
                    'additional_selection' => 'Baris pesanan additional tidak valid.',
                ]);
            }

            if (array_key_exists($itemId, $selection)) {
                throw ValidationException::withMessages([
                    'additional_selection' => 'Pilihan additional per baris hanya boleh dikirim satu kali.',
                ]);
            }

            $additionalIdsInput = $entry['additional_ids'] ?? null;

            if (! is_array($additionalIdsInput)) {
                throw ValidationException::withMessages([
                    'additional_selection' => 'Pilihan additional per baris harus berupa array.',
                ]);
            }

            /** @var list<int> $additionalIds */
            $additionalIds = [];

            foreach ($additionalIdsInput as $additionalIdValue) {
                $additionalId = $this->integerId($additionalIdValue);

                if ($additionalId === null || $additionalId < 1) {
                    throw ValidationException::withMessages([
                        'additional_selection' => 'Jenis additional tidak valid.',
                    ]);
                }

                if (in_array($additionalId, $additionalIds, true)) {
                    throw ValidationException::withMessages([
                        'additional_selection' => 'Jenis additional per baris tidak boleh dipilih dua kali.',
                    ]);
                }

                $additionalIds[] = $additionalId;
            }

            $selection[$itemId] = $additionalIds;
        }

        $missingItemIds = array_diff($orderItemIds, array_keys($selection));
        $unknownItemIds = array_diff(array_keys($selection), $orderItemIds);

        if ($missingItemIds !== [] || $unknownItemIds !== []) {
            throw ValidationException::withMessages([
                'additional_selection' => 'Semua baris pesanan harus memiliki pilihan additional; item_id harus valid.',
            ]);
        }

        return $selection;
    }

    private function integerId(mixed $value): ?int
    {
        if (is_int($value)) {
            return $value;
        }

        if (is_string($value) && preg_match('/^\d+$/D', $value) === 1) {
            $integer = filter_var($value, FILTER_VALIDATE_INT);

            return $integer === false ? null : $integer;
        }

        return null;
    }

    /**
     * Tolak pesanan dengan alasan wajib.
     */
    public function tolak(AdminOrderReviewRequest $request, Pesanan $pesanan): RedirectResponse
    {
        $validated = $request->validated();

        if (
            array_key_exists('pesanan_id', $validated)
            && $validated['pesanan_id'] !== null
            && (int) $validated['pesanan_id'] !== $pesanan->pesanan_id
        ) {
            throw ValidationException::withMessages([
                'pesanan' => 'ID pesanan pada route dan payload tidak cocok.',
            ]);
        }

        $admin = $request->user();

        if (! $admin instanceof User || ! $admin->is_admin) {
            abort(403);
        }

        $nomorPesanan = DB::transaction(function () use ($pesanan, $admin, $validated): string {
            $pesananTerkunci = Pesanan::query()
                ->lockForUpdate()
                ->findOrFail($pesanan->pesanan_id);

            if ($pesananTerkunci->status !== 'Dibuat') {
                throw ValidationException::withMessages([
                    'pesanan' => 'Pesanan tidak lagi berstatus Dibuat.',
                ]);
            }

            if (BatasPembayaran::sudahLewat($pesananTerkunci)) {
                throw ValidationException::withMessages([
                    'pesanan' => 'Batas pembayaran sudah terlewat.',
                ]);
            }

            $alasanPenolakan = trim((string) $validated['alasan_penolakan']);

            $pesananTerkunci->update([
                'status' => 'Ditolak',
                'catatan_penolakan' => $alasanPenolakan,
            ]);

            RiwayatStatusPesanan::create([
                'pesanan_id' => $pesananTerkunci->pesanan_id,
                'status_lama' => 'Dibuat',
                'status_baru' => 'Ditolak',
                'diubah_oleh' => 'Admin',
                'admin_id' => $admin->id,
                'keterangan' => 'Pesanan ditolak oleh admin: '.$alasanPenolakan,
                'diubah_pada' => Waktu::sekarang(),
            ]);

            return $pesananTerkunci->nomor_pesanan;
        });

        return redirect()
            ->route('admin.kelola-toko')
            ->with('success', 'Pesanan '.$nomorPesanan.' ditolak.');
    }
}
