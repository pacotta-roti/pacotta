# Log Eksekusi Pengujian QA

**Terkait:** `docs/RENCANA_PENGUJIAN_QA.md`
**Acuan utama keputusan produk:** `docs/Pacotta project_Notion.html` (SKPL hanya referensi pendukung)
**Lingkungan:** MySQL `pacotta_qa` · `http://localhost:8001` · Commit `bde5a16`
**Tanggal eksekusi:** 15 Desember 2026
**Eksekutor:** QA (otomatis + UAT browser)

Legenda status: **Lulus** · **Gagal** · **Sebagian** (sebagian skenario lulus, ada temuan) · **Blocked** (tidak dapat dieksekusi)

---

## Klaster A — Batas Waktu, Pembatalan, dan Approval

### Ringkasan

| ID | Status | Ringkasan |
|---|---|---|
| PB-26-P | **Lulus** | Bukti tepat waktu melindungi pesanan dari pembatalan; UI pembeli menampilkan status menunggu pemeriksaan |
| PB-26-N | **Lulus** | Pesanan tanpa bukti lewat batas dibatalkan otomatis; UI pembeli menampilkan alasan |
| AD-26-P | **Lulus** | Pesanan dengan bukti tepat waktu tetap Diterima dan tampil di admin |
| AD-26-N | **Lulus dengan catatan** | Pesanan tampil Dibatalkan di admin; alasan pembatalan tidak tampil di detail admin |
| KW-04 | **Sebagian** | Logika cutoff lulus PHPUnit; UAT UI belum dapat dieksekusi sebelum pukul 19.00 WIB |
| KW-10 | **Lulus** | Unggah bukti lewat batas ditolak/dibatalkan; validasi admin yang terlambat tidak membatalkan pesanan tepat waktu (sesuai Notion) |
| KW-11 | **Lulus** | Scheduler terdaftar tiap menit, membatalkan otomatis, idempoten |
| AD-13-N | **Lulus dengan catatan** | Approval lewat deadline ditolak server; boundary tepat 19:00 sesuai Notion; pesan error tidak tampil di UI |

### Detail Skenario

| # | Skenario | Hasil | Actual |
|---|---|---|---|
| A-1 | Tanpa bukti lewat batas → scheduler | **Lulus** | `QA-DITERIMA-EXPIRED-NOPROOF` → `Dibatalkan`, `dibatalkan_oleh=Sistem`, alasan tersimpan, riwayat = 1 |
| A-2 | Bukti `Menunggu` tepat waktu → scheduler | **Lulus** | `QA-DITERIMA-EXPIRED-ONTIME` tetap `Diterima`, attempt tetap `Menunggu` |
| A-3 | Bukti terlambat → scheduler | **Lulus** | `QA-DITERIMA-EXPIRED-LATE` → `Dibatalkan`; attempt tetap `Menunggu` (sesuai desain) |
| A-4 | Admin validasi setelah deadline | **Lulus (acuan Notion)** | Klik "Terima bukti" pada `QA-DITERIMA-EXPIRED-ONTIME` → toast "Bukti pembayaran valid. Order masuk Diproses."; pesanan `Diproses`, pembayaran `Valid`. Notion: bukti tepat waktu tidak boleh dibatalkan karena admin terlambat; pesanan tidak dibatalkan karena kelalaian admin |
| A-5 | Unggah setelah batal | **Lulus** | Halaman lacak pesanan batal tidak menawarkan unggah; endpoint unggah/batal lulus 22 test otomatis |
| A-6 | Idempoten | **Lulus** | Run scheduler ke-2: `0 pesanan dibatalkan`; riwayat tetap 1 per pesanan |
| A-7 | Setujui ulang / lewat deadline | **Sebagian** | Approval lewat deadline ditolak server (302, pesanan tetap `Dibuat`), tetapi pesan tidak tampil di UI |
| A-8 | Setujui tepat 19:00:00 | **Sesuai acuan Notion** | `BatasPembayaran::sudahLewat` = `false` tepat pada deadline (memakai `>`); Notion: tepat 19:00:00 masih diizinkan, setelahnya ditolak |
| A-9 | Pesanan untuk besok | **Sebagian** | Logika cutoff lulus `OrderRequestCutoffTest` (18:59:59 / 19:00:00 / 19:00:01); UAT UI `Blocked` sampai pukul 19.00 WIB |
| A-10 | Status `Dibuat` lewat batas | **Lulus (sesuai keputusan)** | `QA-DIBUAT-EXPIRED` → `Dibatalkan`; SKPL BR-17 masih menyatakan `Dibuat` tidak dibatalkan otomatis |

