## Pemahaman

Saya memahami permintaan ini sebagai penyempurnaan lifecycle pesanan yang sudah ada, bukan pembuatan controller/route tracking baru. Flow yang direncanakan:

```text
Dibuat
→ Diterima
→ Diproses
→ Dikirim → Selesai     [delivery]
→ Diambil → Selesai     [pick_up; pembeli melihat “Siap Diambil”]

Dibuat → Ditolak
Dibuat / Diterima → Dibatalkan
```

Status pembayaran terpisah pada `pembayaran.status_validasi`:

```text
[belum ada attempt]
→ Menunggu
→ Tidak Valid → Menunggu [attempt baru] → Valid
→ Valid                  [satu transaksi: order Diterima → Diproses]
```

Status `Menunggu Validasi`, `Bukti Tidak Valid`, `Dibayar`, dan `Kedaluwarsa` tidak boleh dipakai pada flow baru.

### Kondisi yang sudah saya pastikan melalui clarification

1. **Harga custom**
    - Hanya untuk baris kue yang memiliki Custom Character/Design.
    - Harga admin adalah **per kue/unit**.
    - `custom_karakter.harga_final = NULL` memblokir approval.
    - `harga_final = 0` berarti custom gratis.
    - Catatan custom opsional; foto referensi wajib jika checkbox custom aktif.
    - Ongkir `delivery` ditentukan admin; `pick_up` wajib `0`.
    - Total `Dibuat` adalah **provisional menu + additional**.
    - Total `Diterima` adalah **menu + additional + custom×jumlah + ongkir**.
    - Total `Dibuat` tidak boleh ditampilkan seolah-olah sudah tagihan final.
    - Satu checkbox additional berarti satu unit untuk setiap kue; backend memaksa pivot `jumlah = item_pesanan.jumlah`.

2. **Harus segera dikirim**
    - Nama section `Perlu review admin` diganti menjadi **“Harus segera dikirim”**.
    - Filter yang dipilih: **order `Diproses` dengan `tanggal_pelaksanaan` hari ini**, dihitung `Asia/Jakarta`.
    - Schema tidak perlu kolom `deadline_pengiriman`; gunakan `tanggal_pelaksanaan`.
    - `batas_pembayaran_pada` adalah H-1 pukul 19:00 WIB untuk pembayaran, **bukan** shipping deadline.
    - Section dihitung dari seluruh database, bukan hanya halaman pagination aktif.

3. **Kirim pesanan**
    - Order `Diproses`, aksi admin hanya **“Kirim pesanan”**.
    - `ShipOrderModal` sudah ada, tetapi harus di-wire, bukan dibuat baru.
    - **Delivery:** admin memasukkan Shopee Instant link; order → `Dikirim`; `tautan_pengiriman` disimpan.
    - **Pick-up:** order → `Diambil`; label pembeli **Siap Diambil**; tidak meminta Shopee Instant link.
    - Konfirmasi user mengatakan Shopee Instant hanya untuk `delivery`; skenario Dikirim pada permintaan awal tidak menghapus cabang `Diambil` pada guide.
    - Order `Dikirim` / `Diambil`: aksi admin berubah menjadi **“Pesanan selesai”**.
    - `Selesai` hanya ditandai setelah serah terima aktual.

4. **Bukti pembayaran**
    - QRIS + BCA transfer manual.
    - Pembeli hanya memilih metode dan upload proof; tidak mengisi nominal atau referensi transaksi.
    - Admin mencocokkan total final dan memastikan dana benar-benar masuk secara independen.
    - Admin dapat membuka proof melalui **“Lihat Bukti Bayar”**.
    - Admin accept/reject hanya berlaku untuk **attempt terbaru** yang masih `Menunggu`, order `Diterima`.
    - Tombol accept/reject tampil ketika attempt terbaru `Menunggu`.
    - Tombol **Lihat Bukti Bayar** ditampilkan di sebelah kiri accept/reject; proof lama tetap tersimpan.
    - Reject proof memerlukan alasan; order tetap `Diterima`; attempt menjadi `Tidak Valid`.
    - Buyer harus upload attempt baru; attempt `Tidak Valid` lama tidak ditimpa.
    - Admin accept atomically: payment `Valid`, `divalidasi_pada`, `admin_id`, `pesanan.dibayar_pada`, order `Diproses`, history; tidak ada aksi “Mulai Produksi”.
    - Sampai tidak ada proof sama sekali, pembeli boleh membatalkan hanya order `Dibuat` / `Diterima`, sebelum `batas_pembayaran_pada`, dan sebelum deadline. Setelah pernah upload proof—termasuk `Tidak Valid`—pembeli tidak bisa cancel sendiri.
    - Jika payment `Tidak Valid`, pembeli melihat:

        ```text
        Pembayaran Anda tidak valid
        Alasan: [catatan_validasi admin]
        Silahkan unggah ulang bukti bayar yang valid!
        ```

        Teks `Pesananmu sudah diterima` diganti menjadi `Pembayaran Anda tidak valid`.  
        Teks `Diskusi selesai, rincian biaya sudah disepakati.` diganti menjadi `Alasan: [alasan]`.  
        Baris merah `Silahkan unggah ulang bukti bayar yang valid!` berada di bawahnya dengan ukuran font sama besar seperti `Pembayaran Anda tidak valid`.  
        Saat `Menunggu`, proof tidak boleh di-upload ulang sampai admin memutuskan; order tidak diubah menjadi status payment palsu.

    - Reupload setelah `Tidak Valid` hanya jika belum melewati `batas_pembayaran_pada`.
    - Payment `Tidak Valid` setelah deadline tidak dapat retry; order mengikuti expiry → `Dibatalkan`.

5. **Penolakan order**
    - Admin reject pada `Dibuat` memerlukan `alasan_penolakan`.
    - Order → **`Ditolak`**, bukan `Dibatalkan`.
    - `dibatalkan_oleh` hanya `Pembeli` / `Sistem`; tidak ditambahkan `Admin`.
    - Penolakan proof **tidak** mengubah order menjadi `Ditolak`.
    - History order `Ditolak` mencatat `diubah_oleh=Admin`.
    - Penolakan proof hanya mencatat perubahan attempt; tidak membuat fake order history karena status order tidak berubah.

### Pending confirmation pada guide

**`PENDING CONFIRMATION` untuk `pesanan.total_harga` saat `Dibuat` sudah dijawab dalam percakapan ini.** Pilihan Anda menyetujui rekomendasi: provisional menu + additional, custom + shipping hanya ditambahkan saat order `Diterima`; final total dihitung ulang server-side secara atomik.

Formula yang harus dipakai:

```text
subtotal_menu
  = Σ(item.harga_satuan × item.jumlah)

subtotal_additional
  = Σ(additional.harga_satuan_snapshot × additional.jumlah)

subtotal_custom
  = Σ(custom.harga_final × item.jumlah)   [hanya baris custom]

biaya_pengiriman
  = ongkir admin untuk delivery
  = 0 untuk pick_up

total_final
  = subtotal_menu
  + subtotal_additional
  + subtotal_custom
  + biaya_pengiriman
```

Tidak boleh menggunakan floating-point untuk perhitungan final. Pertahankan `DECIMAL(14,2)` di database; hitungan server sebaiknya memakai integer minor unit / integer rupiah bila konsisten dengan data, atau BCMath. Tidak membuat migration pembulatan data histori.

---

## Baseline repository

### Branch, working tree, remote

- Branch aktif: **`bima/feature/lacak-pesanan`**
- Tracking: `origin/bima/feature/lacak-pesanan`
- Remote repository: `https://github.com/pacotta-roti/pacotta.git`
- Branch `main` **tidak disentuh**.
- Commit lokal terakhir: `d32ee22 Gambar e keri`.
- Tidak ada perubahan tracked pada working tree.
- File untracked yang sudah ada dan **tidak boleh ditimpa**:
    - `docs/LACAK_PESANAN_PLAN.md` — kosong;
    - `docs/PACOTTA_ORDER_LIFECYCLE_GUIDE.md`;
    - `docs/Pacotta project_Notion.html`.
- Saya tidak membuat commit, push, merge, PR, atau file plan.
- Karena conversation ini adalah fork dan repo dapat sedang digunakan conversation lain, implementasi sebaiknya dilakukan di **branch/worktree baru**, bukan langsung mengubah working tree shared `bima/feature/lacak-pesanan`. Kirim konfirmasi bila ingin rencana ini dijalankan.

### Stack aktual

- Laravel 13, PHP 8.3+, React 19, Inertia.js 3, TypeScript strict.
- Tailwind CSS 4, Vite Plus.
- Database production MySQL; test SQLite in-memory.
- `routes/web.php`; bukan scaffolding dummy lagi untuk seluruh order, tetapi **Kelola Toko frontend masih dummy**.
- Frontend `resources/js/pages/lacak-pesanan.tsx`.
- Frontend `resources/js/pages/admin/kelola-toko.tsx`.
- Frontend `resources/js/pages/admin/daftar-pesanan.tsx`.
- Order tracking existing **`PesananController@lacak`**, route `GET /lacak-pesanan`; jangan membuat `OrderTrackingController` baru. `OrderTrackingController` kosong tidak dipakai.
- `OrderConfirmationModal`, `OrderDetailModal`, `ConfirmFinalBillModal`, `RejectOrderModal`, `ShipOrderModal`, `OrderTimeline`.

### Verification baseline

- `php artisan test`: **162 tests passed, 831 assertions**.  
  Catatan: test lama berulang mengunci status yang bertentangan dengan guide baru (`Menunggu Validasi`, `Bukti Tidak Valid`, `Dibayar`, `Kedaluwarsa`, `Dibayar`, dll.). Passing baseline **bukan** bukti lifecycle baru benar.
- `npm run types:check`: **gagal baseline** dengan empat error:
    1. `TrackedOrder.dibatalkanOleh` tidak ada;
    2. `TrackedOrder.catatanPenolakan` tidak ada;
    3. `TrackedOrder.alasanPembatalan` tidak ada;
    4. `OrderTimeline.cancellationLabel` tidak ada.
- Tidak mengubah file untuk memperbaiki baseline karena Plan mode.
- Screenshot Figma lokal tersedia di `ui-design/`, termasuk screenshot `Dibuat`, `Diterima`, `Diproses`, `Dikirim`, `Diambil`, `Selesai`, admin Kelola Toko, Daftar Pesanan, popup konfirmasi, dan `ShipOrderModal`. Namun **model ini tidak dapat membaca input gambar/PNG**. Tidak ditemukan project Pacotta di Stitch. Analisis tampilan ini berdasarkan source, guide, nama artifact, komponen, dan props; verifikasi Figma pixel/label perlu dilakukan saat implementasi atau dengan Figma link/export teks.
- Source docs lain yang diperiksa: `PACOTTA_ORDER_LIFECYCLE_GUIDE.md`, `Pacotta project_Notion.html`, `PACOTTA_AGENT_CONTEXT.md`, `SKPL_Pacotta_v1.6.md`, `FRONTEND.md`. Keputusan eksplisit terbaru pada guide + Notion + percakapan ini menang atas baseline lama.

