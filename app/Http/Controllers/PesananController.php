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
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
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
                'nama_pembeli' => $this->namaPembeli($pembeli, $validated),
                'kontak_pembeli' => $this->kontakPembeli($pembeli, $validated),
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

        // Jangan auto-redirect ke /lacak-pesanan; frontend munculkan popup.
        return back()
            ->with('success', 'Pesanan berhasil dibuat. Nomor pesanan: '.$nomorPesanan)
            ->with('nomor_pesanan', $nomorPesanan);
    }

    /**
     * Fase 5 — `/lacak-pesanan`.
     *
     * Kirim seluruh pesanan milik `auth.user` (terbaru lebih dulu) ke halaman
     * `lacak-pesanan`, plus `highlightNomorPesanan` untuk menandai pesanan
     * yang baru dibuat. Sumber `nomor_pesanan`:
     *   1. query `?nomor_pesanan=...`, atau
     *   2. flash session `nomor_pesanan` (di-set `PesananController@store`).
     *
     * Tidak wajib untuk memenuhi popup konfirmasi; route sudah `auth`.
     */
    public function lacak(Request $request): Response
    {
        $user = $request->user();

        if ($user === null) {
            abort(403);
        }

        $orders = Pesanan::query()
            ->where('pembeli_id', $user->id)
            ->with([
                'itemPesanan.menu',
                'itemPesanan.itemPesananAdditionalItem',
                'itemPesanan.customKarakter',
            ])
            ->orderByDesc('created_at')
            ->orderByDesc('pesanan_id')
            ->get()
            ->map(fn (Pesanan $pesanan): array => $this->trackedOrder($pesanan))
            ->values()
            ->all();

        return Inertia::render('lacak-pesanan', [
            'orders' => $orders,
            'highlightNomorPesanan' => $this->highlightNomorPesanan($request),
        ]);
    }

    /**
     * @param  array<string, mixed>  $validated
     */
    private function namaPembeli(User $pembeli, array $validated): string
    {
        $nama = $validated['nama_pembeli'] ?? null;

        if (is_string($nama) && trim($nama) !== '') {
            return trim($nama);
        }

        return $pembeli->name;
    }

    /**
     * @param  array<string, mixed>  $validated
     */
    private function kontakPembeli(User $pembeli, array $validated): string
    {
        $kontak = $validated['kontak_pembeli'] ?? null;

        if (is_string($kontak) && trim($kontak) !== '') {
            return $kontak;
        }

        $fallback = is_string($pembeli->no_whatsapp)
            ? $this->normalizeWhatsApp($pembeli->no_whatsapp)
            : '';

        return $fallback !== '' ? $fallback : '';
    }

    private function normalizeWhatsApp(string $value): string
    {
        $digits = preg_replace('/\D+/', '', $value) ?? '';

        if (str_starts_with($digits, '0')) {
            $digits = '62'.substr($digits, 1);
        } elseif (str_starts_with($digits, '8')) {
            $digits = '62'.$digits;
        }

        return $digits;
    }

    private function highlightNomorPesanan(Request $request): ?string
    {
        $query = $request->query('nomor_pesanan');

        if (is_string($query) && $query !== '') {
            return $query;
        }

        $flash = $request->session()->get('nomor_pesanan');

        return is_string($flash) && $flash !== '' ? $flash : null;
    }

    /**
     * Serialisasi `Pesanan` untuk halaman `lacak-pesanan`.
     *
     * @return array{
     *     orderNumber: string,
     *     nomorPesanan: string,
     *     customerName: string,
     *     customerPhone: string,
     *     status: string,
     *     total: float,
     *     createdAt: string,
     *     updatedAt: string,
     *     deliveryAddress: string|null,
     *     metodePengambilan: string,
     *     tanggalPelaksanaan: string,
     *     batasPembayaranPada: string|null,
     *     biayaPengiriman: float,
     *     items: array<int, array{
     *         itemId: string,
     *         menuId: string,
     *         namaMenu: string,
     *         jumlah: int,
     *         hargaSatuan: float,
     *         catatanItem: string|null,
     *         subtotal: float,
     *         imageUrl: string,
     *         additionalItems: array<int, array{
     *             additionalId: string,
     *             namaItem: string,
     *             jumlah: int,
     *             hargaSatuan: float
     *         }>,
     *         customKarakter: array{
     *             catatan: string|null,
     *             fotoReferensiPath: string|null,
     *             hargaFinal: float|null
     *         }|null
     *     }>
     * }
     */
    private function trackedOrder(Pesanan $pesanan): array
    {
        $items = $pesanan->itemPesanan
            ->map(function (ItemPesanan $item): array {
                $additionalItems = array_values($item->itemPesananAdditionalItem
                    ->map(
                        /**
                         * @return array{additionalId: string, namaItem: string, jumlah: int, hargaSatuan: float}
                         */
                        fn (ItemPesananAdditionalItem $add): array => [
                            'additionalId' => (string) $add->additional_id,
                            'namaItem' => $add->nama_item_snapshot,
                            'jumlah' => (int) $add->jumlah,
                            'hargaSatuan' => (float) $add->harga_satuan_snapshot,
                        ],
                    )
                    ->all());

                $custom = $item->customKarakter;

                return [
                    'itemId' => (string) $item->item_id,
                    'menuId' => (string) $item->menu_id,
                    'namaMenu' => $item->nama_menu_snapshot,
                    'jumlah' => (int) $item->jumlah,
                    'hargaSatuan' => (float) $item->harga_satuan,
                    'catatanItem' => $item->catatan_item,
                    'subtotal' => $this->subtotalItem($item),
                    'imageUrl' => $this->orderImageUrl($item),
                    'additionalItems' => $additionalItems,
                    'customKarakter' => $custom === null ? null : [
                        'catatan' => $custom->catatan,
                        'fotoReferensiPath' => $custom->foto_referensi_path,
                        'hargaFinal' => $custom->harga_final !== null
                            ? (float) $custom->harga_final
                            : null,
                    ],
                ];
            })
            ->values()
            ->all();

        return [
            'orderNumber' => $pesanan->nomor_pesanan,
            'nomorPesanan' => $pesanan->nomor_pesanan,
            'customerName' => $pesanan->nama_pembeli,
            'customerPhone' => $pesanan->kontak_pembeli,
            'status' => $pesanan->status,
            'total' => (float) $pesanan->total_harga,
            'createdAt' => $pesanan->created_at?->toISOString() ?? '',
            'updatedAt' => $pesanan->updated_at?->toISOString() ?? '',
            'deliveryAddress' => $pesanan->alamat_pengiriman,
            'metodePengambilan' => $pesanan->metode_pengambilan,
            'tanggalPelaksanaan' => $pesanan->tanggal_pelaksanaan->format('Y-m-d'),
            'batasPembayaranPada' => $pesanan->batas_pembayaran_pada->toISOString(),
            'biayaPengiriman' => (float) $pesanan->biaya_pengiriman,
            'items' => $items,
        ];
    }

    private function subtotalItem(ItemPesanan $item): float
    {
        $subtotal = (float) $item->harga_satuan * (int) $item->jumlah;

        foreach ($item->itemPesananAdditionalItem as $add) {
            $subtotal += (float) $add->harga_satuan_snapshot * (int) $add->jumlah;
        }

        return $subtotal;
    }

    private function orderImageUrl(ItemPesanan $item): string
    {
        $filename = $item->menu?->gambar_menu;

        $valid = is_string($filename)
            && $filename !== ''
            && preg_match('/\A[A-Za-z0-9_-]+\.(?:png|jpe?g)\z/i', $filename) === 1;

        if ($valid
            && Storage::disk('public')->exists('product-images/'.$filename)) {
            return route('product-images.show', ['filename' => $filename]);
        }

        return asset('images/strawberry-shortcake.png');
    }
}