### Bukti Perintah

```text
php artisan pembayaran:batalkan-kedaluwarsa --env=qa
  -> 4 pesanan dibatalkan otomatis karena melewati batas pembayaran.
  -> run kedua: 0 pesanan dibatalkan otomatis ...

php artisan schedule:list --env=qa
  -> * * * * * php artisan pembayaran:batalkan-kedaluwarsa .. Next Due: 54 seconds from now
```

Hasil suite terarah:

| Filter | Hasil |
|---|---|
| `OrderRequestCutoff\|BatasPembayaran\|PembatalanOtomatis\|SchedulerRegistration\|PaymentAttemptSerialization` | 27 test lulus, 103 assertion |
| `UnggahBukti\|UnggahUlangBukti\|PembatalanPembeli` | 22 test lulus, 73 assertion |
| `KelolaToko\|DaftarPesanan` | 15 test lulus, 179 assertion |
| `ValidasiPembayaran` | 12 test lulus, 50 assertion |

### Verifikasi UI

- **Pembeli (`/lacak-pesanan`)**: pesanan `QA-DITERIMA-EXPIRED-NOPROOF` menampilkan "Pesanan dibatalkan.", "Dibatalkan oleh sistem", "Pesanan ini dibatalkan secara otomatis oleh sistem.", dan "Batas waktu pembayaran terlewat." Tidak ada aksi unggah.
- **Pembeli (`/lacak-pesanan`)**: pesanan `QA-DITERIMA-EXPIRED-ONTIME` menampilkan "Bukti pembayaran sudah diunggah dan sedang diperiksa admin." serta "Tidak ada upload ulang sampai admin memutuskan proof `Menunggu`."
- **Admin (`/admin/daftar-pesanan`)**: lima pesanan berstatus `Dibatalkan` tampil di daftar selesai; detail pesanan tidak menampilkan alasan pembatalan.

---

## Defect Klaster A

| ID | TC terkait | Severity | Judul | Actual | Expected |
|---|---|---|---|---|---|
| ~~DEF-QA-A01~~ | KW-10, AD-26 | **Ditutup** | ~~Validasi bukti bayar setelah deadline tetap diterima~~ | Diterima; pesanan tidak dibatalkan | **Bukan defect:** sesuai Notion, pesanan dengan bukti tepat waktu tidak dibatalkan karena kelalaian admin |
| DEF-QA-A02 | AD-13-N | S3 Minor | Pesan penolakan approval tidak tampil | Server menolak (pesanan tetap `Dibuat`), modal tidak menampilkan "Batas pembayaran sudah terlewat." | Pesan validasi terlihat oleh admin |
| ~~DEF-QA-A03~~ | AD-13-N | **Ditutup** | ~~Approval tepat 19:00:00 berpotensi lolos~~ | `sudahLewat=false` tepat pada deadline | **Bukan defect:** Notion menyatakan tepat 19:00:00 masih diizinkan |
| DEF-QA-A04 | AD-26-N | S3 Minor | Alasan pembatalan tidak tampil di detail admin | Detail pesanan hanya menampilkan rincian pesanan | Alasan "Batas waktu pembayaran terlewat." terlihat oleh admin |
| ~~DOC-QA-A01~~ | KW-11 | **Ditutup** | ~~SKPL BR-17 bertentangan dengan keputusan produk~~ | SKPL BR-17: `Dibuat` tidak dibatalkan otomatis | **Bukan defect:** Notion (Asumsi 25) mendukung pembatalan pesanan yang dibiarkan admin hingga tenggat; SKPL bukan acuan utama |