---

## Peta halaman, route, controller, model, migration, scheduler, test

### Halaman pembeli

| Halaman / komponen                                       | Data saat ini                                                                                                              | Keterbatasan lifecycle                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `resources/js/pages/lacak-pesanan.tsx`                   | Order milik auth user, item, additional, custom; timeline `Dibuat → Diterima → Diproses → Dikirim/Siap Diambil → Selesai`. | Upload URL + payload salah; hanya `Diterima` panel, tetapi tidak memeriksa attempt; QRIS + BCA hardcoded; cancel URL salah; cancel tidak mengecek proof/deadline; payment invalid belum ada; `Dikirim` link `#`; tracking text belum tepat; `Diambil` label perlu `Siap Diambil`; `tautan_pengiriman` belum dikirim; payment/cancellation/rejection fields belum dikirim; `id` belum dikirim; `OrderTimeline` type error. |
| `resources/js/components/ecommerce/OrderTimeline.tsx`    | Lima milestone.                                                                                                            | `cancellationLabel` dipakai pemanggil tetapi tidak ada prop; `Diambil` belum `Siap Diambil`; penolakan `Ditolak` perlu terpisah dari `Dibatalkan`.                                                                                                                                                                                                                                                                        |
| `resources/js/pages/pemesanan.tsx`, `CustomizationPanel` | Order creation + per-line customization.                                                                                   | Custom `custom_karakter` payload hanya notes; backend perlu memastikan custom hanya dibuat jika checkbox + foto.                                                                                                                                                                                                                                                                                                          |
| `PesananController@lacak`                                | Membatasi `pembeli_id = auth()->id()`, order terbaru, `nomor_pesanan`, item, snapshot.                                     | `with('pembayaran')`, fields payment/tracking/cancellation/rejection belum diserialisasi; per-line `subtotal` excludes custom; `buildPaymentBreakdown` di frontend rusak.                                                                                                                                                                                                                                                 |
| `PesananController@store`                                | Order `Dibuat`, initial history, item snapshot, custom `harga_final=NULL`, private custom reference path.                  | Initial `total_harga` belum sinkron guide karena pivot additional belum per-cake; `jumlah=1`; total additional belum `item.jumlah`; custom creation condition perlu diharden; custom `harga_final=NULL` sengaja sampai admin pricing; timestamp convention perlu dikoreksi.                                                                                                                                               |
| `PembayaranController`, `PembayaranService`              | Upload first/retry, cancel, proof, private streaming, QRIS/BCA config; order/auth checks.                                  | Order status `Menunggu Validasi`, bukan tetap `Diterima`; retry status salah; `konfirmasi_bayar_pada` tidak di-set pada upload; separate confirmation saat ini diperlukan padahal guide mengaturnya pada upload; cancel mengecek `konfirmasi_bayar_pada`, bukan `Pembayaran::exists`; upload rules `bisa_*` perlu diselaraskan; summary `metode`, instruksi, reason perlu tersedia ke page.                               |
| `BuktiPembayaranController`                              | Pembeli pemilik + admin streaming; private storage.                                                                        | Jangan mengekspos `file_bukti`. Admin mapping currently memperlihatkan raw `file_bukti` pada `show`; ganti `bukti_url`.                                                                                                                                                                                                                                                                                                   |
| `MetodePembayaranService`, `config/pacotta.php`          | QRIS + BCA_TRANSFER; QRIS path, BCA name/number/instructions dari config.                                                  | Frontend hardcoded QRIS `/images/qris.png`, BCA `1234567890`, a.n. Pacotta; harus gunakan instruksi server. Jangan mengubah table `payment_method_settings`.                                                                                                                                                                                                                                                              |

### Admin Kelola Toko

| Existing                            | Keterbatasan                                                                                                                                |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `KelolaTokoController@index`        | Hanya `Dibuat`; item, additional, custom, shipping, total, contact, schedule; server `subtotal`. **Frontend tidak membaca props `orders`.** |
| `KelolaTokoController@konfirmasi`   | Route `POST /admin/kelola-toko/{pesanan}/konfirmasi`; custom `custom_harga`, shipping; status `Diterima`; history.                          | `Pesanan` query tidak `lockForUpdate`; shipping/custom update terjadi sebelum full validation/transaction; order expiry check salah timezone/source; order `pesanan_id` hanya body; custom `harga_final` `float`; custom record bisa dibuat pada item tanpa custom; custom cost `harga_final` bukan `harga_final × jumlah`; custom check `harga_final===null`; `Carbon::now(Asia/Jakarta)`; `batas_pembayaran_pada`; `admin_finalisasi_id`; `difinalisasi_pada`. |
| `KelolaTokoController@tolak`        | Route `POST /admin/kelola-toko/{pesanan}/tolak`; reason; `Ditolak`; history.                                                                | `AdminOrderReviewRequest::withValidator` menambahkan error `alasan_penolakan` secara kondisional yang salah; pada kode aktual error ditambahkan tanpa memeriksa nilai reason. `Ditolak` query akan menghilang dari Kelola karena hanya `Dibuat`, tetapi bukan karena frontend server success.                                                                                                                                                                    |
| `AdminOrderReviewRequest`           | `action`, `pesanan_id`, `biaya_pengiriman`, `custom_harga`, reason; numeric min 0.                                                          | Shared `action` perlu selaras route; hanya custom item `item_id` + `harga_final`; custom eligibility + ownership diperiksa service; `pesanan_id` canonical dari route, match jika dikirim; no trusted total/status/admin.                                                                                                                                                                                                                                        |
| `ConfirmFinalBillModal`             | Popup shipping + custom + confirm; `ShipOrderModal` name style.                                                                             | `AdminOrder`, satu `customCost` order-level; shipping + custom required untuk semua; default hardcoded Rp20k; `order.subtotal`; pickup belum; custom per kue belum; per-line NULL vs 0 belum; final preview rumus salah; handler dummy hanya menghapus local order.                                                                                                                                                                                              |
| `RejectOrderModal`                  | Popup reason required; cancel/confirm.                                                                                                      | Reusable untuk order reject; payment reject perlu `mode="payment"` atau component payment reject terpisah dengan label/payload `alasan`; handler Kelola belum call backend.                                                                                                                                                                                                                                                                                      |
| `OrderDetailModal`, `OrderDetail`   | Detail admin.                                                                                                                               | Type `AdminOrder`, sekarang sering `as any`; backend BackendOrder tidak matching; custom/additional/pricing rendering perlu adapter; proof `paymentProofUrl` perlu `bukti_url`.                                                                                                                                                                                                                                                                                  |
| `CustomKarakterReferenceController` | Admin + safe private custom photo access.                                                                                                   | Reuse; tidak perlu route baru.                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `CustomKarakter`                    | `harga_final`, `admin_id`, `ditetapkan_pada`, private `foto_referensi_path`.                                                                | Hanya admin authorized backend boleh set `harga_final`, `admin_id`, `ditetapkan_pada`; jangan menerima dari browser. `foto_referensi_path` nullable di schema existing, tetapi creation baru harus mewajibkan foto. No schema migration diperlukan.                                                                                                                                                                                                              |

### Admin Daftar Pesanan

| Existing                                                    | Keterbatasan                                                                                    |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DaftarPesananController@index`                             | Non-`Dibuat`, search/status, pagination, item/custom/additional/pembayaran eager load.          | `pembayaran` belum di-map; invalid statuses `Menunggu Validasi`, `Bukti Tidak Valid`, `Dibayar`; `orders` local state tidak sync; query/filter di client hanya halaman aktif.                                                                                                                                                                                                                                                                                                                                                                     |
| `DaftarPesananController@show`                              | Admin detail, full payment attempts + status history.                                           | Invalid status list; raw `file_bukti`; `nominal_pembayaran` + `referensi_transaksi` existing tidak dipakai baseline; payment `bukti_url`; custom `foto_referensi_path` raw internal path perlu replaced dengan `foto_referensi_url`.                                                                                                                                                                                                                                                                                                              |
| `ValidasiPembayaranController`, `ValidasiPembayaranService` | Admin accept/reject route, payment lock + order lock, transaction, `Menunggu`, history/attempt. | Order source `Menunggu Validasi`, bukan `Diterima`; accept → `Dibayar`, bukan `Diproses`; reject order → `Bukti Tidak Valid`, harus tetap `Diterima`; payment rejected history fake order transition harus dihapus; `nominal_pembayaran`, `referensi_transaksi`, `nominalSesuai` harus dihapus dari required flow; `ValidasiPembayaranRequest` mewajibkan field yang tidak digunakan; `TolakPembayaranRequest` reason `alasan`; `kunci` tidak memastikan attempt terbaru + route id; expiry check perlu selaras guide; success message `Dibayar`. |
| `renderDesktopAction`, `renderMobileAction`                 | `Dibuat` check/x; `ShipOrderModal` placeholder.                                                 | `Dibuat` sudah tidak ada di Daftar; implement `Diterima` proof check/x + Lihat Bukti Bayar; `Diproses` Kirim; `Dikirim/Diambil` Selesai; `Selesai` no action; `Ditolak/Dibatalkan` no fulfillment. Remove dummy handlers `handleSetujui`, `handleTolak`, `handleSetOngkir`, `handleSetCustomHarga`, `ongkirModal`, `customHargaModal`, nonexistent URLs.                                                                                                                                                                                          |
| `ShipOrderModal`                                            | Form Shopee Instant URL + cancel/confirm; `onShip(orderId, trackingLink)`.                      | Wire `onShip`; `tautan_pengiriman`; required + valid `http/https` for delivery; pickup no link; target `Dikirim/Diambil`. No new shipping modal.                                                                                                                                                                                                                                                                                                                                                                                                  |
| `RejectOrderModal` in Daftar                                | Reason modal.                                                                                   | Route currently `handleTolak` nonexistent `/tolak` order reject. Replace dengan payment reject `POST /admin/pembayaran/{id}/tolak`, payload `alasan`, tidak menolak order `Ditolak`.                                                                                                                                                                                                                                                                                                                                                              |
| `Section Perlu Review Admin`                                | `urgentOrders`, title + empty copy.                                                             | Hitung `orders` excludes `Dibuat`; source filter `Dibuat`; `batas_pembayaran_pada < now+24h`. Replace title **Harus segera dikirim**; query `Diproses` + `tanggal_pelaksanaan == today WIB`; add `urgentOrders`. Confirmed no `deadline_pengiriman` column.                                                                                                                                                                                                                                                                                       |
| `kpiCards`, `statuses`                                      | Dummy/invalid status KPI + filter.                                                              | KPI/filter bersihkan invalid; jangan menganggap `Ditolak` KPI saat value `Dibatalkan`; section KPI `Dibuat Perlu review admin` hanya jika masih diperlukan di luar Kelola; no status baru.                                                                                                                                                                                                                                                                                                                                                        |

### Expiry / cancellation

| Existing                                                                             | Gap                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BatalkanPesananKedaluwarsa`, command `pembayaran:batalkan-kedaluwarsa`.             | Reuse. No duplicate scheduler.                                                                                                                                                                                                                                                                 |
| `routes/console.php`: `Schedule::command(...)->everyMinute()->withoutOverlapping()`. | Scheduler in-app siap; operator deployment harus menjalankan `php artisan schedule:run` setiap menit. Tidak ada cron di repo `.github`. No scheduler change perlu untuk core lifecycle.                                                                                                        |
| `PeriksaBatasPembayaran` middleware.                                                 | Hanya dipasang `/pembayaran/{pesanan}` show. `/lacak-pesanan` tetap tercakup scheduler; no need route baru.                                                                                                                                                                                    |
| `BatasPembayaran`.                                                                   | H-1 19:00 Asia/Jakarta; `19:00:00` allowed; only strictly after `19:00`. `sudahLewat` recomputes from `tanggal_pelaksanaan`, not reading stored `batas_pembayaran_pada`.                                                                                                                       |
| `PembatalanOtomatisService`.                                                         | `STATUS_DAPAT_DIBATALKAN` mengandung invalid statuses; no payment check; `Menunggu` diubah `Kedaluwarsa`; `Dibayar` check invalid. Replace dengan `Dibuat/Diterima`, conditional proof check, no `Kedaluwarsa`, lock + recheck + idempotent history.                                           |
| `PesananController::store`, `Waktu`, order migration.                                | `batas_pembayaran_pada` persisted at creation. Guide says UTC storage; app `Waktu` comments say WIB wall-clock; controller `store` writes WIB `batas_pembayaran_pada`; other timestamps use Jakarta. Conflict with guide. Audit actual DB values before forward migration; no mass conversion. |
| `Pesanan::status`, payment enum.                                                     | Order status string, no new `Siap Diambil`, no `shipping_deadline`. Payment enum has legacy `Kedaluwarsa`, `nominal_pembayaran`, `referensi_transaksi`, `payment_method_settings`. Do not remove without separate audit; do not use `Kedaluwarsa`.                                             |

