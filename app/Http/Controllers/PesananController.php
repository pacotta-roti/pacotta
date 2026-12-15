<?php

namespace App\Http\Controllers;

use App\Http\Requests\Auth\OrderRequest;
use App\Models\AdditionalItem;
use App\Models\CustomKarakter;
use App\Models\ItemPesanan;
use App\Models\ItemPesananAdditionalItem;
use App\Models\KeranjangItem;
use App\Models\Menu;
use App\Models\Pembayaran;
use App\Models\Pesanan;
use App\Models\RiwayatStatusPesanan;
use App\Models\User;
use App\Services\CartService;
use App\Services\MenuSerializer;
use App\Services\MetodePembayaranService;
use App\Support\BatasPembayaran;
use App\Support\Money;
use App\Support\Waktu;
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
    public function __construct(
        private readonly MetodePembayaranService $metodePembayaran,
    ) {}

    /**
     * Tampilkan halaman formulir pemesanan.
     */
    public function create(Request $request): Response
    {
        $user = $request->user();
        $cartItems = [];

        if ($user instanceof User) {
            $cartItems = app(CartService::class)->selectedForCheckout($user);
        }

        return Inertia::render('pemesanan', [
            'cartItems' => $cartItems,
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

        // Batas pembayaran = H-1 pukul 19:00:00 WIB; disimpan sebagai UTC.
        $batasPembayaran = BatasPembayaran::untuk($tanggalPelaksanaan->format('Y-m-d'));

        $nomorPesanan = 'PCT-'.Str::upper(Str::random(8));

        DB::transaction(function () use (
            $pembeli,
            $validated,
            $tanggalPelaksanaan,
            $batasPembayaran,
            $nomorPesanan
        ): void {
            $keranjangItems = $pembeli->keranjangItems()
                ->with(['menu', 'additionalItems'])
                ->where('dicentang', true)
                ->whereHas('menu')
                ->lockForUpdate()
                ->orderBy('keranjang_item_id')
                ->get();

            if ($keranjangItems->isEmpty()) {
                throw ValidationException::withMessages([
                    'items' => 'Minimal satu item kue wajib dipilih.',
                ]);
            }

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
                'total_harga' => Money::fromCents(0),
                'status' => 'Dibuat',
                'batas_pembayaran_pada' => $batasPembayaran->format('Y-m-d H:i:s'),
                'admin_finalisasi_id' => null,
            ]);

            $totalHargaCents = 0;
            $processedCartItemIds = [];
            $customDataValue = $validated['custom_karakter'] ?? [];
            $customData = is_array($customDataValue) ? $customDataValue : [];

            foreach ($keranjangItems as $keranjangItem) {
                $menu = $keranjangItem->menu;

                if (! $menu instanceof Menu) {
                    throw ValidationException::withMessages([
                        'items' => 'Menu keranjang tidak ditemukan.',
                    ]);
                }

                if (! $menu->tersedia) {
                    throw ValidationException::withMessages([
                        'items' => 'Menu sedang tidak tersedia: '.$menu->nama_menu,
                    ]);
                }

                $jumlah = (int) $keranjangItem->jumlah;

                if ($jumlah < 1) {
                    throw ValidationException::withMessages([
                        'items' => 'Jumlah keranjang tidak valid.',
                    ]);
                }

                $keranjangItemId = (int) $keranjangItem->keranjang_item_id;
                $processedCartItemIds[] = $keranjangItemId;

                $additionalIds = [];
                foreach ($keranjangItem->additionalItems as $additionalItem) {
                    $additionalIds[] = (int) $additionalItem->additional_id;
                }

                $this->validateCheckoutAdditional($menu, $additionalIds);

                $hargaSatuan = (string) $menu->harga_dasar;
                $hargaSatuanCents = Money::toCents($hargaSatuan);

                $itemPesanan = ItemPesanan::create([
                    'pesanan_id' => $pesanan->pesanan_id,
                    'menu_id' => $menu->menu_id,
                    'jumlah' => $jumlah,
                    'catatan_item' => $keranjangItem->catatan_item,
                    'harga_satuan' => $hargaSatuan,
                    'nama_menu_snapshot' => $menu->nama_menu,
                ]);

                $totalHargaCents += $hargaSatuanCents * $jumlah;

                // Additional item per baris item (cake line); harga dibaca current DB.
                foreach ($additionalIds as $additionalId) {
                    $additional = AdditionalItem::where('additional_id', $additionalId)
                        ->where('aktif', true)
                        ->firstOrFail();

                    $hargaAddOn = (string) $additional->harga_default;
                    $hargaAddOnCents = Money::toCents($hargaAddOn);

                    ItemPesananAdditionalItem::create([
                        'item_id' => $itemPesanan->item_id,
                        'additional_id' => $additional->additional_id,
                        'nama_item_snapshot' => $additional->nama_item,
                        'jumlah' => $jumlah,
                        'harga_satuan_snapshot' => $hargaAddOn,
                        'diedit_oleh_admin' => false,
                    ]);

                    $totalHargaCents += $hargaAddOnCents * $jumlah;
                }

                // Custom karakter per baris item (maksimal 1).
                $customForItem = null;

                foreach ($customData as $customKarakter) {
                    if (! is_array($customKarakter)) {
                        continue;
                    }

                    $customItemId = filter_var(
                        $customKarakter['item_id'] ?? null,
                        FILTER_VALIDATE_INT
                    );

                    if ($customItemId === false || $customItemId !== $keranjangItemId) {
                        continue;
                    }

                    $customForItem = $customKarakter;
                    break;
                }

                $keranjangReferencePath = $keranjangItem->foto_referensi_path;
                $fotoReferensiPath = null;

                if (is_string($keranjangReferencePath) && trim($keranjangReferencePath) !== '') {
                    $fotoReferensiPath = $keranjangReferencePath;

                    if (! $this->isSafeCustomReferencePath($fotoReferensiPath)) {
                        throw ValidationException::withMessages([
                            'items' => 'Path referensi custom karakter tidak valid.',
                        ]);
                    }

                    if (! Storage::disk('local')->fileExists($fotoReferensiPath)) {
                        throw ValidationException::withMessages([
                            'items' => 'Foto referensi custom karakter tidak ditemukan.',
                        ]);
                    }
                }

                if ($customForItem !== null && $fotoReferensiPath === null) {
                    throw ValidationException::withMessages([
                        'items' => 'Foto referensi custom karakter wajib diunggah.',
                    ]);
                }

                // Custom hanya dibuat jika checkbox aktif + foto referensi valid.
                if ($fotoReferensiPath !== null) {
                    $catatanCustom = $customForItem['catatan'] ?? null;

                    CustomKarakter::create([
                        'item_id' => $itemPesanan->item_id,
                        'foto_referensi_path' => $fotoReferensiPath,
                        'catatan' => is_string($catatanCustom) ? $catatanCustom : null,
                        'harga_final' => null, // Belum ditetapkan admin
                        'admin_id' => null,
                        'ditetapkan_pada' => null,
                    ]);
                }
            }

            // Update total_harga setelah semua item dihitung
            $pesanan->update([
                'total_harga' => Money::fromCents($totalHargaCents),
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
                'diubah_pada' => Waktu::sekarang(),
            ]);

            // Hapus hanya item terpilih yang benar-benar masuk pesanan.
            KeranjangItem::query()
                ->where('user_id', $pembeli->id)
                ->whereIn('keranjang_item_id', $processedCartItemIds)
                ->delete();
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
                'pembayaran',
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
            'paymentMethods' => $this->metodePembayaran->daftar(),
        ]);
    }

    private function isSafeCustomReferencePath(string $path): bool
    {
        if (
            $path === ''
            || str_contains($path, "\0")
            || str_contains($path, '\\')
            || str_starts_with($path, '/')
            || preg_match('/^[A-Za-z]:/', $path) === 1
            || ! str_starts_with($path, 'custom-karakter/')
        ) {
            return false;
        }

        $segments = explode('/', $path);

        foreach ($segments as $segment) {
            if ($segment === '' || $segment === '.' || $segment === '..') {
                return false;
            }
        }

        $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));

        return in_array($extension, ['jpg', 'jpeg', 'png', 'pdf'], true);
    }

    /**
     * @param  list<int>  $additionalIds
     */
    private function validateCheckoutAdditional(Menu $menu, array $additionalIds): void
    {
        if ($additionalIds === []) {
            return;
        }

        if (count($additionalIds) !== count(array_unique($additionalIds))) {
            throw ValidationException::withMessages([
                'items' => 'Additional item tidak boleh dipilih dua kali.',
            ]);
        }

        $matchingCount = DB::table('menu_additional_item')
            ->join(
                'additional_item',
                'additional_item.additional_id',
                '=',
                'menu_additional_item.additional_id'
            )
            ->where('menu_additional_item.menu_id', $menu->menu_id)
            ->where('additional_item.aktif', true)
            ->whereIn('menu_additional_item.additional_id', $additionalIds)
            ->count();

        if ($matchingCount !== count($additionalIds)) {
            throw ValidationException::withMessages([
                'items' => 'Additional item tidak valid untuk menu ini.',
            ]);
        }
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
     *     id: string,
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
     *     catatanPenolakan: string|null,
     *     dibatalkanOleh: string|null,
     *     alasanPembatalan: string|null,
     *     paymentAttempts: array<int, array{
     *         pembayaranId: string,
     *         metodeBayar: string,
     *         statusValidasi: string,
     *         diunggahPada: string|null,
     *         divalidasiPada: string|null,
     *         catatanValidasi: string|null
     *     }>,
     *     canCancel: bool,
     *     tautanPengiriman: string|null,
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
     *             fotoReferensiUrl: string|null,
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
                        'fotoReferensiUrl' => is_string($custom->foto_referensi_path) && $custom->foto_referensi_path !== ''
                            ? route('custom-karakter.foto', $custom->custom_id)
                            : null,
                        'hargaFinal' => $custom->harga_final !== null
                            ? (float) $custom->harga_final
                            : null,
                    ],
                ];
            })
            ->values()
            ->all();

        $paymentAttempts = $pesanan->pembayaran
            ->sortByDesc('pembayaran_id')
            ->map(fn (Pembayaran $bayar): array => [
                'pembayaranId' => (string) $bayar->pembayaran_id,
                'metodeBayar' => $bayar->metode_bayar,
                'statusValidasi' => $bayar->status_validasi,
                'diunggahPada' => Waktu::keIso($bayar->diunggah_pada),
                'divalidasiPada' => Waktu::keIso($bayar->divalidasi_pada),
                'catatanValidasi' => $bayar->catatan_validasi,
            ])
            ->values()
            ->all();

        $kedaluwarsa = BatasPembayaran::sudahLewat($pesanan);

        return [
            'id' => (string) $pesanan->pesanan_id,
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
            'biayaTambahan' => (float) $pesanan->biaya_tambahan,
            'catatanPenolakan' => $pesanan->catatan_penolakan,
            'dibatalkanOleh' => $pesanan->dibatalkan_oleh,
            'alasanPembatalan' => $pesanan->alasan_pembatalan,
            'paymentAttempts' => $paymentAttempts,
            'canCancel' => in_array($pesanan->status, ['Dibuat', 'Diterima'], true)
                && $pesanan->pembayaran->isEmpty()
                && ! $kedaluwarsa,
            'tautanPengiriman' => $pesanan->tautan_pengiriman,
            'items' => $items,
        ];
    }

    private function subtotalItem(ItemPesanan $item): float
    {
        $subtotalCents = Money::toCents($item->harga_satuan) * (int) $item->jumlah;

        foreach ($item->itemPesananAdditionalItem as $add) {
            $subtotalCents += Money::toCents($add->harga_satuan_snapshot) * (int) $add->jumlah;
        }

        return (float) Money::fromCents($subtotalCents);
    }

    private function orderImageUrl(ItemPesanan $item): string
    {
        return MenuSerializer::imageUrl($item->menu?->gambar_menu);
    }
}