---

## Klaster B — Berkas Referensi & Bukti Pembayaran

### Ringkasan

| ID | Status | Ringkasan |
|---|---|---|
| AD-06-N | **Gagal** | Referensi hilang/rusak tetap dirender sebagai gambar rusak + tautan; tanpa pesan "referensi tidak tersedia" |
| AD-16-N | **Gagal** | Bukti bayar hilang/rusak tetap dirender; tautan membuka halaman 404 tanpa pesan "berkas tidak tersedia" |

### Detail Skenario

| # | Skenario | Hasil | Actual |
|---|---|---|---|
| B-1 | Referensi custom valid (`custom_id=1`) | **Lulus** | Endpoint `200`, `image/png`, gambar tampil |
| B-2 | Referensi hilang (`custom_id=2`) | **Gagal** | `<img>` broken (`naturalWidth=0`), tautan "Lihat gambar" tetap ada, endpoint `404` halaman error HTML, tanpa pesan |
| B-3 | Referensi rusak (file teks ber-ekstensi `.jpg`) | **Gagal** | Endpoint `200` dengan `image/jpeg`; browser menampilkan gambar rusak, tanpa pesan |
| B-4 | Path tidak aman (`../../.env`) | **Lulus** | Endpoint `404` (tidak membocorkan berkas) |
| B-5 | Path di luar direktori referensi (`bukti-pembayaran/...`) | **Lulus** | Endpoint `404` |
| B-6 | Bukti bayar valid (`pembayaran_id=16`) | **Lulus** | Endpoint `200`, `image/png` |
| B-7 | Bukti bayar hilang (`pembayaran_id=19`) | **Gagal** | `<img>` broken (`naturalWidth=0`), tautan "Lihat Bukti Bayar" tetap ada, endpoint `404` |
| B-8 | Bukti bayar rusak (`pembayaran_id=18`) | **Gagal** | Endpoint `200` `image/jpeg` berisi teks; tidak dapat dirender, tanpa pesan |
| B-9 | Otorisasi non-admin / path terlarang | **Lulus** | 18 test otomatis lulus (`CustomKarakterReference` + `BuktiPembayaranAccess`) |

### Defect Klaster B

| ID | TC terkait | Severity | Judul | Actual | Expected |
|---|---|---|---|---|---|
| DEF-QA-B01 | AD-06-N | S3 Minor | UI tidak menampilkan pesan referensi tidak tersedia | Gambar rusak dan tautan tetap dirender saat berkas hilang/rusak | Pesan "referensi tidak tersedia" dan tautan tidak aktif |
| DEF-QA-B02 | AD-16-N | S3 Minor | UI tidak menampilkan pesan berkas bukti tidak tersedia | Gambar rusak dan tautan tetap dirender saat berkas hilang/rusak | Pesan "berkas tidak tersedia" |
| DEF-QA-B03 | AD-06-N, AD-16-N | S3 Minor | Berkas rusak tidak ditolak validasi tipe | File teks dilayani `200 image/jpeg`; bukti bayar tanpa validasi MIME | Berkas tidak valid ditolak dengan pesan jelas |

---

## Klaster C — Tautan Pengiriman

### Ringkasan

| ID | Status | Ringkasan |
|---|---|---|
| PB-29-N | **Gagal** | Tautan `http://` diterima admin; sisi pembeli menampilkan tautan https dengan benar |
| AD-31 | **Gagal** | `http://` diterima, padahal disyaratkan `https` |
| AD-32 | **Sebagian** | 319 dan 3.000 karakter diterima; di atas ±8.193 karakter ditolak oleh `url` rule meskipun keputusan adalah tanpa batas |

### Detail Skenario