---

## Gap vs aturan yang harus diterapkan

| Aturan / permintaan               | Implementasi saat ini                                                                                                                | Gap                                                                                                                                                                         | Perubahan diperlukan                                                                                                                                                                                                                                               |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Order `Dibuat` masuk Kelola Toko. | Backend query `Dibuat`; Kelola page dummy `initialIncomingOrders`.                                                                   | Data belum mengalir ke UI.                                                                                                                                                  | Render Inertia `orders`; remove `initialIncomingOrders` dari flow; map backend fields; status filter `Dibuat`.                                                                                                                                                     |
| Admin setujui / tolak.            | Route + controller konfirmasi/tolak; reusable modals.                                                                                | Frontend tidak call backend; confirm payload berbeda; reject request bug; order disappears lokal di dummy.                                                                  | Wire server `router.post`; send correct payload; close modal + toast only on success; rely server re-render; no local removal.                                                                                                                                     |
| Approve shipping + custom.        | `biaya_pengiriman`, `custom_harga`, `CustomKarakter.harga_final`, shipping reset pickup.                                             | Satu `customCost`, bukan per line; `custom_harga` controller cast `float`; custom `harga_final` cost +1; shipping/custom update non-atomic.                                 | Per-custom-line input `{item_id,harga_final}`; shipping input delivery only; `pick_up=0`; validate `item_id` belongs + custom exists; `NULL` blocked; `0` valid; total formula; atomic transaction + lock.                                                         |
| Reject reason.                    | `catatan_penolakan`; `RejectOrderModal`.                                                                                             | Request `withValidator` bug; no frontend; payment rejection berbeda.                                                                                                        | `alasan_penolakan` required/max; separate payment reject `alasan`.                                                                                                                                                                                                 |
| `Dibuat` initial total.           | `total_harga=subtotal_menu + additional`; custom + shipping excluded.                                                                | Additional per-line bugs mean currently not accurate; UI final/provisional harus jelas.                                                                                     | Confirm + implement formula; correct `ItemPesananAdditionalItem.jumlah`; `total_harga` provisional; final at approval.                                                                                                                                             |
| Snapshot menu/additional.         | `harga_satuan`, `nama_menu_snapshot`, additional snapshots.                                                                          | No schema change.                                                                                                                                                           | Recalculate final from DB snapshots, not current menu prices; not accept client prices.                                                                                                                                                                            |
| `Diterima` payment page.          | Order `Diterima`, total; QRIS + BCA components.                                                                                      | Panel always menampilkan upload; no attempt state; hardcoded account; wrong methods; proof routes.                                                                          | Branch payment panel `none / Menunggu / Tidak Valid`; total final; QRIS + BCA instructions from `MetodePembayaranService`; payment upload first/retry; payment invalid copy.                                                                                       |
| Cancel sampai proof.              | Backend checks `konfirmasi_bayar_pada`; order `Dibuat/Diterima`; deadline; `PembayaranService::batalkan`.                            | Not checking `Pembayaran::exists`; `konfirmasi_bayar_pada` irrelevant jika di-set; UI canCancel incomplete; wrong URL.                                                      | Server require no payment attempt ever; `konfirmasi_bayar_pada` null; no `Menunggu/Tidak Valid/Valid`; status; deadline; ownership; history. No cancel after proof.                                                                                                |
| Upload proof.                     | `POST /pembayaran/{id}/bukti`, `/bukti-ulang`; private storage; validation `jpg/jpeg/png/pdf`, max 5 MB; QRIS/BCA.                   | Frontend wrong URL/field/method; `pastikanBisaUnggah`; order status wrongly changed.                                                                                        | Keep order `Diterima`; create new attempt `Menunggu`; `diunggah_pada`; `konfirmasi_bayar_pada` first only; no overwriting old; no upload if `Menunggu/Valid`; no `Kedaluwarsa`.                                                                                    |
| Upload retry.                     | `unggahUlangBukti`, `/bukti-ulang`; old attempt retained.                                                                            | Requires `Bukti Tidak Valid` order; status must remain `Diterima`; must require latest attempt `Tidak Valid`; `konfirmasi_bayar_pada` unchanged.                            | Correct conditions; new attempt; `Tidak Valid` old preserved; expired retry rejected + expiry.                                                                                                                                                                     |
| Admin view proof.                 | `GET /admin/pembayaran/{id}/bukti`; authorized stream.                                                                               | Button not rendered; proof not serialized; `Lihat Bukti Bayar` absent.                                                                                                      | Add view button before accept/reject; `bukti_url`; content type handling; no raw path.                                                                                                                                                                             |
| Admin accept proof.               | `POST /admin/pembayaran/{id}/validasi`.                                                                                              | Nominal + referensi currently required; order → `Dibayar`; attempt not proven latest; `nominal_pembayaran` + `referensi_transaksi` written; response wrong.                 | Correct payload `{catatan_validasi?}`; check order + latest + `Menunggu`; payment `Valid`; `divalidasi_pada`; `admin_id`; order `Diproses`; `dibayar_pada`; history; atomic. Keep independent admin verification of total + actual funds; no automated bank check. |
| Admin reject proof.               | `POST /admin/pembayaran/{id}/tolak`; reason.                                                                                         | Order → `Bukti Tidak Valid`; fake history; wrong copy.                                                                                                                      | Payment `Tidak Valid`; `divalidasi_pada`; `admin_id`; `catatan_validasi`; order remains `Diterima`; no order history. Buyer reupload copy.                                                                                                                         |
| `Diterima → Diproses`.            | `ValidasiPembayaranService`; `RiwayatStatusPesanan`.                                                                                 | Source checks `Menunggu Validasi`; target `Dibayar`.                                                                                                                        | `status_lama=Diterima`, `status_baru=Diproses`, `diubah_oleh=Admin`; no separate production action.                                                                                                                                                                |
| Payment attempts.                 | `Pembayaran`, `diunggah_pada`, `divalidasi_pada`, `catatan_validasi`, `admin_id`, snapshot; `konfirmasi_bayar_pada`; `dibayar_pada`. | Serialization incomplete; invalid `Kedaluwarsa`.                                                                                                                            | Serialize all attempts for admin; expose only safe buyer fields; no `Kedaluwarsa`; legacy `nominal_pembayaran` + `referensi_transaksi` left unused.                                                                                                                |
| `Diproses` admin action.          | No controller/route; `ShipOrderModal`; `tautan_pengiriman`.                                                                          | Placeholder only.                                                                                                                                                           | `POST /admin/daftar-pesanan/{id}/kirim`; `KirimPesananRequest`; validate order + payment `Valid`; delivery `tautan_pengiriman` Shopee Instant `url`; target `Dikirim`; pickup `Diambil`; history.                                                                  |
| Buyer tracking `Dikirim`.         | Conditional `Dikirim`, placeholder.                                                                                                  | `href="#lacak-pengiriman"`; wrong copy.                                                                                                                                     | `tautanPengiriman`; external `http/https`; `target=_blank rel=noopener noreferrer`; label exactly **“Lacak Pengiriman Kue mu di sini!”**; tracking link shown when valid.                                                                                          |
| `Diambil`.                        | Order state + separate page.                                                                                                         | Label `Dikirim / diambil`, not `Siap Diambil`.                                                                                                                              | UI label `Siap Diambil`; no DB `Siap Diambil`.                                                                                                                                                                                                                     |
| Admin complete.                   | No `Selesai` transition.                                                                                                             | Only KPI `Pesanan selesai`, not action.                                                                                                                                     | `POST /admin/daftar-pesanan/{id}/selesai`; require `Dikirim` / `Diambil`; → `Selesai`; history; actual handover; no auto `Diambil→Selesai`.                                                                                                                        |
| `Diproses → Dikirim` delivery.    | No route.                                                                                                                            | No Shopee link backend.                                                                                                                                                     | Save validated `tautan_pengiriman`.                                                                                                                                                                                                                                |
| `Diproses → Diambil` pickup.      | No route.                                                                                                                            | Guide + clarification confirmed.                                                                                                                                            | `pick_up`; no Shopee link; `Diambil`.                                                                                                                                                                                                                              |
| Append-only history.              | `RiwayatStatusPesanan`, `catat`.                                                                                                     | Kelola manual inserts; some controllers insert invalid transitions; payment flow writes fake order transitions.                                                             | Route all transitions through `OrderTransitionService`; one history per actual status change; initial `Dibuat`; no order history on proof `Menunggu/Tidak Valid`; correct actor + timestamps.                                                                      |
| Concurrency.                      | `PembayaranService`, `ValidasiPembayaranService`, `PembatalanOtomatisService` lock. Kelola konfirmasi no lock.                       | Kelola + fulfillment; `ValidasiPembayaranService::kunci` doesn't pick latest; duplicate submissions.                                                                        | `DB::transaction`; `lockForUpdate` order + latest payment; recheck status/route/ownership inside; unique constraints consideration; prevent two admins; no optimistic UI.                                                                                          |
| Atomicity.                        | Kelola shipping/custom update before transaction; payment order + attempt transaction.                                               | Kelola approval can partial mutate.                                                                                                                                         | Validation + custom + shipping + total + status + history + `admin_finalisasi_id` + `difinalisasi_pada` + custom admin timestamps in one transaction; rollback.                                                                                                    |
| Security.                         | Auth + active + admin; buyer `pembeli_id`; private proof + custom; server totals; `nomor_pesanan`.                                   | Kelola `pesanan_id` source; raw `file_bukti`; some `as any`; order cancellation `nomor_pesanan` in frontend; tracking uses buyer phone; payment hardcoded; `OrderTimeline`. | Validate route + ownership + status + payment inside transaction; no trusted `status`, `total`, timestamps, admin, path; no public proof; safe render; external `rel`; tracking route id; official admin WhatsApp.                                                 |
| `Ditolak` / `Dibatalkan`.         | Types + order status + history.                                                                                                      | Buyer `Ditolak` rendering uses wrong fields + copy; cancellation `DibatalkanOleh`, `catatanPenolakan`, `alasanPembatalan` mismatches.                                       | Serialize fields; correct `Ditolak`, `Dibatalkan`, `Sistem/Pembeli`, reason; no admin `Dibatalkan`.                                                                                                                                                                |
| Scheduler expiry.                 | Scheduler + command + `BatasPembayaran`.                                                                                             | Wrong statuses + marks `Kedaluwarsa`; doesn't protect timely pending proof; timestamp conflict.                                                                             | `Dibuat`, `Diterima`; H-1 19; no proof / no timely pending proof / `Tidak Valid` expiry; timely `Menunggu` protection; `DibatalkanSistem`; no `Kedaluwarsa`; history once; recheck after lock.                                                                     |
| UTC.                              | App `config timezone=UTC`; `BatasPembayaran` converts; `Waktu` comments WIB.                                                         | Order creation + Kelola write Jakarta timestamps; actual DB convention uncertain.                                                                                           | Use `Asia/Jakarta` only for display/business cutoff; store new timestamps UTC; use `BatasPembayaran`; don't blanket migrate.                                                                                                                                       |

