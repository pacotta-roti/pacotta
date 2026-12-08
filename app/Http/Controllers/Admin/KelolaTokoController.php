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
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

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
            $subtotal = 0.0;

            foreach ($p->itemPesanan as $item) {
                $subtotal += (float) $item->harga_satuan * (int) $item->jumlah;

                foreach ($item->itemPesananAdditionalItem as $add) {
                    $subtotal += (float) $add->harga_satuan_snapshot * (int) $add->jumlah;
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
                'subtotal' => (float) $subtotal,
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
            'Menunggu konfirmasi' => 'Dibuat',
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
    public function konfirmasi(AdminOrderReviewRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $pesanan = Pesanan::where('pesanan_id', $validated['pesanan_id'])
            ->where('status', 'Dibuat')
            ->firstOrFail();

        /** @var User $admin */
        $admin = $request->user();

        $biayaPengiriman = (float) ($validated['biaya_pengiriman'] ?? 0);

        // Ongkir hanya berlaku untuk pesanan dengan metode delivery.
        if ($pesanan->metode_pengambilan !== 'delivery') {
            $biayaPengiriman = 0.0;
        }

        // Simpan ongkir
        $pesanan->update([
            'biaya_pengiriman' => $biayaPengiriman,
        ]);

        // Simpan harga custom per item (jika ada)
        if (! empty($validated['custom_harga'])) {
            foreach ($validated['custom_harga'] as $customHarga) {
                $itemId = (int) $customHarga['item_id'];
                $hargaFinal = (float) $customHarga['harga_final'];

                $itemPesanan = ItemPesanan::where('item_id', $itemId)
                    ->where('pesanan_id', $pesanan->pesanan_id)
                    ->first();

                if ($itemPesanan) {
                    $custom = $itemPesanan->customKarakter;

                    if ($custom) {
                        $custom->update([
                            'harga_final' => $hargaFinal,
                            'admin_id' => $admin->id,
                            'ditetapkan_pada' => Carbon::now('Asia/Jakarta'),
                        ]);
                    } else {
                        CustomKarakter::create([
                            'item_id' => $itemPesanan->item_id,
                            'foto_referensi_path' => null,
                            'catatan' => null,
                            'harga_final' => $hargaFinal,
                            'admin_id' => $admin->id,
                            'ditetapkan_pada' => Carbon::now('Asia/Jakarta'),
                        ]);
                    }
                }
            }
        }

        // Cek apakah ada custom karakter yang belum dihargai
        $pesanan->load([
            'itemPesanan.customKarakter',
            'itemPesanan.itemPesananAdditionalItem',
        ]);

        $customBelumDihargai = false;

        foreach ($pesanan->itemPesanan as $item) {
            if ($item->customKarakter && $item->customKarakter->harga_final === null) {
                $customBelumDihargai = true;
            }
        }

        if ($customBelumDihargai) {
            return back()->withErrors([
                'custom_harga' => 'Ada custom karakter yang belum dihargai.',
            ]);
        }

        // Cek batas pembayaran belum terlewat
        $now = Carbon::now('Asia/Jakarta');
        $batasPembayaran = Carbon::parse($pesanan->batas_pembayaran_pada);

        if ($now > $batasPembayaran) {
            return back()->withErrors([
                'pesanan_id' => 'Batas pembayaran sudah terlewat.',
            ]);
        }

        // Hitung ulang total dari server
        $totalHarga = 0.0;

        foreach ($pesanan->itemPesanan as $item) {
            $totalHarga += (float) $item->harga_satuan * (int) $item->jumlah;

            foreach ($item->itemPesananAdditionalItem as $add) {
                $totalHarga += (float) $add->harga_satuan_snapshot * (int) $add->jumlah;
            }

            if ($item->customKarakter && $item->customKarakter->harga_final !== null) {
                $totalHarga += (float) $item->customKarakter->harga_final;
            }
        }

        $totalHarga += $biayaPengiriman;

        DB::transaction(function () use (
            $pesanan,
            $admin,
            $totalHarga,
            $batasPembayaran
        ) {
            $pesanan->update([
                'total_harga' => $totalHarga,
                'status' => 'Diterima',
                'difinalisasi_pada' => Carbon::now('Asia/Jakarta'),
                'admin_finalisasi_id' => $admin->id,
                'batas_pembayaran_pada' => $batasPembayaran->format('Y-m-d H:i:s'),
            ]);

            RiwayatStatusPesanan::create([
                'pesanan_id' => $pesanan->pesanan_id,
                'status_lama' => 'Dibuat',
                'status_baru' => 'Diterima',
                'diubah_oleh' => 'Admin',
                'admin_id' => $admin->id,
                'keterangan' => 'Pesanan dikonfirmasi. Harga dan deadline terkunci.',
                'diubah_pada' => Carbon::now('Asia/Jakarta'),
            ]);
        });

        return redirect()
            ->route('admin.daftar-pesanan')
            ->with('success', 'Pesanan '.$pesanan->nomor_pesanan.' dikonfirmasi. Status: Diterima.');
    }

    /**
     * Tolak pesanan dengan alasan wajib.
     */
    public function tolak(AdminOrderReviewRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $pesanan = Pesanan::where('pesanan_id', $validated['pesanan_id'])
            ->where('status', 'Dibuat')
            ->firstOrFail();

        /** @var User $admin */
        $admin = $request->user();

        DB::transaction(function () use (
            $pesanan,
            $admin,
            $validated
        ) {
            $pesanan->update([
                'status' => 'Ditolak',
                'catatan_penolakan' => $validated['alasan_penolakan'],
            ]);

            RiwayatStatusPesanan::create([
                'pesanan_id' => $pesanan->pesanan_id,
                'status_lama' => 'Dibuat',
                'status_baru' => 'Ditolak',
                'diubah_oleh' => 'Admin',
                'admin_id' => $admin->id,
                'keterangan' => 'Pesanan ditolak oleh admin: '.$validated['alasan_penolakan'],
                'diubah_pada' => Carbon::now('Asia/Jakarta'),
            ]);
        });

        return redirect()
            ->route('admin.kelola-toko')
            ->with('success', 'Pesanan '.$pesanan->nomor_pesanan.' ditolak.');
    }
}