| # | Input | Hasil | Actual |
|---|---|---|---|
| C-1 | Kosong | **Lulus** | Ditolak validasi native browser (tidak ada POST) |
| C-2 | Teks biasa `abc` | **Lulus** | Ditolak validasi native (`type=url`) |
| C-3 | `https://` tanpa host | **Lulus** | Ditolak validasi native |
| C-4 | `javascript://foo.com/%0aalert(1)` | **Sebagian** | Server menolak (302, status tetap `Diproses`), tetapi tidak ada pesan di modal |
| C-5 | `http://shopee.co.id/qa-http` | **Gagal** | Diterima; pesanan menjadi `Dikirim` |
| C-6 | `https://s.shopee.co.id/qa-valid` | **Lulus** | Diterima; pembeli melihat "Lacak Pengiriman Kue mu di sini!" → tautan https |
| C-7 | 319 karakter https | **Lulus** | Diterima; pesanan `Dikirim` |
| C-8 | 3.000 karakter https | **Lulus** | Terverifikasi PHPUnit (`test_tautan_pengiriman_panjang_diterima_tanpa_batas_255_karakter`) |
| C-9 | ±60.000 karakter https | **Gagal (keputusan)** | Ditolak (302), modal tetap terbuka tanpa pesan |
| C-10 | Pick-up order | **Lulus** | Tautan diabaikan (PHPUnit) |

### Batas Panjang Efektif

| Panjang | Hasil validasi Laravel `url` |
|---|---|
| 319 | LOLOS |
| 3.000 | LOLOS |
| 8.193 | LOLOS |
| 8.500 | GAGAL |
| 60.000 | GAGAL |
| 65.535 | Ditolak (kolom MySQL `TEXT` sendiri mampu) |

Penyebab: `KirimPesananRequest` memakai rule `url`, dan Laravel 13 mengimplementasikannya lewat `Str::isUrl` yang gagal pada string sangat panjang. `filter_var(FILTER_VALIDATE_URL)` murni PHP menerima hingga 65.535. Jadi batas berasal dari rule validasi, bukan database.

### Defect Klaster C

| ID | TC terkait | Severity | Judul | Actual | Expected |
|---|---|---|---|---|---|
| DEF-QA-C01 | AD-31, PB-29-N | **S2 Mayor** | Tautan `http://` diterima | `http://shopee.co.id/qa-http` → pesanan `Dikirim` | Ditolak dengan pesan untuk memakai `https` |
| DEF-QA-C02 | AD-32 | S3 Minor | Batas efektif ±8.193 karakter meskipun keputusan tanpa batas | 8.500+ karakter ditolak `url` rule | Diterima hingga kapasitas `TEXT` (65.535 byte) atau batas yang disepakati |
| DEF-QA-C03 | PB-29-N, AD-31 | S3 Minor | Pesan error server tidak tampil di modal pengiriman | Kasus `javascript:` dan tautan panjang ditolak tanpa pesan | Pesan validasi terlihat jelas |

### Bukti Perintah

```text
php artisan test --filter=PengirimanPesanan
  -> 12 test lulus, 119 assertion
```

---

## Klaster D — Keranjang

### Ringkasan

| ID | Status | Ringkasan |
|---|---|---|
| PB-36 | **Gagal** | Tidak ada idempotensi: dua POST identik paralel menghasilkan 2 baris keranjang |
| PB-37 | **Gagal** | Kegagalan koneksi saat menambah ke keranjang tidak menampilkan pesan error apa pun |

### Detail Skenario

| # | Skenario | Hasil | Actual |
|---|---|---|---|
| D-1 | Klik ganda UI dengan jeda 50 ms | **Tidak tereproduksi** | 1 baris; Inertia membatalkan request pertama sebelum server memproses |
| D-2 | Dua submit sinkron (`requestSubmit()` 2×) | **Tidak tereproduksi** | 1 baris |
| D-3 | Dua POST identik paralel (simulasi dua klik in-flight) | **Gagal** | 2 baris keranjang (`id=3`, `id=4`) untuk menu dan jumlah yang sama |
| D-4 | Koneksi gagal (server dimatikan) saat klik tambah | **Gagal** | Panel tetap terbuka, tidak ada pesan error, keranjang tetap 0 |
| D-5 | Retry setelah server hidup kembali | **Lulus** | 1 baris (`id=5`), pembeli kembali ke halaman keranjang |