---

## Aturan expiry secara presisi

Semua perhitungan memakai `Asia/Jakarta`.

- `batas_pembayaran_pada = tanggal_pelaksanaan - 1 hari pukul 19:00:00 WIB`, disimpan saat order dibuat, dihitung sebagai UTC untuk disimpan.
- `18:59:59` WIB masih dalam deadline.
- `19:00:00` WIB masih dalam deadline.
- `19:00:01` WIB sudah terlewati.
- `tanggal_pelaksanaan` date-only; minimal H+1; pembeli memilih besok hanya sebelum 19:00 WIB; setelah 19:00 earliest lusa.
- Order `Dibuat` past deadline dengan tidak ada admin action → `Dibatalkan`.
- Order `Diterima` tanpa proof on time → `Dibatalkan`.
- Order `Diterima`, attempt terbaru `Tidak Valid`, deadline lewat → `Dibatalkan`; retry ditolak.
- Order `Diterima`, attempt `Menunggu`, proof diunggah `diunggah_pada <= batas_pembayaran_pada`, admin belum memutuskan → **tidak** auto-cancel.
- Proof `Tidak Valid`, attempt sebelumnya yang timely `Menunggu` tidak ada, attempt terakhir `Tidak Valid`, deadline lewat → cancel.
- Jika admin menolak proof timely setelah deadline, jangan izinkan retry; jalankan expiry.
- Jika scheduler terlambat, `BatasPembayaran::sudahLewat` + recheck dalam lock mencegah transisi setelah cutoff.
- `DibatalkanOleh=Sistem`, `alasan_pembatalan`, `dibatalkan_pada`; history `Sistem`.
- `Kedaluwarsa` tidak digunakan. Data legacy `Kedaluwarsa` perlu audit, tidak dihapus otomatis.

**Konflik sumber perlu dicatat:** guide scheduler melindungi proof `Menunggu` tepat waktu dari auto-cancel, tetapi implementasi `ValidasiPembayaranService::pastikanBisaDiputuskan` saat ini juga memeriksa `BatasPembayaran::sudahLewat` dan menolak admin setelah cutoff. Guide memerlukan jangan auto-cancel karena admin terlambat, tetapi tidak secara terpisah melepaskan syarat server cutoff untuk aksi admin. Sebelum implementasi, pertahankan syarat admin cutoff existing atau minta ruling eksplisit; jangan diam-diam menghapusnya.

---

## Rencana file-by-file

### Backend route dan transition

1. **`routes/web.php`**
    - Pertahankan route `PesananController@lacak`.
    - Pertahankan `KelolaTokoController@konfirmasi`, `@tolak`.
    - Pertahankan `ValidasiPembayaranController@validasi`, `@tolak`.
    - Pertahankan `BuktiPembayaranController@showAdmin`.
    - Tambah di `admin.daftar-pesanan`:
        - `POST /admin/daftar-pesanan/{pesanan}/kirim` → `kirim`, name `admin.daftar-pesanan.kirim`;
        - `POST /admin/daftar-pesanan/{pesanan}/selesai` → `selesai`, name `admin.daftar-pesanan.selesai`.
    - Tidak menambah route tracking duplikat atau dummy `/setujui`, `/ongkir`, `/custom-harga`, `/tolak` order di Daftar.
    - Route order reject tetap di Kelola `/tolak`, bukan Daftar.
    - Semua route admin di bawah `auth`, `active`, `admin`; buyer di bawah `auth`, `active`; order query ownership server-side.

2. **`app/Services/OrderTransitionService.php`** _(baru, shared; tidak mengganti controller existing)_
    - `transition(Pesanan $pesanan, ?string $statusLama, string $statusBaru, string $aktor, ?User $pembeli=null, ?User $admin=null, ?string $keterangan=null)`.
    - `lockForUpdate`.
    - Verifikasi status asal + target + ownership + conditions per action di action-specific service.
    - Update order + insert `RiwayatStatusPesanan` dalam caller `DB::transaction`.
    - Cegah duplicate + double submission.
    - Jangan menerima `status`, `total`, `dibayar_pada`, `admin_id`, `pembeli_id`, deadline, `dibatalkan_oleh`, tracking path dari browser.
    - Reuse `RiwayatStatusPesanan::catat` jika semanticnya cukup; jangan membuat audit parallel.

3. **`app/Http/Controllers/Admin/KelolaTokoController.php`**
    - `index`: kirim shape complete order per item; custom `foto_referensi_url`, `catatan`, `harga_final`; additional snapshot; `subtotal`; provisional/final clarity; `id`; `nomor_pesanan`; contact; schedule; `tanggal_pelaksanaan`; `batas_pembayaran_pada`; `metode_pengambilan`; `delivery_address`; `total_harga`; `biaya_pengiriman`. Jangan mengekspos `foto_referensi_path` raw jika tidak perlu.
    - `konfirmasi`: rewrite `Dibuat → Diterima`.
        1. Validate request.
        2. `DB::transaction`.
        3. Lock `Pesanan`.
        4. Reload relations.
        5. Verify still `Dibuat`; no expired; admin authorized.
        6. Determine `metode_pengambilan`.
        7. `biaya_pengiriman` delivery ≥ 0 server numeric; `0` pickup.
        8. Match `custom_harga` entries by `item_id`; only update `CustomKarakter` where `item_id` belongs + custom record exists; no `CustomKarakter::create`.
        9. Require every `CustomKarakter.harga_final !== null`, including `0`; reject unknown/duplicate `item_id`; reject extra custom entries; `harga_final` numeric ≥ 0.
        10. Snapshot checks; `menu`, additional eligibility already valid at creation; recheck current order data not client.
        11. Calculate `subtotal_menu + subtotal_additional + subtotal_custom + shipping`.
        12. Set `biaya_pengiriman`, `total_harga`, `status=Diterima`, `admin_finalisasi_id`, `difinalisasi_pada`.
        13. Set custom `harga_final`, `admin_id`, `ditetapkan_pada`.
        14. Insert `Dibuat→Diterima` Admin history.
        15. Redirect `admin.daftar-pesanan`, success only after commit.
    - `tolak`: lock + recheck `Dibuat` + status + deadline? Admin reject `Dibuat` at past deadline would first trigger expiry; reject no longer possible. `catatan_penolakan` required; `Ditolak`; history; no `dibatalkan_oleh`.
    - No partial `update` before full validation.

4. **`app/Http/Requests/Auth/AdminOrderReviewRequest.php`**
    - Keep `action`, `konfirmasi`, `tolak`.
    - `konfirmasi`: `biaya_pengiriman required numeric min:0`; `custom_harga nullable array`; `custom_harga.*.item_id required integer distinct`; `custom_harga.*.harga_final required numeric min:0`; `0` valid. Conditional shipping `0` pickup check in service.
    - `tolak`: `alasan_penolakan required string max:255`; remove broken `withValidator` duplicate; require `alasan_penolakan.trim() !== ''`.
    - `pesanan_id`: canonical route `{pesanan}`; if body `pesanan_id` accepted for backwards compatibility, match route id; never choose a different order from body.
    - No `harga_final=null`, no client `harga_custom`, `total`, `status`, `admin`, `ditetapkan_pada`.

### Payment backend

5. **`app/Services/PembayaranService.php`**
    - Correct `pastikanBisaUnggah`.
    - `simpanBukti`:
        - order `Diterima`;
        - order not expired;
        - `metode_bayar QRIS|BCA_TRANSFER`;
        - no `Menunggu` + no `Valid` attempt;
        - first upload vs retry correctly determined;
        - `file->store(..., 'local')`, server path; no arbitrary path;
        - create `Pembayaran` `Menunggu`; `diunggah_pada`; snapshot;
        - **order `status` tidak diubah**;
        - `konfirmasi_bayar_pada ??= now`, only first proof;
        - no order history because order status unchanged;
        - file store transaction consideration; remove stored file if DB transaction fails to avoid orphan.
    - `unggahBukti`, `unggahUlangBukti` both create new attempt; retry requires latest attempt `Tidak Valid`.
    - Retry `unggahUlangBukti`: order `Diterima`, not `Bukti Tidak Valid`; no `Menunggu`; latest `Tidak Valid`; not expired; create new, preserve old.
    - `konfirmasi`: keep backwards-compatible optional `konfirmasi_bayar_pada` setter, no longer required before upload; no order status change.
    - `batalkan`: check `Pembayaran::where(...)->exists()` rather than only `konfirmasi_bayar_pada`; order `Dibuat/Diterima`; no proof; not expired; call `PembatalanOtomatisService`; ownership in controller; history `Pembeli`.
    - `ringkasan`: `bisa_unggah`, `bisa_unggah_ulang`, `bisa_batal`, `bisa_konfirmasi`; latest payment status `Menunggu`, `Tidak Valid`, `Valid`, or null; `catatan_validasi`; safe payment instructions; payment attempts history.
    - `kedaluwarsa`, `adaBuktiMenunggu`, `adaBuktiDiajukan`, `sudahKonfirmasi`.
    - No `Kedaluwarsa`.

