<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\KirimPesananRequest;
use App\Models\Pembayaran;
use App\Models\Pesanan;
use App\Models\User;
use App\Services\PengirimanPesananService;
use App\Support\BerkasPrivat;
use App\Support\Kontak;
use App\Support\Waktu;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DaftarPesananController extends Controller
{
    /**
     * Tampilkan daftar pesanan yang sudah disetujui (status bukan Dibuat).
     * Order dengan status Dibuat tetap di halaman Kelola Toko.
     */
    public function index(Request $request): Response
    {
        $completedStatuses = ['Selesai', 'Dibatalkan', 'Ditolak'];

        $relations = [
            'pembeli',
            'itemPesanan.menu',
            'itemPesanan.itemPesananAdditionalItem.additionalItem',
            'itemPesanan.customKarakter',
            'pembayaran',
            'adminFinalisasi',
        ];

        $query = Pesanan::with($relations)
            ->whereNotIn('status', ['Dibuat', ...$completedStatuses])
            ->orderByDesc('difinalisasi_pada')
            ->orderByDesc('created_at');

        $completedQuery = Pesanan::with($relations)
            ->whereIn('status', $completedStatuses)
            ->orderByDesc('difinalisasi_pada')
            ->orderByDesc('created_at');

        $this->applyOrderFilters($query, $request);
        $this->applyOrderFilters($completedQuery, $request);

        $pesanan = $query->paginate(15)->withQueryString();
        $pesanan->setCollection(
            $pesanan->getCollection()->map(
                fn (Pesanan $p): array => $this->mapPesananToArray($p),
            ),
        );

        $completedOrders = $completedQuery
            ->paginate(15, ['*'], 'selesai_page')
            ->withQueryString();
        $completedOrders->setCollection(
            $completedOrders->getCollection()->map(
                fn (Pesanan $p): array => $this->mapPesananToArray($p),
            ),
        );

        // Pemantauan hari ini dihitung terpisah agar tidak terpengaruh
        // pagination + filter daftar + halaman aktif. Tanggal bisnis WIB.
        $hariIni = CarbonImmutable::now(Waktu::ZONA_WAKTU)->toDateString();

        $harusSegeraDikirim = Pesanan::with([
            'pembeli',
            'itemPesanan.menu',
            'itemPesanan.itemPesananAdditionalItem.additionalItem',
            'itemPesanan.customKarakter',
            'pembayaran',
            'adminFinalisasi',
        ])
            ->where('status', 'Diproses')
            ->whereDate('tanggal_pelaksanaan', $hariIni)
            ->orderBy('created_at')
            ->orderByDesc('pesanan_id')
            ->get()
            ->map(fn (Pesanan $p): array => $this->mapPesananToArray($p))
            ->values()
            ->all();

        $statusCounts = Pesanan::query()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status')
            ->map(fn ($total): int => (int) $total)
            ->all();

        $statuses = [
            'Semua status' => null,
            'Diterima' => 'Diterima',
            'Diproses' => 'Diproses',
            'Dikirim' => 'Dikirim',
            'Diambil' => 'Diambil',
            'Selesai' => 'Selesai',
            'Ditolak' => 'Ditolak',
            'Dibatalkan' => 'Dibatalkan',
        ];

        return Inertia::render('admin/daftar-pesanan', [
            'orders' => $pesanan,
            'completedOrders' => $completedOrders,
            'statusCounts' => $statusCounts,
            'harusSegeraDikirim' => $harusSegeraDikirim,
            'statuses' => $statuses,
            'filters' => $request->only(['search', 'status']),
        ]);
    }

    /**
     * @param  Builder<Pesanan>  $query
     */
    private function applyOrderFilters(Builder $query, Request $request): void
    {
        if ($request->filled('search')) {
            $search = trim((string) $request->search);
            $phoneSearch = Kontak::untukPencarian($search);

            $query->where(function ($q) use ($search, $phoneSearch) {
                $q->where('nomor_pesanan', 'like', '%'.$search.'%')
                    ->orWhere('nama_pembeli', 'like', '%'.$search.'%');

                if ($phoneSearch !== null) {
                    $q->orWhere('kontak_pembeli', 'like', '%'.$phoneSearch.'%');
                }
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
    }

    public function kirim(
        KirimPesananRequest $request,
        Pesanan $pesanan,
        PengirimanPesananService $pengiriman,
    ): RedirectResponse {
        $admin = $request->user();

        if (! $admin instanceof User || ! $admin->is_admin) {
            abort(403);
        }

        $tautanPengiriman = $request->validated('tautan_pengiriman');

        $hasil = $pengiriman->kirim(
            $pesanan,
            $admin,
            is_string($tautanPengiriman) ? $tautanPengiriman : null,
        );

        return back()->with(
            'success',
            'Pesanan '.$hasil->nomor_pesanan.' statusnya menjadi '.$hasil->status.'.',
        );
    }

    public function selesai(
        Request $request,
        Pesanan $pesanan,
        PengirimanPesananService $pengiriman,
    ): RedirectResponse {
        $admin = $request->user();

        if (! $admin instanceof User || ! $admin->is_admin) {
            abort(403);
        }

        $hasil = $pengiriman->selesai($pesanan, $admin);

        return back()->with(
            'success',
            'Pesanan '.$hasil->nomor_pesanan.' berhasil ditandai Selesai.',
        );
    }

    /**
     * Tampilkan detail satu pesanan untuk admin.
     */
    public function show(Pesanan $pesanan): Response
    {
        $pesanan->load([
            'pembeli',
            'itemPesanan.menu',
            'itemPesanan.itemPesananAdditionalItem.additionalItem',
            'itemPesanan.customKarakter.admin',
            'pembayaran',
            'adminFinalisasi',
            'riwayatStatusPesanan.pembeli',
            'riwayatStatusPesanan.admin',
        ]);

        $order = $this->mapPesananToArray($pesanan);
        $order['difinalisasi_pada'] = $pesanan->difinalisasi_pada;
        $order['admin_finalisasi_id'] = $pesanan->admin_finalisasi_id;

        $order['items'] = $pesanan->itemPesanan->map(function ($item) {
            $additional = $item->itemPesananAdditionalItem->map(function ($add) {
                return [
                    'additional_id' => (string) $add->additional_id,
                    'nama_item' => $add->nama_item_snapshot,
                    'jumlah' => (int) $add->jumlah,
                    'harga_satuan' => (float) $add->harga_satuan_snapshot,
                    'diedit_oleh_admin' => (bool) $add->diedit_oleh_admin,
                    'diedit_pada' => $add->diedit_pada,
                ];
            });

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
                    'admin_name' => $custom->admin?->name,
                ] : null,
            ];
        });

        $order['pembayaran'] = $pesanan->pembayaran
            ->sortByDesc('pembayaran_id')
            ->map(fn (Pembayaran $bayar): array => $this->mapPembayaran($bayar))
            ->values()
            ->all();

        $order['riwayat_status'] = $pesanan->riwayatStatusPesanan->map(function ($r) {
            return [
                'riwayat_id' => (string) $r->riwayat_id,
                'status_lama' => $r->status_lama,
                'status_baru' => $r->status_baru,
                'diubah_oleh' => $r->diubah_oleh,
                'pembeli_name' => $r->pembeli?->name,
                'admin_name' => $r->admin?->name,
                'keterangan' => $r->keterangan,
                'diubah_pada' => $r->diubah_pada,
            ];
        });

        return Inertia::render('admin/daftar-pesanan', [
            'order' => $order,
            'statuses' => [
                'Diterima' => 'Diterima',
                'Diproses' => 'Diproses',
                'Dikirim' => 'Dikirim',
                'Diambil' => 'Diambil',
                'Selesai' => 'Selesai',
                'Ditolak' => 'Ditolak',
                'Dibatalkan' => 'Dibatalkan',
            ],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function mapPembayaran(Pembayaran $bayar): array
    {
        $mimeType = BerkasPrivat::mimeType(
            (string) $bayar->file_bukti,
            'bukti-pembayaran/',
        );

        return [
            'pembayaran_id' => (string) $bayar->pembayaran_id,
            'metode_bayar' => $bayar->metode_bayar,
            'status_validasi' => $bayar->status_validasi,
            'diunggah_pada' => $bayar->diunggah_pada,
            'divalidasi_pada' => $bayar->divalidasi_pada,
            'catatan_validasi' => $bayar->catatan_validasi,
            'admin_id' => $bayar->admin_id,
            'bukti_url' => route('admin.pembayaran.bukti', $bayar->pembayaran_id),
            'bukti_tersedia' => $mimeType !== null,
            'bukti_is_pdf' => $mimeType === 'application/pdf'
                || (
                    $mimeType === null
                    && str_ends_with(strtolower((string) $bayar->file_bukti), '.pdf')
                ),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function mapPesananToArray(Pesanan $pesanan): array
    {
        return [
            'id' => (string) $pesanan->pesanan_id,
            'order_number' => $pesanan->nomor_pesanan,
            'status' => $pesanan->status,
            'customer_name' => $pesanan->nama_pembeli,
            'customer_phone' => $pesanan->kontak_pembeli,
            'customer_email' => $pesanan->pembeli?->email,
            'delivery_type' => $pesanan->metode_pengambilan,
            'delivery_address' => $pesanan->alamat_pengiriman,
            'tanggal_pelaksanaan' => $pesanan->tanggal_pelaksanaan->format('Y-m-d'),
            'batas_pembayaran_pada' => $pesanan->batas_pembayaran_pada,
            'total_harga' => (float) $pesanan->total_harga,
            'biaya_pengiriman' => (float) $pesanan->biaya_pengiriman,
            'biaya_tambahan' => (float) $pesanan->biaya_tambahan,
            'catatan_penolakan' => $pesanan->catatan_penolakan,
            'created_at' => $pesanan->created_at,
            'dibayar_pada' => $pesanan->dibayar_pada,
            'dibatalkan_pada' => $pesanan->dibatalkan_pada,
            'dibatalkan_oleh' => $pesanan->dibatalkan_oleh,
            'alasan_pembatalan' => $pesanan->alasan_pembatalan,
            'admin_finalisasi_id' => $pesanan->admin_finalisasi_id,
            'tautan_pengiriman' => $pesanan->tautan_pengiriman,
            'pembayaran' => $pesanan->pembayaran
                ->sortByDesc('pembayaran_id')
                ->map(fn (Pembayaran $bayar): array => $this->mapPembayaran($bayar))
                ->values()
                ->all(),
            'items' => $pesanan->itemPesanan->map(function ($item) {
                $additional = $item->itemPesananAdditionalItem->map(function ($add) {
                    return [
                        'additional_id' => (string) $add->additional_id,
                        'nama_item' => $add->nama_item_snapshot,
                        'jumlah' => (int) $add->jumlah,
                        'harga_satuan' => (float) $add->harga_satuan_snapshot,
                    ];
                });

                $custom = $item->customKarakter;
                $customReferenceMime = $custom !== null
                    ? BerkasPrivat::mimeType(
                        (string) $custom->foto_referensi_path,
                        'custom-karakter/',
                    )
                    : null;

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
                        'foto_referensi_tersedia' => $customReferenceMime !== null,
                        'catatan' => $custom->catatan,
                        'harga_final' => $custom->harga_final !== null
                            ? (float) $custom->harga_final
                            : null,
                        'ditetapkan_pada' => $custom->ditetapkan_pada,
                        'admin_id' => $custom->admin_id,
                    ] : null,
                ];
            }),
        ];
    }
}