Catatan: pada jaringan lokal yang cepat, request kedua dibatalkan klien sehingga klik ganda tidak selalu menghasilkan dua baris. Ini bug yang bergantung timing; laporan Playwright mereproduksinya pada lingkungan yang lebih lambat. Tanpa perlindungan idempotensi di server, dua request yang sama-sama in-flight selalu membuat dua baris.

### Defect Klaster D

| ID | TC terkait | Severity | Judul | Actual | Expected |
|---|---|---|---|---|---|
| DEF-QA-D01 | PB-36 | **S2 Mayor** | Duplikasi baris keranjang pada submit ganda | Dua POST identik → 2 baris terpisah | 1 baris (atau quantity digabung) |
| DEF-QA-D02 | PB-37 | S3 Minor | Kegagalan simpan keranjang tanpa umpan balik | Offline → tidak ada pesan, tidak ada arahan retry | Pesan error terlihat dan pembeli dapat mencoba lagi |

### Bukti Perintah

```text
php artisan test --filter=Keranjang
  -> 50 test lulus, 355 assertion
```

Suite otomatis belum mencakup submit ganda atau kegagalan jaringan.

---

## Klaster E — Pencarian Pesanan Admin

### Ringkasan

| ID | Status | Ringkasan |
|---|---|---|
| AD-04-P | **Gagal** | Pencarian nama dan nomor pesanan berfungsi; pencarian nomor WhatsApp tidak menghasilkan apa pun di Kelola Toko maupun Daftar Pesanan |

### Detail Skenario

| # | Query | Kelola Toko | Daftar Pesanan | Hasil |
|---|---|---|---|---|
| E-1 | `Pembeli QA` | 4 pesanan | 10 baris | **Lulus** |
| E-2 | `QA-DIBUAT-FUTURE` / `QA-DITERIMA-EXPIRED` | 1 pesanan | 3 baris | **Lulus** |
| E-3 | `6281234567890` (nomor tersimpan) | 0 | 0 | **Gagal** |
| E-4 | `081234567890` (format lokal) | 0 | 0 | **Gagal** |
| E-5 | `+6281234567890` | 0 | tidak diuji | **Gagal** |
| E-6 | `zzz-tidak-ada` (negatif) | 0 | 0 | **Lulus** |

Catatan: pencarian di kedua halaman berjalan di sisi klien (query string URL tetap kosong), sehingga kapabilitas pencarian `kontak_pembeli` yang ada di backend Kelola Toko tidak pernah dipakai. Normalisasi `08…` → `62…` juga tidak dilakukan.

### Temuan Tambahan

Pada `resources/js/pages/admin/kelola-toko.tsx`, daftar pesanan desktop menggunakan `filteredOrders` (baris 404), tetapi daftar pada layout lain masih memetakan `incomingOrders` tanpa filter (baris 556). Akibatnya pencarian/filter status tidak konsisten antar layout.

### Defect Klaster E

| ID | TC terkait | Severity | Judul | Actual | Expected |
|---|---|---|---|---|---|
| DEF-QA-E01 | AD-04-P | S3 Minor | Pencarian nomor WhatsApp tidak berfungsi | `62…`, `08…`, `+62…` → 0 hasil | Pesanan milik nomor tersebut tampil, termasuk normalisasi format |
| DEF-QA-E02 | AD-04-P | S3 Minor | Filter tidak diterapkan di daftar mobile Kelola Toko | Daftar memakai `incomingOrders` tanpa filter | Semua daftar memakai hasil filter yang sama |

### Bukti Perintah

```text
php artisan test --filter='KelolaToko|DaftarPesanan'
  -> 15 test lulus, 179 assertion
```

Tidak ada test otomatis untuk pencarian nomor WhatsApp; satu-satunya test pencarian hanya menguji query negatif (`DaftarPesananPhase4Test`).

---

## Klaster F — QRIS Belum Dikonfigurasi

### Ringkasan

| ID | Status | Ringkasan |
|---|---|---|
| PB-20-N | **Gagal** | Tab QRIS tetap aktif dan menampilkan gambar QR bawaan; tidak ada pesan "QRIS belum dikonfigurasi" |

### Detail Skenario