6. **`app/Services/ValidasiPembayaranService.php`**
    - `validasi(Pembayaran $pembayaran, User $admin, ?string $catatan=null)`.
    - **Remove** `$nominal`, `$referensi`, `nominalSesuai`; don't write `nominal_pembayaran`, `referensi_transaksi`.
    - Transaction + lock order first + latest payment second.
    - Verify `$pembayaran->pembayaran_id` == latest id; route id; order id.
    - Verify order `Diterima`; payment `Menunggu`; no `Valid`; no newer `Tidak Valid`; no `Menunggu` other than selected; admin `is_admin` (middleware + service if appropriate).
    - Conditions `BatasPembayaran` per conflict section; don't weaken scheduler protection accidentally.
    - Payment `Valid`, `divalidasi_pada`, `admin_id`, optional `catatan_validasi`.
    - Order `Diproses`, `dibayar_pada`.
    - History `Diterima→Diproses`, Admin, admin id, message.
    - Reject proof `tolak`: lock + latest + order `Diterima` + `Menunggu`; `Tidak Valid`, `divalidasi_pada`, `admin_id`, `catatan_validasi=alasan`; reason required; order unchanged; **no order history**.
    - Rejected after expired → run expiry; no retry.
    - `status_lama` correctly `Diterima`; no `Dibayar`.

7. **`app/Http/Controllers/Admin/ValidasiPembayaranController.php`**
    - `validasi` only passes `catatan_validasi` optional; no nominal/referensi cast.
    - `tolak` passes `alasan`.
    - Success flash `Diproses`, not `Dibayar`; order not automatically shipped.
    - `nomorPesanan` safe.
    - Authorization in FormRequest + middleware + server.

8. **`app/Http/Requests/Admin/ValidasiPembayaranRequest.php`**
    - Remove `nominal_pembayaran`; remove `referensi_transaksi`.
    - Only `catatan_validasi nullable string max:1000`.
    - Message cleanup; no buyer/admin nominal input.
    - `referensi_transaksi` schema left unused.

9. **`app/Services/PembatalanOtomatisService.php`**
    - `STATUS_DAPAT_DIBATALKAN = ['Dibuat','Diterima']`.
    - Remove invalid order statuses + `Dibayar`.
    - `Dibuat` cancel at expiry.
    - `Diterima`, proof query ordered `pembayaran_id`:
        - `$timelyMenunggu = Pembayaran::where(pesanan_id, ...)->where(status,'Menunggu')->where(diunggah_pada,'<=',$deadline)->exists()` → return false;
        - no cancellation if `Valid`; order shouldn't be `Diterima`, still safe return false;
        - otherwise cancel if `BatasPembayaran::sudahLewat`.
    - Do not mutate `Pembayaran`; no `Kedaluwarsa`, no `divalidasi_pada`, no fake payment rejection.
    - `Dibatalkan`, `Sistem`, `alasan_pembatalan`, `dibatalkan_pada`; history `Sistem`.
    - Recheck status + conditions + lock after acquiring.
    - `tanggal_pelaksanaan` prefilter optional; correctness remains `BatasPembayaran::sudahLewat`.
    - Scheduler idempotent; no duplicate history.

### Fulfillment backend

10. **`app/Http/Controllers/Admin/DaftarPesananController.php`**

- `kirim(Pesanan $pesanan, KirimPesananRequest $request)`.
- `selesai(Pesanan $pesanan)`.
- `kirim`, atomic + lock + recheck `Diproses`, payment `Valid`, order metode:
    - `delivery`: `tautan_pengiriman` validated; `Dikirim`;
    - `pick_up`: `Diambil`, no tracking required; `tautan_pengiriman` left null.
- `tautan_pengiriman` tanpa batas panjang aplikasi (kolom `TEXT`); `url`; optional only if delivery not possible; no Shopee API integration; no trusting `metode` / `status` from client.
- `selesai`, atomic + lock + recheck `Dikirim` / `Diambil` based actual order; `Selesai`.
- Correct `$statuses`.
- `mapPesananToArray`, `show`: add `tautan_pengiriman`, payment attempts sorted newest; `bukti_url`, `divalidasi_pada`, `catatan_validasi`, `admin_id`, `diunggah_pada`, `metode_bayar`, `status_validasi`; don't return raw `file_bukti`; don't treat `nominal_pembayaran` / `referensi_transaksi`; custom `foto_referensi_url`; total + provisional/final fields if needed.
- `urgentOrders`, independent query:
    ```php
    where('status','Diproses')
      ->whereDate('tanggal_pelaksanaan', CarbonImmutable::now('Asia/Jakarta')->toDateString())
      ->orderBy('tanggal_pelaksanaan')
      ->...
    ```
- Name output `urgentOrders` atau `harusSegeraDikirim`; pick one; title `Harus segera dikirim`.
- Order list query correct + no invalid filter.
- No order `Dibuat` review in Daftar; Kelola owns it.

11. **`app/Http/Requests/Admin/KirimPesananRequest.php`** _(baru)_

- Validate `tautan_pengiriman`.
- `required_if:metode...` cannot read order metode directly; service checks order type. Simpler accept `tautan_pengiriman nullable url max:255`; require in `kirim` when order `delivery`.
- No `status`, `metode`, `pembeli`, `admin`, `dibayar`, timestamps.
- `pick_up` rejects/prohibits tracking input or ignores only if no need; safer `prohibited` if order pickup in service.

12. **`app/Models/Pesanan`, `Pembayaran`, `RiwayatStatusPesanan`, `CustomKarakter`, `ItemPesanan`, `ItemPesananAdditionalItem`**

- No schema change.
- `Pesanan::$fillable` already includes `tautan_pengiriman`, payment timestamps, admin fields; `Pesanan::$casts`; order `Diambil` etc no enum.
- `Pembayaran::$fillable` has `nominal_pembayaran`, `referensi_transaksi`, leave; `Kedaluwarsa` leave legacy enum; no new fillable trusted field.
- Custom pricing only via controller + `update`, not mass-assigned request; `CustomKarakter.harga_final`.
- Additional `jumlah`.

### Buyer frontend

13. **`resources/js/types/order.ts`**

- `TrackedOrder.id`, `orderNumber`/`nomorPesanan`, `tautanPengiriman`, `canCancel`, payment attempts.
- `PaymentAttempt` `{pembayaranId,metodeBayar,statusValidasi,diunggahPada,divalidasiPada,catatanValidasi}`; no raw path.
- `catatanPenolakan`, `dibatalkanOleh`, `alasanPembatalan`, perhaps `dibatalkanPada`.
- `OrderStatus` sudah benar; `Diambil` label UI `Siap Diambil`; no DB status baru.
- `PaymentMethodInstruction`, `paymentMethods` prop.

14. **`resources/js/pages/lacak-pesanan.tsx`**

- Payment method tabs `bca|qris`, upload file; `paymentMethod` map `bca→BCA_TRANSFER`, `qris→QRIS`.
- `latestPayment`.
- `paymentRejected = latestPayment?.statusValidasi==='Tidak Valid'`.
- `paymentPending`, `paymentValid`.
- `Diterima` branch:
    - `paymentRejected` title `Pembayaran Anda tidak valid`, subtitle `Alasan: {latestPayment.catatanValidasi}`, red notice `Silahkan unggah ulang bukti bayar yang valid!`; no other disagreement text.
    - `paymentPending` title `Pesananmu sudah diterima`, `Bukti pembayaran sedang diperiksa admin`; no re-upload.
    - no payment attempt title `Pesananmu sudah diterima`, agreed final cost + payment instruction.
    - `paymentValid` order would normally `Diproses`.
- Payment instructions `QRIS` static image `/images/qris.png` + config `qris_image_path`; `BCA_TRANSFER` `nama_bank`, `nomor_rekening`, `nama_pemilik_rekening`, `instruksi`. No hardcoded `1234567890` / `Pacotta`; don't expose full env.
- Upload:
    - `POST /pembayaran/{id}/bukti`, or `/pembayaran/{id}/bukti-ulang` when `paymentRejected`.
    - `forceFormData`.
    - `metode_bayar`, `bukti`.
    - `onSuccess` clear file; `onError` show validation reason; no optimistic status.
- Upload shown only no attempt or `Tidak Valid`, `canUpload` + not expired; upload button `Kirim Bukti Pembayaran`.
- Cancel shown `canCancel` + server status; `POST /pembayaran/{id}/batal`; optional reason not required; no wrong `/pesanan/.../batalkan`.
- `Dikirim`: `tautanPengiriman`; `href`, `target`, `rel`; label `Lacak Pengiriman Kue mu di sini!`.
- `Diambil`: `Siap Diambil`, no shipping tracking.
- `Diproses`, `Selesai`, `Ditolak`, `Dibatalkan`; cancellation info correct.
- `buildPaymentBreakdown` fix `custom×jumlah`, `additional`, `kue`, `ongkir`; final total `order.total`.
- `order.customerPhone` Diskusi WhatsApp → shared `adminWhatsappNumber`, prefilled `nomor_pesanan`; don't target buyer self; don't show private info.
- `OrderTimeline cancellationLabel`; `Ditolak` / `Dibatalkan`; cancellation fields.
- Fix baseline TS errors.

15. **`resources/js/components/ecommerce/OrderTimeline.tsx`**

- Add `cancellationLabel?: string | null`.
- `Diambil` `Siap Diambil`; correct `Dikirim` / `Siap Diambil`.
- `Dikirim or Diambil`; terminal `Ditolak` + `Dibatalkan` render exception, not normal milestone; don't treat `Ditolak` as `Dibatalkan oleh admin`.
- Label `Dikirim / Siap Diambil` where combined is necessary; `Siap Diambil` when current `Diambil`.

### Admin frontend

16. **`resources/js/pages/admin/kelola-toko.tsx`**

