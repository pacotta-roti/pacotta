<?php

namespace App\Http\Controllers;

use App\Http\Requests\Auth\OrderRequest;
use App\Models\AdditionalItem;
use App\Models\CustomKarakter;
use App\Models\ItemPesanan;
use App\Models\ItemPesananAdditionalItem;
use App\Models\Menu;
use App\Models\Pesanan;
use App\Models\RiwayatStatusPesanan;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PesananController extends Controller
{
    /**
     * Tampilkan halaman formulir pemesanan.
     */
    public function create(): Response
    {
        return Inertia::render('pemesanan', [
            'cartItems' => [],
        ]);
    }

    /**
     * Simpan pesanan baru secara atomic dengan item, additional item,
     * dan custom karakter (per baris kue).
     */
    public function store(OrderRequest $request): RedirectResponse
    {
        /** @var User $pembeli */
        $pembeli = $request->user();

        $validated = $request->validated();

        $tanggalPelaksanaan = \DateTime::createFromFormat(
            'Y-m-d',
            $validated['tanggal_pelaksanaan']
        );

        if (! $tanggalPelaksanaan instanceof \DateTime) {
            throw ValidationException::withMessages([
                'tanggal_pelaksanaan' => 'Tanggal pelaksanaan tidak valid.',
            ]);
        }

        // Batas pembayaran = H-1 pukul 19:00:00 WIB
        $batasPembayaran = clone $tanggalPelaksanaan;
        $batasPembayaran->modify('-1 day');
        $batasPembayaran->setTime(19, 0, 0);
        $batasPembayaran->setTimezone(new \DateTimeZone('Asia/Jakarta'));

        $nomorPesanan = 'PCT-'.Str::upper(Str::random(8));

        DB::transaction(function () use (
            $pembeli,
            $validated,
            $tanggalPelaksanaan,
            $batasPembayaran,
            $nomorPesanan
        ) {
            $pesanan = Pesanan::create([
                'pembeli_id' => $pembeli->id,
                'nomor_pesanan' => $nomorPesanan,
                'nama_pembeli' => $validated['nama_pembeli'],
                'kontak_pembeli' => $validated['kontak_pembeli'],
                'metode_pengambilan' => $validated['metode_pengambilan'],
                'alamat_pengiriman' => $validated['alamat_pengiriman'] ?? null,
                'tanggal_pelaksanaan' => $tanggalPelaksanaan->format('Y-m-d'),
                'catatan_custom' => null,
                'biaya_pengiriman' => 0,
                'total_harga' => 0,
                'status' => 'Dibuat',
                'batas_pembayaran_pada' => $batasPembayaran->format('Y-m-d H:i:s'),
                'admin_finalisasi_id' => null,
            ]);

            $totalHarga = 0;

            foreach ($validated['items'] as $itemData) {
                $menu = Menu::where('menu_id', $itemData['menu_id'])
                    ->whereNull('deleted_at')
                    ->firstOrFail();

                $hargaSatuan = (float) $menu->harga_dasar;
                $subtotalItem = $hargaSatuan * (int) $itemData['jumlah'];

                $itemPesanan = ItemPesanan::create([
                    'pesanan_id' => $pesanan->pesanan_id,
                    'menu_id' => $menu->menu_id,
                    'jumlah' => (int) $itemData['jumlah'],
                    'catatan_item' => $itemData['catatan_item'] ?? null,
                    'harga_satuan' => $hargaSatuan,
                    'nama_menu_snapshot' => $menu->nama_menu,
                ]);

                $totalHarga += $subtotalItem;

                // Additional item per baris item (cake line)
                $additionalItems = $itemData['additional_items'] ?? [];

                foreach ($additionalItems as $addData) {
                    $additional = AdditionalItem::where('additional_id', $addData['additional_id'])
                        ->where('aktif', true)
                        ->firstOrFail();

                    $hargaAddOn = (float) $additional->harga_default;
                    $jumlahAddOn = (int) ($addData['jumlah'] ?? 1);

                    ItemPesananAdditionalItem::create([
                        'item_id' => $itemPesanan->item_id,
                        'additional_id' => $additional->additional_id,
                        'nama_item_snapshot' => $additional->nama_item,
                        'jumlah' => $jumlahAddOn,
                        'harga_satuan_snapshot' => $hargaAddOn,
                        'diedit_oleh_admin' => false,
                    ]);

                    $totalHarga += $hargaAddOn * $jumlahAddOn;
                }

                // Custom karakter per baris item (maksimal 1)
                $customData = $validated['custom_karakter'] ?? [];
                $customForItem = null;

                foreach ($customData as $c) {
                    if ((int) $c['item_id'] === $itemPesanan->item_id) {
                        $customForItem = $c;
                        break;
                    }
                }

                if ($customForItem) {
                    CustomKarakter::create([
                        'item_id' => $itemPesanan->item_id,
                        'foto_referensi_path' => $customForItem['foto_referensi_path'] ?? null,
                        'catatan' => $customForItem['catatan'] ?? null,
                        'harga_final' => null, // Belum ditetapkan admin
                        'admin_id' => null,
                        'ditetapkan_pada' => null,
                    ]);
                }
            }

            // Update total_harga setelah semua item dihitung
            $pesanan->update([
                'total_harga' => $totalHarga,
            ]);

            // Riwayat status awal
            RiwayatStatusPesanan::create([
                'pesanan_id' => $pesanan->pesanan_id,
                'status_lama' => null,
                'status_baru' => 'Dibuat',
                'diubah_oleh' => 'Pembeli',
                'pembeli_id' => $pembeli->id,
                'admin_id' => null,
                'keterangan' => 'Pesanan dibuat melalui formulir pemesanan.',
                'diubah_pada' => now('Asia/Jakarta'),
            ]);
        });

        return redirect()
            ->route('lacak-pesanan')
            ->with('success', 'Pesanan berhasil dibuat. Nomor pesanan: '.$nomorPesanan);
    }
}