| # | Skenario | Hasil | Actual |
|---|---|---|---|
| F-1 | Kosongkan `PACOTTA_QRIS_IMAGE_PATH`, `config:clear`, restart | **Lulus (setup)** | Props Inertia `paymentMethods` hanya berisi `BCA_TRANSFER` — QRIS benar-benar tidak tersedia dari backend |
| F-2 | Buka halaman pembayaran pembeli | **Gagal** | Tab QRIS tetap dirender dan aktif (tidak `disabled`, tidak `aria-disabled`) |
| F-3 | Pilih tab QRIS | **Gagal** | Yang tampil adalah fallback `/images/qris.png` (`naturalWidth=359`), bukan pesan bahwa QRIS belum dikonfigurasi |
| F-4 | Pilih tab BCA | **Lulus** | Detail rekening BCA yang dikonfigurasi tampil (kontrol positif) |
| F-5 | Cari pesan "belum dikonfigurasi" untuk QRIS | **Gagal** | Tidak ada teks tersebut di halaman |

Penyebab dari kode: `lacak-pesanan.tsx` selalu merender kedua tab (baris 703–736) tanpa memeriksa ketersediaan metode, dan `qrisImageSource()` (baris 123–126) mengembalikan `/images/qris.png` bila path kosong. Cabang BCA sudah punya pesan "belum dikonfigurasi", cabang QRIS tidak.

### Defect Klaster F

| ID | TC terkait | Severity | Judul | Actual | Expected |
|---|---|---|---|---|---|
| DEF-QA-F01 | PB-20-N | S3 Minor (dapat naik S2) | Tab QRIS aktif dengan gambar QR bawaan saat QRIS belum dikonfigurasi | Tab aktif + `/images/qris.png` | Tab nonaktif + pesan "QRIS belum dikonfigurasi", tanpa gambar QR |

Catatan severity: naik menjadi S2 bila gambar QR bawaan dapat dipindai dan mengarah ke tujuan pembayaran yang salah.

### Bukti Perintah

```text
php artisan test --filter=MetodePembayaran
  -> 4 test lulus, 10 assertion
```

Tidak ada test otomatis untuk perilaku UI QRIS kosong.

---

## Klaster G — Catatan Custom

### Ringkasan

| ID | Status | Ringkasan |
|---|---|---|
| PB-10-N | **Gagal** | Catatan 10.026 karakter berisi `<script>` diterima dan tersimpan; tidak ada `maxlength` maupun pesan validasi |

### Detail Skenario

| # | Skenario | Hasil | Actual |
|---|---|---|---|
| G-1 | Periksa field "Catatan untuk dapur" | **Gagal** | `<textarea>` tanpa `maxlength` (`maxLength = -1`) |
| G-2 | Kirim catatan 10.026 karakter berisi `<script>` dan `<img onerror>` | **Gagal** | Diterima; tersimpan utuh 10.026 karakter di `keranjang_item.catatan_item`, tanpa pesan validasi |
| G-3 | Eksekusi script saat render | **Lulus (keamanan)** | React meng-escape teks; `window.__qaXss` tetap kosong |
| G-4 | Validator dengan rule aktual | **Gagal** | `catatan_item` (keranjang) dan `custom_karakter.*.catatan` (checkout) sama-sama LOLOS untuk 10.033 karakter; kontrol berupa array tetap gagal, jadi validator bekerja tetapi rule-nya tidak membatasi |
| G-5 | Batas yang disepakati (1.000 karakter) | **Gagal** | Belum diterapkan di server maupun UI |

Catatan: payload checkout saat ini hanya mengirim `item_id` untuk `custom_karakter`, sehingga `custom_karakter.catatan` belum diisi oleh UI; celah validasinya tetap ada untuk request langsung. Catatan dapur dibawa sebagai `catatan_item`.

### Defect Klaster G

| ID | TC terkait | Severity | Judul | Actual | Expected |
|---|---|---|---|---|---|
| DEF-QA-G01 | PB-10-N | S3 Minor | Tidak ada validasi panjang/karakter catatan | 10.026 karakter diterima; `maxlength` tidak ada | Ditolak dengan pesan jelas untuk >1.000 karakter atau karakter tidak sesuai |