- Replace `incomingOrders` dummy + `setIncomingOrders`.
- `export default function KelolaToko({ orders }: Props)`.
- `KelolaTokoOrder` backend type, not `AdminOrder`.
- Render actual `id`, `order_number`, `customer_name`, `delivery_address`, `tanggal_pelaksanaan`, `total_harga`, `subtotal`, `items`.
- Actual per-line `nama_menu`, `jumlah`, `harga_satuan`, `catatan_item`, `additional_items`, `custom_karakter`.
- `scheduleDateLabel` → format `tanggal_pelaksanaan`; `address` → `delivery_address`; `address` delivery + pickup.
- `statusFilter=Dibuat`; backend `statuses`.
- `handleConfirmBill`: async `router.post(/admin/kelola-toko/{id}/konfirmasi, {action:'konfirmasi',...})`.
- Payload shipping + custom per custom line.
- `handleRejectOrder`: async `router.post(.../tolak,{action:'tolak',alasan_penolakan})`.
- OnSuccess close + toast; onError toast first error; don't local mutate.
- Remove KPI dummy `completedCount`, `initialPaymentProofs`, `PaymentProofReview`, `handleProofDecision`, `mobileTab proof`, `proofs`, `mobile dummy` **only if out-of-scope dummy removal is confirmed**; at minimum don't claim Kelola proof flow. Core lifecycle proof is Daftar Pesanan. We can leave non-lifecycle KPI cleanup out to avoid wide refactor, but not render dummy proofs as real. Plan marks baseline issue.
- `OrderDetailModal` adapter.
- Buyer contact discussion separate.

17. **`resources/js/components/popups/ConfirmFinalBillModal.tsx`**

- Replace `AdminOrder` + `customCost` order-level.
- `order` type `KelolaTokoOrder`.
- `onConfirm(orderId, {biaya_pengiriman,custom_harga})`.
- Shipping input only delivery; shipping `0` pickup; no hardcoded Rp20k; initial shipping `order.biaya_pengiriman ?? 0`, custom `harga_final`, `0` preserved, `NULL` blank.
- `customLines = items.filter(item => item.custom_karakter !== null)`.
- Required per-line custom numeric string, blank invalid, `0` valid, no negative, no `NaN`.
- `custom_harga` output `{item_id:number, harga_final:number}` for all custom lines; don't send custom entries for lines without custom.
- Shipping output `0` pickup; numeric `0` valid.
- Preview `subtotal + shipping + Σ(custom×item.jumlah)`, server remains source of truth; formula menu + additional included in `subtotal`.
- Show per-line custom name + `jumlah`, `harga custom per kue`, reference image + note; `Custom Character/Design`.
- Pickup/delivery method.
- Provisional vs final copy; status after confirm `Diterima`; no `Menunggu pembayaran` order status confusion.
- Keep `PopupDialog`, `formatRpNoSpace`, `React.FormEvent`; confirm + batal.

18. **`resources/js/components/popups/RejectOrderModal.tsx`**

- Reusable `mode="order"|"payment"` default `order`.
- Order mode title `PENOLAKAN PESANAN`, `Tambahkan alasan penolakan`, submit `Tolak pesanan`, payload reason passed to parent.
- Payment mode title `PENOLAKAN BUKTI BAYAR`, `Alasan penolakan bukti pembayaran`, submit `Tolak bukti`, parent maps `alasan`.
- Reason required + trim; `maxLength` matching backend.
- No accidental order `Ditolak` in payment mode copy.
- Backend authoritative reason + status.

19. **`resources/js/components/popups/ShipOrderModal.tsx`**

- Keep `ShipOrderModal`, wire.
- Label `Link Shopee Instant`; placeholder `https://s.shopee.co.id/...`.
- Required only `order.delivery_type==='delivery'`.
- `pick_up`: don't render link; on submit `onShip(order.id, '')`, or separate no-link confirmation.
- Because user confirmed Shopee only delivery + guide pickup `Diambil`, render pickup conditional no link.
- `type=url`, client non-empty + `new URL`, http/https; server validation remains.
- `onShip` output tracking link trim.
- Submit copy `Kirim sekarang`; no Figma conflict claim until image verified.

20. **`resources/js/pages/admin/daftar-pesanan.tsx`**

- `BackendOrder`, `PaymentAttempt`, `tautan_pengiriman`, `id`, `delivery_type`, `payment` `bukti_url`, `catatan_validasi`, `catatan_penolakan`, etc.
- `orders` from `page.props.orders.data`; `setOrders` sync or remove local; server reload. `filteredOrders`, `groupedOrders`, `urgentOrders` replace with server `harusSegeraDikirim`.
- `latestPayment = [...paymentAttempts].sort(pembayaran_id - ...)[0]`.
- `renderDesktopAction`, `renderMobileAction`, shared `renderAction`:
    - `Diterima` + `latestPayment?.status_validasi==='Menunggu'`:
      `<a/class button href={bukti_url}>Lihat Bukti Bayar</a>` first;
      `<button accept>` + `<button reject>`.
      accept `POST /admin/pembayaran/{pembayaran_id}/validasi`, payload `{}` (or optional `catatan_validasi`); no nominal/referensi.
      reject open payment reject `RejectOrderModal mode=payment`; send `{alasan}`.
    - `Diterima` + proof rejected/no proof: view proof if attempt exists; no check/x.
    - `Diproses`: button `Kirim pesanan`; `setShipModalOrder(order)`.
    - `Dikirim` / `Diambil`: button `Pesanan selesai`; `POST .../selesai`, `{}`.
    - `Selesai`: no action; other statuses no fulfillment.
- No optimistic status; onSuccess server re-render + toast; onError show error; no `setOrders` synthetic status.
- `handlePaymentValidasi`, `handlePaymentTolak`, `handleKirim`, `handleSelesai`.
- `handleKirim` `tautan_pengiriman` only for delivery; `pick_up` `{}`; route id.
- `ShipOrderModal` `order` adapt `id`, `order_number`, `customer_name`, `delivery_type`, `trackingLink`.
- `OrderDetailModal` real BackendOrder adapter; `paymentProofUrl` latest `bukti_url`.
- Payment view opens authorized endpoint; PDF proof opens/download rather than `<img>` only.
- `formatRpNoSpace`; no fabricated values; server amounts.

### Existing frontend yang perlu dibersihkan

- `resources/js/data/adminDummy.ts` tidak diubah global; hanya hapus pemakaian lifecycle pada Kelola/Daftar. `AdminOrder`, `initialIncomingOrders`, `initialPaymentProofs`, `initialConfirmedOrders` masih dipakai tempat lain sampai audit; jangan menghapus global tanpa test.
- Wrong `DaftarPesanan` types `SetOngkirProps`, `SetCustomHargaProps`, `OrderActionProps`, `handleSetujui`, `handleTolak`, `ongkir`, `customHarga`, `RejectOrderModal` order reject di Daftar; hapus dari page ini.
- `OrderTrackingController`, `PaymentController` kosong tidak dipakai.
- `docs/LACAK_PESANAN_PLAN.md` kosong + untracked; jangan tulis.

---

## Migration

**No schema migration diperlukan untuk flow yang diminta.**

Reuse:

- `pesanan.status`, `pesanan.total_harga`, `pesanan.biaya_pengiriman`, `pesanan.tautan_pengiriman`, `pesanan.konfirmasi_bayar_pada`, `pesanan.dibayar_pada`, `pesanan.batas_pembayaran_pada`, `pesanan.admin_finalisasi_id`, `pesanan.difinalisasi_pada`, `pesanan.catatan_penolakan`, `pesanan.dibatalkan_*`.
- `pesanan.metode_pengambilan delivery|pick_up`.
- `pembayaran.status_validasi Menunggu|Valid|Tidak Valid|Kedaluwarsa`; use only first three.
- `pembayaran.diunggah_pada`, `divalidasi_pada`, `catatan_validasi`, `admin_id`, `detail_pembayaran_snapshot`, `file_bukti`, `metode_bayar QRIS|BCA_TRANSFER`.
- `custom_karakter.harga_final`, `admin_id`, `ditetapkan_pada`.
- `riwayat_status_pesanan`.

No new `Siap Diambil`, no new `shipping_deadline`, no new `Dikirim` / `Diambil` table, no payment gateway, no `payment_method_settings` model/seeder, no removal `Kedaluwarsa`, no removal `nominal_pembayaran`, no removal `referensi_transaksi`, no deletion `payment_method_settings`.

**Conditional later migration, not part of core lifecycle:** timestamp UTC repair. First audit actual MySQL values to see whether existing `datetime` values are UTC or WIB. Store UTC for new records. Forward migration + rewrite only after confirming every existing value; never mass convert both formats. No migration for converting `tanggal_pelaksanaan`, because it is date-only. No enum cleanup unless separately audited + agreed.

**Existing legacy data audit:** order status invalid `Menunggu Validasi`, `Bukti Tidak Valid`, `Dibayar`; payment `Kedaluwarsa`; hardcoded payment config; custom without photo; pivot `jumlah`; custom `harga_final`; incorrect `total_harga`. No automatic data rewrite in this plan. Legacy statuses need explicit mapping + user confirmation before changing production data.

---

## Endpoint + payload + response

### Pembeli

```http
GET /lacak-pesanan
```

Response per order:

```json
{
    "id": "1",
    "orderNumber": "PCT-XXXXXXXX",
    "nomorPesanan": "PCT-XXXXXXXX",
    "status": "Diterima",
    "total": 150000,
    "tanggalPelaksanaan": "2026-12-10",
    "batasPembayaranPada": "2026-12-09T12:00:00+00:00",
    "metodePengambilan": "delivery",
    "biayaPengiriman": 15000,
    "tautanPengiriman": null,
    "items": [],
    "paymentAttempts": [
        {
            "pembayaranId": "1",
            "metodeBayar": "QRIS",
            "statusValidasi": "Tidak Valid",
            "diunggahPada": "...",
            "divalidasiPada": "...",
            "catatanValidasi": "Bukti tidak terbaca."
        }
    ],
    "canCancel": false,
    "catatanPenolakan": null,
    "dibatalkanOleh": null,
    "alasanPembatalan": null
}
```

```http
POST /pembayaran/{pesanan}/bukti
Content-Type: multipart/form-data
```

```text
metode_bayar = QRIS | BCA_TRANSFER
bukti        = JPG/JPEG/PNG/PDF, maks 5 MB
```

Success attempt `Menunggu`; order remains `Diterima`; `konfirmasi_bayar_pada` set once. Inertia redirect back + success, or JSON `{message, pembayaran_id}` for `expectsJson`.

```http
POST /pembayaran/{pesanan}/bukti-ulang
```

Same payload; requires latest attempt `Tidak Valid`; new attempt `Menunggu`; order `Diterima`; no overwrite; not expired.

```http
POST /pembayaran/{pesanan}/batal
```

Payload `{alasan?: string}`; conditions no proof + `Dibuat/Diterima` + not expired + ownership + still `Dibuat`? no, `Diterima`. `Dibatalkan`, `Pembeli`, `dibatalkan_pada`, `alasan_pembatalan`; history. No proof `konfirmasi` requirement.

```http
POST /pembayaran/{pesanan}/konfirmasi
```

Legacy/backcompat optional `konfirmasi_bayar_pada`; not required before upload. No order status `Menunggu Validasi`.

```http
GET /pembayaran/{pesanan}/bukti/{pembayaran}
```

Owner + order match + private proof streaming.

### Admin Kelola Toko

