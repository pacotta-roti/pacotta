<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\AdminOrderReviewRequest;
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
                'biaya_tambahan' => (float) $p->biaya_tambahan,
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

        return Inertia::render('admin/kelola-toko', [
            'orders' => $orders,
            'statuses' => $statuses,
            'filters' => $request->only(['search']),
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

        $nomorPesanan = DB::transaction(function () use (
            $pesanan,
            $admin,
            $validated,
            $customHargaInput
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

            try {
                $biayaTambahanCents = Money::toCents($validated['biaya_tambahan'] ?? 0);
            } catch (InvalidArgumentException) {
                throw ValidationException::withMessages([
                    'biaya_tambahan' => 'Biaya tambahan harus berupa angka >= 0.',
                ]);
            }

            $totalHargaCents += $biayaTambahanCents;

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
                'biaya_tambahan' => Money::fromCents($biayaTambahanCents),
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