Rekomendasi: server `max:1000` + rule karakter kontrol, UI `maxLength=1000` dengan penghitung dan pesan inline.

### Bukti

Tidak ada test otomatis untuk batas panjang catatan. Pengecekan Validator dijalankan langsung dengan rule yang sama seperti controller.

---

## Klaster H — Halaman Error Storefront

### Ringkasan

| ID | Status | Ringkasan |
|---|---|---|
| PB-01-N | **Gagal** | Tidak ada pesan "website sedang bermasalah" maupun tombol coba lagi; navigasi Inertia gagal secara diam-diam dan muat ulang menampilkan halaman error browser |

### Detail Skenario

| # | Skenario | Hasil | Actual |
|---|---|---|---|
| H-1 | Navigasi Inertia saat server mati | **Gagal** | URL tetap `/`, halaman tidak berubah, tanpa modal/toast/pesan error |
| H-2 | Muat ulang halaman penuh saat server mati | **Gagal** | Halaman error browser `ERR_CONNECTION_REFUSED`, judul "localhost:8001"; tanpa pesan ramah atau tombol coba lagi |
| H-3 | Muat ulang setelah server hidup kembali | **Lulus** | Halaman katalog tampil normal |
| H-4 | HTTP 500 dengan `APP_DEBUG=false` | **Tidak diuji** | Tidak ada cara memicu 500 secara aman tanpa mengubah kode/data; berdasarkan `app.tsx` tidak ada error boundary |

Catatan: `resources/js/app.tsx` hanya berisi `createInertiaApp` tanpa error boundary atau penanganan error global, sehingga perilaku gagal mengikuti default framework/browser.

### Defect Klaster H

| ID | TC terkait | Severity | Judul | Actual | Expected |
|---|---|---|---|---|---|
| DEF-QA-H01 | PB-01-N | S3 Minor | Tidak ada halaman/pesan error ramah saat website gagal dimuat | Halaman error browser / navigasi diam | Pesan "website sedang bermasalah" + tombol coba lagi |

Tidak ada test otomatis untuk halaman error storefront.

---

## Rekap Akhir Eksekusi

| ID | Status | Defect terkait |
|---|---|---|
| PB-01-N | **Gagal** | DEF-QA-H01 |
| PB-10-N | **Gagal** | DEF-QA-G01 |
| PB-20-N | **Gagal** | DEF-QA-F01 |
| PB-26-P | **Lulus** | — |
| PB-26-N | **Lulus** | — |
| PB-29-N | **Gagal** | DEF-QA-C01, DEF-QA-C03 |
| PB-36 | **Gagal** | DEF-QA-D01 |
| PB-37 | **Gagal** | DEF-QA-D02 |
| AD-04-P | **Gagal** | DEF-QA-E01, DEF-QA-E02 |
| AD-06-N | **Gagal** | DEF-QA-B01, DEF-QA-B03 |
| AD-13-N | **Lulus dengan catatan** | DEF-QA-A02 |
| AD-16-N | **Gagal** | DEF-QA-B02, DEF-QA-B03 |
| AD-26-P | **Lulus** | — |
| AD-26-N | **Lulus dengan catatan** | DEF-QA-A04 |
| AD-31 | **Gagal** | DEF-QA-C01, DEF-QA-C03 |
| AD-32 | **Sebagian** | DEF-QA-C02 |
| KW-04 | **Sebagian** | UI belum diuji (butuh jam ≥19.00 WIB) |
| KW-10 | **Lulus** | — |
| KW-11 | **Lulus** | — |

**Rekap:** 5 Lulus · 2 Lulus dengan catatan · 2 Sebagian · 10 Gagal.
**Defect:** 15 defect (2 ber-severity S2, 13 S3).

---

## Retest Pasca-Perbaikan (commit `8f9ada4`)

### Hasil Otomatis