```http
POST /admin/kelola-toko/{pesanan}/konfirmasi
```

```json
{
    "action": "konfirmasi",
    "biaya_pengiriman": 15000,
    "custom_harga": [
        { "item_id": 1, "harga_final": 25000 },
        { "item_id": 2, "harga_final": 0 }
    ]
}
```

- `custom_harga=[]` jika tidak ada custom.
- `custom_harga` hanya untuk baris custom; `harga_final` per kue; `0` valid; `NULL` tidak boleh untuk approval.
- `biaya_pengiriman=0` pickup; required delivery.
- `pesanan_id` tidak perlu; jika kompatibilitas dipertahankan, harus match route `{pesanan}`.
- No `total`, `subtotal`, `status`, `admin`, `timestamps`.
- Response redirect `admin.daftar-pesanan` + success; validation errors returned per field; no partial changes.

```http
POST /admin/kelola-toko/{pesanan}/tolak
```

```json
{
    "action": "tolak",
    "alasan_penolakan": "Kapasitas dapur tidak tersedia."
}
```

Reason required; order `Ditolak`; no shipping/custom finalization; no `Dibatalkan`.

### Admin payment

```http
POST /admin/pembayaran/{pembayaran}/validasi
```

```json
{ "catatan_validasi": "Dana diterima sesuai total." }
```

`catatan_validasi` optional. **No `nominal_pembayaran`, `referensi_transaksi`.**  
Server checks proof matching total + actual incoming funds are independently confirmed by admin. Success payment `Valid` + order `Diproses`; button next `Kirim pesanan`; no separate production action.

```http
POST /admin/pembayaran/{pembayaran}/tolak
```

```json
{ "alasan": "Bukti tidak terbaca atau nominal tidak sesuai." }
```

Reason required. Payment `Tidak Valid`; order `Diterima`; no order `Ditolak`; buyer retry if time. Buyer invalid copy uses `alasan` content stored `catatan_validasi`.

```http
GET /admin/pembayaran/{pembayaran}/bukti
```

Admin + private proof stream. Payment proof list uses `bukti_url`, not `file_bukti`.

### Admin fulfillment

```http
POST /admin/daftar-pesanan/{pesanan}/kirim
```

Delivery:

```json
{ "tautan_pengiriman": "https://s.shopee.co.id/..." }
```

Requires order `Diproses`, payment `Valid`, `metode_pengambilan=delivery`, valid Shopee Instant / `http(s)` tracking URL. Target `Dikirim`, `tautan_pengiriman` saved. Label `Kirim pesanan` → `Pesanan selesai`. Buyer sees tracking button.

Pickup:

```json
{}
```

Requires `Diproses`, payment `Valid`, `metode_pengambilan=pick_up`. Target `Diambil`; buyer sees `Siap Diambil`. No Shopee link. No automatic `Selesai`.

```http
POST /admin/daftar-pesanan/{pesanan}/selesai
```

No payload. Requires `Dikirim` / `Diambil`; order `Selesai`. No action after `Selesai`. No order `Ditolak` / `Dibatalkan` transition.

### Admin Daftar Pesanan query

```http
GET /admin/daftar-pesanan
```

- `orders` paginator corrected.
- `harusSegeraDikirim` / `urgentOrders`: `Diproses`, `tanggal_pelaksanaan == hari ini WIB`; sorted; independent of pagination/filter.
- Title `Harus segera dikirim`.
- `statuses` only `Diterima`, `Diproses`, `Dikirim`, `Diambil`, `Selesai`, `Ditolak`, `Dibatalkan`, `Semua status`, as appropriate.
- No invalid `Menunggu Validasi`, `Bukti Tidak Valid`, `Dibayar`.

---

## Rencana implementasi bertahap + test

### Phase 0 — audit sebelum edit

1. Buat branch/worktree baru dari current `bima/feature/lacak-pesanan`, jangan `main`.
2. Pastikan working tree user work tidak tertimpa, khususnya untracked docs.
3. Check Figma aktual bila akses disediakan; bandingkan copy/layout, `Dikirim/Diambil`, `ConfirmFinalBillModal`, `RejectOrderModal`, `ShipOrderModal`, `Harus segera dikirim`, `Pembayaran Tidak Valid`. Jangan mengklaim verified dari PNG jika image input tidak tersedia.
4. Audit DB actual + migrations for invalid statuses + `Kedaluwarsa`; audit timestamp storage before UTC change; audit custom photo + pivot totals; no blanket conversion.
5. Run baseline `php artisan test`, `npm run types:check`, `npm run check`, `composer run lint:check`; record existing failures.
6. Fix baseline type errors separately; full baseline test before lifecycle edits.

### Phase 1 — review + final bill + history + concurrency

- Rewrite `KelolaTokoController::konfirmasi` atomic.
- Fix `AdminOrderReviewRequest`, especially order reject.
- Correct `PesananController::store` initial total + additional per-cake + custom creation conditions.
- Server formula + `custom×jumlah` + shipping + pickup.
- Connect Kelola page + Confirm modal + Reject modal.
- Keep snapshot fields + legacy data unchanged.

**Tests `tests/Feature/Admin/KelolaTokoTest.php` + `tests/Feature/OrderPricingTest.php`:**

- order baru `Dibuat` + initial history; only `Dibuat` in Kelola.
- no custom + custom order accepted if eligible.
- `harga_final=NULL` blocked; `0` accepted; `0` not treated as missing.
- `harga_final` per kue × `item.jumlah`.
- multi-line + multi-quantity + additional per line; no double multiply.
- shipping delivery; `pick_up=0`; `0` explicit.
- total formula + snapshot stability after menu/additional price edits.
- custom `harga_final`, `admin_id`, `ditetapkan_pada`, `admin_finalisasi_id`, `difinalisasi_pada`.
- custom only update existing custom; no custom row created; no arbitrary `item_id`, `foto_referensi_path`, total.
- reject reason required; `Ditolak`, not `Dibatalkan`; no `dibatalkan_oleh=Admin`.
- expired + wrong status + duplicate approval; no partial mutation; rollback; two admins concurrently only one transition + one history.
- `Dibuat` provisional total + final `Diterima`; `total_harga` not accidentally custom-included before approval.

### Phase 2 — payment proof rejected + retry + accepted

- Remove order status changes on upload/retry/reject.
- Correct proof + retry + cancel + expiry conditions.
- Connect buyer proof + invalid + cancel + payment instructions.
- Connect admin proof view + reject reason + accept/reject + `Diterima` payment rendering.
- `ValidasiPembayaranService` correct atomic contract.
- Payment instructions `QRIS` + `BCA_TRANSFER`; private proof.
- Fix `OrderTimeline`, `TrackedOrder`, `DaftarPesanan` types.

**Existing test updates**, not just additions:

- `tests/Feature/Pembayaran/PembayaranTestCase.php`
- `UnggahBuktiPembayaranTest.php`
- `UnggahUlangBuktiTest.php`
- `KonfirmasiPembayaranTest.php`
- `PembatalanPembeliTest.php`
- `ValidasiPembayaranTest.php`
- `BuktiPembayaranAccessTest.php`
- `PembatalanOtomatisTest.php`
- `tests/Feature/LacakPesananTest.php`

Replace `Menunggu Validasi`, `Bukti Tidak Valid`, `Dibayar`, `Kedaluwarsa` assertions with guide contract.

**Required acceptance tests:**

- `Dibuat` + admin accepted + total `Diterima`.
- Buyer first proof `Menunggu`, order remains `Diterima`, `konfirmasi_bayar_pada` set first, `diunggah_pada` per attempt, no order history.
- Admin reject `Tidak Valid`, order remains `Diterima`, reason saved, `divalidasi_pada`, `admin_id`; **no order history**.
- Buyer retry new attempt; old `Tidak Valid` remains; no old attempt mutation; `konfirmasi_bayar_pada` unchanged.
- Admin accept latest `Menunggu`; previous attempts remain; `Valid`, `dibayar_pada`, `divalidasi_pada`, `admin_id`, order `Diproses`, history one `Diterima→Diproses`; no `Dibayar`; no `Mulai Produksi`.
- Admin accept/reject `Tidak Valid`, already `Valid`, not latest, wrong order, wrong status; reject after expired.
- No nominal input; no referensi input; no `Kedaluwarsa`.
- Payment instructions snapshot + authorized proof; no raw `file_bukti`.
- Buyer + admin concurrency; upload + validation + retry race; no double attempt transition / history.
- Buyer cancellation no proof + before expired + `Dibuat/Diterima`; reject after any proof (`Menunggu`, `Tidak Valid`, `Valid`); reject after expired; no proof `konfirmasi` only check; no cancel `Diproses`.
- Buyer only own order; admin only; public order id not credential; no cross-user proof.
- Buyer invalid payment title/subtitle/red copy exactly; `Alasan:` from admin safe; reupload while time; no reupload `Menunggu`; no reupload expired; no reupload after `Valid`; reupload `Tidak Valid`.
- QRIS + BCA + static QRIS + env BCA + total final; no hardcoded account; no buyer nominal / reference.
- `metode_bayar` correct `QRIS` / `BCA_TRANSFER`, not `BCA`; field `bukti`, correct `/pembayaran` URL; order `id`, not `nomor_pesanan`.
- Proof formats + real MIME + size + server-generated path + no arbitrary path.
- Cancellation after rejected + upload disabled state.

### Phase 3 — fulfillment `Kirim pesanan` + `Pesanan selesai`

- `KirimPesananRequest`, controller methods, routes, history.
- Conditional `ShipOrderModal`, `Dikirim`, `Diambil`, `tautan_pengiriman`, `Siap Diambil`.
- Admin action replaces payment/production action only after `Diproses`.
- Buyer tracking + shipping link + `Diambil`.
- `Pesanan selesai` actual handover; `Selesai`.

**Tests `tests/Feature/Admin/FulfillmentTest.php` + frontend checks:**

- `Diproses` + payment `Valid` + not expired? expiry cannot cancel after Diproses; no expiry check needed.
- `Kirim pesanan` shown only `Diproses`; no payment accept + shipping same action.
- delivery `Dikirim` + tracking URL saved + buyer external button + `Lacak Pengiriman Kue mu di sini!`.
- pickup `Diambil` + `Siap Diambil`, no Shopee link; not auto `Selesai`.
- `Dikirim` / `Diambil` admin `Pesanan selesai`; target `Selesai`.
- history correct `status_lama`, `status_baru`, `Admin`, `admin_id`, `diubah_pada`.
- invalid URL, missing link delivery, extra pickup link, wrong status, no valid payment, duplicate + concurrent shipment; no partial.
- tracking link validation + no arbitrary JS `javascript:` / private URL injection; `rel=noopener noreferrer`.
- `Diambil` not called `Siap Diambil` in DB; only UI.
- buyer `Dikirim` only clicks link when `tautan_pengiriman`; `Diambil` no tracking; `Selesai` no action.