| Pemeriksaan | Hasil |
|---|---|
| `php artisan test` | **Lulus**: 275 test, 1.641 assertion (sebelum perbaikan 263/1.536) |
| `npm run types:check` | **Lulus** |
| `npm run check` | **Gagal format** pada 13 file: 5 sumber lama (`ProductGrid.tsx`, `DeleteMenuModal.tsx`, `format.ts`, `kelola-menu.tsx`, `product.ts`) dan 8 dokumen |

### Status 15 Defect

| ID | Retest | Bukti |
|---|---|---|
| DEF-QA-A02 | **Tertutup** | Pesan "Batas pembayaran sudah terlewat." tampil di UI approval |
| DEF-QA-A04 | **Tertutup** | Detail admin menampilkan "Pembatalan pesanan", alasan, aktor `Sistem`, dan waktu |
| DEF-QA-B01 | **Tertutup** | Referensi hilang → "Referensi tidak tersedia", tanpa gambar/tautan rusak; referensi valid tetap tampil |
| DEF-QA-B02 | **Tertutup** | Bukti hilang → "Berkas bukti pembayaran tidak tersedia atau rusak…", tanpa gambar/tautan rusak; bukti valid tetap tampil |
| DEF-QA-B03 | **Tertutup** | Bukti rusak kini menampilkan pesan; referensi custom rusak dicakup `CustomKarakterReferenceTest` |
| DEF-QA-C01 | **Tertutup** | `http://` ditolak dengan pesan wajib `https://` |
| DEF-QA-C02 | **Tertutup** | Tautan 60.000 karakter diterima dan tersimpan utuh (`link_len=60000`) |
| DEF-QA-C03 | **Tertutup** | Pesan "Link jasa pengiriman harus diawali dengan https://." tampil di modal |
| DEF-QA-D01 | **Tertutup** | Dua POST paralel dengan idempotency key sama → 1 baris keranjang |
| DEF-QA-D02 | **Tertutup** | "Koneksi gagal saat menyimpan keranjang." tampil; retry setelah server hidup berhasil (1 baris) |
| DEF-QA-E01 | **Tertutup** | Pencarian WA `62…`, `08…`, `+62…` cocok; nomor tidak dikenal → 0 |
| DEF-QA-E02 | **Tertutup** | Kedua daftar Kelola Toko memakai `filteredOrders` |
| DEF-QA-F01 | **Tertutup** | Tab QRIS nonaktif (`disabled` + `aria-disabled`) dan pesan "QRIS belum dikonfigurasi."; tidak ada gambar QR |
| DEF-QA-G01 | **Tertutup** | `maxLength=1000`; 1.001 karakter ditolak, null byte ditolak, 1.000 karakter tersimpan |
| DEF-QA-H01 | **Tertutup** | Navigasi gagal → "Website sedang bermasalah…" + tombol "Coba lagi"; halaman 404 ramah; 500/503 tercakup `ErrorPageTest` |

### Sisa Catatan

- **PB-01-N (residu):** muat ulang halaman penuh saat server mati tetap menampilkan halaman error browser; ini tidak dapat ditangani aplikasi tanpa service worker.
- **KW-04:** UAT UI belum dieksekusi karena bergantung pada jam ≥19.00 WIB; logika cutoff lulus `OrderRequestCutoffTest`.
- **Format CI:** `npm run check` masih merah karena format 5 file sumber lama dan 8 dokumen; bukan bug fungsional, tetapi gate CI belum hijau.

### Kesimpulan Retest

**15/15 defect fungsional tertutup.** Tidak ditemukan bug fungsional baru. Satu isu non-fungsional (format untuk `npm run check`) masih terbuka.

---

## Catatan Eksekusi

- Server QA berjalan di port 8001 dengan `$env:APP_ENV='qa'; $env:DB_DATABASE='pacotta_qa'` karena port 8000 dipakai server dev milik pengguna dengan DB kerja. Lihat `docs/QA_LINGKUNGAN_UJI.md`.
- Fixture dikembalikan dengan `php artisan db:seed --class=QaFixtureSeeder --env=qa --force` setelah eksekusi.
- Skenario UI yang bergantung pada jam dinding (tepat 19.00 WIB) belum dieksekusi; lihat KW-04 dan A-8.