### Phase 4 — Admin Daftar Pesanan revisions + server-driven page

- Rename `Perlu review admin` → `Harus segera dikirim`.
- Filter `Diproses + tanggal_pelaksanaan == hari ini WIB`.
- Add `urgentOrders` server query; no `Dibuat`; no `batas_pembayaran_pada`; no 24h approximation.
- Correct `orders`, `statuses`, `render...`, `OrderDetailModal`, `RejectOrderModal`, `ShipOrderModal`.
- Remove dead dummy `Dibuat`, order reject, ongkir/custom handlers + invalid filters from Daftar; order review stays Kelola.
- Correct `orders` sync after server success; no optimistic payment status.
- `Diterima` no proof / `Menunggu` / `Tidak Valid` / `Valid` display consistent server.

**Tests:**

- `Harus segera dikirim` includes `Diproses` + `tanggal_pelaksanaan` today WIB.
- excludes `Dibuat`, `Diterima`, `Dikirim`, `Diambil`, `Selesai`, `Ditolak`, `Dibatalkan`, `tanggal_pelaksanaan` tomorrow/yesterday, `batas_pembayaran_pada` today, currently `Menunggu` payment etc.
- Correct Asia/Jakarta boundary + UTC date conversion.
- Independent query across pagination + current filters.
- Admin action rendering for every order status + payment attempt.
- `Lihat Bukti Bayar` immediately before check/x; check `Menunggu`; reject reason; accept no popup; rejected proof no check/x; reupload.
- No fabricated `as any`, no raw `file_bukti`, no public storage.
- Real `OrderDetailModal` + `OrderTimeline` + `KelolaToko` typecheck.

### Phase 5 — scheduler + timestamp + history + regression

- Correct `PembatalanOtomatisService`.
- Add expiry tests for `18:59:59`, `19:00:00`, `19:00:01`, `Dibuat`, `Diterima`, no proof, timely `Menunggu`, `Tidak Valid`, last attempt, reject after expired, admin not checking timely proof, `Diproses` / `Dikirim` / `Diambil` / `Selesai` not cancelled, `Ditolak` / `Dibatalkan` not repeated, `Kedaluwarsa` not used, two scheduler runs + concurrent requests, no duplicate history, no payment mutation.
- `RiwayatStatusPesanan` append-only + exactly one per actual transition + initial `Dibuat`.
- `RiwayatStatusPesanan::catat` + `Waktu`.
- Timestamp UTC for new records + display WIB; correct `PesananController::store`, `KelolaToko`, `Pembayaran`, expiry; no old data conversion.
- Verify `pembayaran:batalkan-kedaluwarsa` + scheduler `schedule:run`; no duplicate command.
- Fix scheduler command description `Kedaluwarsa` wording without changing command name; command name can remain `BatalkanPesananKedaluwarsa` technical name.
- `routes/console.php` no change unless confirmed.
- Scheduler + scheduler deployment instructions.

### Full verification

```powershell
php artisan test
php artisan test --filter=...
vendor/bin/pint --test
phpstan analyse
npm run check
npm run types:check
npm run build
composer run test
composer run ci:check
```

Or `composer run ci:check`, which runs `npm run check`, TS, PHP test pipeline. `composer run test` also runs Pint + PHPStan + PHPUnit. No commit/push unless explicitly requested. Manual acceptance test pickup + delivery from `Dibuat` → `Selesai`; payment retry; admin reject order; admin reject proof; cancel; expiry; QRIS + BCA; custom `NULL` + `0`; pickup + delivery; concurrency; authorization.

---

## Konflik, asumsi, keputusan menunggu konfirmasi

### Konflik guide vs implementasi aktual

1. Guide baru memakai order `Diterima`, `Diproses`, `Dikirim`, `Diambil`, `Selesai`; implementasi `PembayaranService` + `ValidasiPembayaranService` + tests + filters memakai `Menunggu Validasi`, `Bukti Tidak Valid`, `Dibayar`. Ini konflik explicit; guide baru menang.
2. Guide melarang `Kedaluwarsa`; implementasi `PembatalanOtomatisService` + migration enum + tests memakai `Kedaluwarsa`. Guide mengatakan enum legacy boleh tetap tetapi tidak dihapus; hanya tidak di-use. Existing `Kedaluwarsa` data perlu audit.
3. Guide baseline payment `nominal_pembayaran` + `referensi_transaksi` tidak digunakan; implementasi `ValidasiPembayaranService` + `ValidasiPembayaranRequest` mewajibkan + memeriksa + menulisnya; controller menerima. Guide menang; schema tidak perlu dihapus.
4. Guide harga custom per kue × quantity; `KelolaTokoController::konfirmasi` menambahkan `harga_final` satu kali per line. Known repo-audit #6; guide menang.
5. Guide additional per cake + no extra quantity; `PesananController::store` pivot `jumlah=1`, `jumlahAddOn=1`, additional total `+hargaAddOn`. Known repo-audit #9; guide menang.
6. Guide atomicity; `KelolaTokoController::konfirmasi` update shipping/custom before transaction, expiry/custom checks partial. Fix.
7. Guide no create custom if checkbox inactive; `PesananController::store` `$customForItem !== null || $fotoReferensiPath !== null`, and `KelolaTokoController` `else CustomKarakter::create`. Harden/fix; no migration needed.
8. Guide `total_harga` provisional vs final; current UI `ConfirmFinalBillModal` says `Menunggu pembayaran`, doesn't say provisional; `PesananController` + Kelola preview not matching; corrected by user + guide pending confirmation + clarification.
9. Guide payment rejected copy; currently `Pesananmu sudah diterima` always on `Diterima`, no `Pembayaran Anda tidak valid`, no `Alasan`, no reupload notice, no `paymentAttempts`. Add.
10. Frontend buyer currently sends `/pesanan/{orderNumber}/pembayaran`, `bukti_transfer`, `BCA`, not actual `/pembayaran/{id}/bukti`, `bukti`, `BCA_TRANSFER`. Frontend cancel `/pesanan/.../batalkan` not `/pembayaran/{id}/batal`. Fix; don't create alternate backend aliases.
11. Frontend Kelola dummy, Daftar dummy + invalid routes + local state. Replace server-driven; no duplicate API.
12. `OrderTimeline` baseline typecheck broken; add prop + missing order fields.
13. `OrderTimeline` `Diambil` label + `Ditolak`, `Dibatalkan`; correct.
14. Hardcoded BCA `1234567890`, `a.n. Pacotta`, QRIS path; remove. Replace config. Existing `Payment method settings` table conflicts with guide saying no table; leave unused, don't expand.
15. Buyer `Diskusi via WhatsApp` currently uses `order.customerPhone`, not official admin. Guide says official admin. Fix in lifecycle page; don't use `nomor_pesanan` vs primary key.
16. `tracking link` currently `#lacak-pengiriman`; replace stored `tautan_pengiriman`.
17. `ShipOrderModal` exists but placeholder `onShip`; wire, not create `ShipOrderModal2`.
18. `Kirim pesanan` pickup + delivery conflict between user's Shopee-only scenario + guide `Diambil`. User clarification selects guide; implement both.
19. `Harus segera dikirim` user vs guide naming + ambiguous shipping deadline. Confirmed replace + `Diproses + tanggal_pelaksanaan` hari ini. No `deadline_pengiriman` schema.
20. `Ditolak`, `Dibatalkan`, `DibatalkanOleh`, `alasan`, cancellation reason fields; align naming backend `catatan_penolakan` + `alasan_pembatalan` + `dibatalkan_oleh`. Payment reason `catatan_validasi`. Buyer invalid uses `catatan_validasi`, not `catatanPenolakan`.
21. Guide says `harga_satuan_snapshot`, actual `ItemPesanan` field `harga_satuan`. Use actual schema + guide semantic snapshot.
22. Guide says payment `BCA_TRANSFER`, frontend `BCA` + `BCA` display; correct `BCA_TRANSFER`.
23. **Timestamp UTC vs app WIB convention.** Guide says UTC storage + WIB business/display; `Waktu` comments say WIB wall-clock, `PesananController::store`, `KelolaToko` use Jakarta. `BatasPembayaran` internally converts UTC. Audit + correct new writes; don't rewrite existing values. This remains technical gap but not business question unless existing data prevents safe change.
24. **Admin validation cutoff conflict** as above: scheduler protection vs `BatasPembayaran::sudahLewat` admin check. Need explicit ruling before removing; preserve by default.
25. Legacy invalid statuses on existing DB; no silent mapping/migration. Core code tests can start clean.
26. Baseline typecheck + old tests failing/contradictory; need fix + replace old tests, not weaken assertions to fit old implementation. Baseline PHP tests passing old rules will need updating.
27. `CustomKarakter::foto_referensi_path` schema nullable in existing DB; app creation will require photo; don't revert migration. `migration make photo nullable` conflicts stricter reading, but guide explicitly says no migration revert if consistently enforce photo. No change.
28. `PesananController::store` `tanggal_pelaksanaan` + `batas_pembayaran_pada` storage uses `\DateTime`, order request etc; correct timestamp convention only after DB audit.
29. `renderDesktopAction` currently uses `Dibuat`, `RejectOrderModal`, `ShipOrderModal`, `SetOngkir`, `CustomHarga`, dummy routes; no `Diproses`, `Dikirim`, `Diambil`, `Selesai`; replace.
30. `PembayaranService::konfirmasi`, `PembayaranController::konfirmasi`, route `/konfirmasi`, `Pembayaran::konfirmasi_bayar_pada` existing; keep backwards-compatible, don't create `konfirmasi` replacement. Upload can set timestamp itself.

### Keputusan user yang sudah disetujui

- `Harus segera dikirim`, not retain `Perlu Review Admin`.
- `Diproses + tanggal_pelaksanaan` hari ini.
- `Diterima` = payment phase; `Diproses` after admin proof valid + funds checked.
- `Dikirim` delivery + Shopee Instant link; `Diambil` pickup + Siap Diambil.
- `Dikirim/Diambil` admin completion + actual handover.
- QRIS + BCA manual.
- No automatic payment.
- No extra `Mulai Produksi`.
- No `Kedaluwarsa`.
- No separate shipping deadline.
- `total_harga` saat `Dibuat` provisional menu + additional; `Diterima` final formula.
- `custom_harga_final` `NULL` + `0`.
- `nomor_pesanan` public ID.
- No schema migration unless conditional timestamp/legacy audit.
- No file modified.

### Perlu switch agent

Saya masih di **Plan mode**. Rencana file-by-file + matrix + tests di atas belum dieksekusi. Jika setuju, **switch agents** ke agent implementasi; saya perlu konfirmasi clarification **admin validation cutoff** terlebih dahulu jika aturan setelah deadline untuk admin tidak dimaksudkan di guide, dan Figma/link bila verifikasi desain diperlukan. Saya juga memerlukan approval untuk membuat branch/worktree baru agar tidak mengubah working tree shared milik conversation lain.
