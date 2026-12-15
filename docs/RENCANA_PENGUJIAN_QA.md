# Rencana Pengujian (Test Plan) — Pacotta

**Versi:** 1.1
**Tanggal:** 15 Desember 2026
**Peran:** Senior QA Engineer
**Basis:** Laporan Pengujian Black-Box (16 Test Case + 3 Kondisi Wajib) dan inspeksi kode repo `pacotta`
**Commit yang diuji:** _isi saat eksekusi_ (`git rev-parse HEAD`)

**Tujuan:** memverifikasi ulang 19 item yang belum diuji manual atau gagal di Playwright, menetapkan status final (Lulus/Gagal), dan mendokumentasikan defect dengan bukti yang dapat direproduksi.

> Catatan: repo ini tidak memiliki setup Playwright (tidak ada dependency maupun `*.spec.ts`). Eksekusi Playwright pada laporan berasal dari salinan ZIP terpisah. Karena itu, UAT manual di browser adalah metode utama, dengan PHPUnit yang sudah ada sebagai verifikasi pendukung untuk logika batas waktu.

---

## 1. Ruang Lingkup

| Kategori | Item | Jumlah |
|---|---|---|
| Gagal Playwright + belum diuji manual | PB-01-N, PB-10-N, PB-20-N, PB-29-N, PB-36, PB-37, AD-04-P, AD-06-N, AD-13-N, AD-16-N, AD-31, AD-32 | 12 |
| Lulus Playwright + belum diuji manual | PB-26-P, PB-26-N, AD-26-P, AD-26-N | 4 |
| Kondisi Wajib belum diverifikasi | KW-04, KW-10, KW-11 | 3 |
| **Total** | | **19** |

**In scope:** eksekusi 19 item di lingkungan uji, verifikasi UI dan perilaku backend, dokumentasi defect.

**Out of scope:** perbaikan kode, regresi penuh seluruh aplikasi, pengujian beban/kinerja, audit keamanan menyeluruh (hanya spot-check XSS dan berkas privat pada item terkait), matriks perangkat penuh (Chromium utama + smoke Firefox/Edge).

---

## 2. Strategi Pengujian

Tiga lapis, dijalankan berurutan:

1. **Baseline otomatis (PHPUnit yang sudah ada)** — pastikan suite relevan hijau sebelum UAT, agar kegagalan manual tidak tercampur kegagalan lingkungan.
   - `php artisan test --filter=PembatalanOtomatis`
   - `php artisan test --filter=BatasPembayaran`
   - `php artisan test --filter=OrderRequestCutoff`
   - `php artisan test --filter=PengirimanPesanan`
   - `php artisan test --filter=Keranjang`
   - `php artisan test --filter=CustomKarakterReference`
   - `php artisan test --filter=BuktiPembayaranAccess`
2. **UAT manual black-box** di browser (Chromium utama; smoke Firefox/Edge untuk item UI kritis). Setiap kasus dijalankan pada commit yang dibekukan, dengan bukti screenshot/video.
3. **Triase dan retest** — defect diverifikasi ulang setelah perbaikan, lalu status TC diperbarui.

Prinsip: reproduksi dulu, baru dinilai. Laporan dibuat `[15/12/2026]` dan kode dapat berubah; beberapa temuan mungkin sudah tidak terjadi di HEAD saat ini.

---

## 3. Lingkungan & Konfigurasi Uji

| Aspek | Ketetapan |
|---|---|
| Aplikasi | `composer run dev` (Laravel dev server + Vite); `APP_DEBUG=false` untuk simulasi halaman error produksi |
| Database | **MySQL lokal**, database uji terpisah `pacotta_qa` (bukan DB kerja harian) |
| Akun | 1 pembeli aktif, 1 pembeli nonaktif, 1 admin aktif, 1 admin nonaktif |
| Storage | Disk `local` privat (bukan `public`) untuk bukti bayar dan referensi custom |
| Zona waktu | Server `UTC`, aturan bisnis `Asia/Jakarta` (WIB); verifikasi `now('Asia/Jakarta')` di tinker |
| Kontrol waktu | Ubah `batas_pembayaran_pada` / `tanggal_pelaksanaan` via `php artisan tinker`; jalankan `php artisan pembayaran:batalkan-kedaluwarsa` manual; `php artisan schedule:work` untuk verifikasi penjadwal |
| Toggle QRIS | Kosongkan `pacotta.payment_methods.qris_image_path` (lihat `config/pacotta.php`), lalu `php artisan config:clear` |
| Simulasi error jaringan | DevTools → Network → Offline / request blocking / Local Overrides untuk HTTP 500 |
| Browser | Chromium (matching laporan), viewport desktop 1440 dan mobile 390×844 |

> Panduan setup lengkap, akun uji, dan fixture: `docs/QA_LINGKUNGAN_UJI.md`.

### 3.1 Penyiapan Database Uji

```sql
CREATE DATABASE pacotta_qa CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Jalankan dengan env terpisah (`.env.qa`) agar tidak menyentuh `.env` kerja:

```bash
php artisan migrate:fresh --seed --env=qa
php artisan serve --env=qa
```

> Jangan memakai `mf.bat` (menghapus dan mengisi ulang DB default). PHPUnit tetap memakai SQLite in-memory (`phpunit.xml`); semua kasus batas kolom dan LIKE case-sensitivity harus dieksekusi manual di MySQL.

---

## 4. Data Uji yang Disiapkan

| Kelompok | Data |
|---|---|
| Pesanan | Status `Dibuat`, `Diterima`, `Menunggu Validasi`, `Bukti Tidak Valid`, `Dibatalkan`; metode `delivery` dan `pick_up`; deadline sebelum/sesudah sekarang |
| Pembayaran | Attempt `Menunggu` diunggah tepat waktu, `Menunggu` terlambat, `Tidak Valid`; tanpa attempt |
| Berkas | JPG/PNG/PDF valid; file rusak (TXT di-rename `.jpg`); file besar (>5 MB) |
| Tautan kirim | Kosong; teks biasa; `http://…`; `https://…`; 255 / 319 / 3.000 / ±60.000 karakter; `javascript:`; `data:` |
| Catatan custom | 255 / 1.000 / 1.001 / 10.026 karakter; berisi `<script>alert(1)</script>`; emoji; baris baru |
| Pencarian | Nama lengkap/sebagian, nomor pesanan, WA tersimpan `62…`, input `0812…` / `+62…` / berspasi |

---

## 5. Matriks Ketertelusuran (Traceability)

Legenda indikasi awal dari inspeksi kode HEAD:
**🔴** kemungkinan masih gagal · **🟡** expected result perlu klarifikasi (sekarang sudah diputuskan) · **🟢** kemungkinan sudah lulus, hanya perlu UAT UI

| ID | Area | Cakupan otomatis saat ini | Fokus eksekusi manual | Prio | Indikasi |
|---|---|---|---|---|---|
| PB-01-N | Error handling storefront | — | Muat halaman gagal (500/offline/Inertia nav) → pesan + tombol coba lagi | M | 🔴 |
| PB-10-N | Validasi catatan custom | — | Catatan >1.000 char + `<script>` → pesan validasi; cek escaping di admin | M | 🔴 |
| PB-20-N | QRIS belum dikonfigurasi | `MetodePembayaranServiceTest` | QRIS kosong → tab nonaktif + pesan, bukan QR bawaan | M | 🔴 |
| PB-26-P | Deadline: bukti tepat waktu | `PembatalanOtomatisTest` | Bukti sebelum deadline, masih Menunggu → tidak dibatalkan | H | 🟢 |
| PB-26-N | Deadline: pesanan batal | `PembatalanOtomatisTest` | Tanpa bukti lewat deadline → Dibatalkan + alasan | H | 🟢 |
| PB-29-N | Kirim pesanan (pembeli) | `PengirimanPesananTest` | Link tidak valid tidak boleh lanjut; lihat link di halaman lacak | M | 🔴 |
| PB-36 | Keranjang: klik ganda | `KeranjangCartTest` (tidak ada kasus ganda) | Double click CTA → harus 1 baris | M | 🔴 |
| PB-37 | Keranjang: offline | `KeranjangCartTest` (server-side) | Offline → pesan error terlihat + bisa coba lagi | M | 🔴 |
| AD-04-P | Cari pesanan | — | Cari nama, nomor pesanan, nomor WA (termasuk normalisasi 08…) | M | 🔴 |
| AD-06-N | Referensi custom hilang | `CustomKarakterReferenceTest` | File dihapus/rusak → pesan "referensi tidak tersedia" di UI | M | 🔴 |
| AD-13-N | Setujui pesanan | Sebagian | Setujui ulang, setelah deadline, tepat 19:00, concurrent | H | 🟡 |
| AD-16-N | Bukti bayar hilang | `BuktiPembayaranAccessTest` | File dihapus → pesan "berkas tidak tersedia", bukan gambar rusak | M | 🔴 |
| AD-26-P | Deadline dari sisi admin | `PembatalanOtomatisTest` | Bukti tepat waktu → tidak batal, tampil di admin | H | 🟢 |
| AD-26-N | Deadline dari sisi admin | `PembatalanOtomatisTest` | Batal otomatis → tampil Dibatalkan + alasan di UI admin | H | 🟢 |
| AD-31 | Link http | `PengirimanPesananTest` (hanya URL valid) | `http://` harus ditolak, minta `https` | M | 🔴 |
| AD-32 | Link panjang | `PengirimanPesananTest` (mengharapkan diterima) | 319 / 3.000 / ±60.000 char → diterima utuh (expected diperbarui) | L | ✅ |
| KW-04 | Pesanan besok setelah 19.00 | `OrderRequestCutoffTest` | UI date picker + pesan; pada/atau setelah 19.00 besok tidak bisa | H | 🟢 |
| KW-10 | Unggah bukti lewat batas | `PembayaranService` + test | Unggah setelah batal/telat → ditolak dengan pesan | H | 🟢 |
| KW-11 | Batal otomatis | `PembatalanOtomatisTest` | Scheduler nyata + tampilan status batal (termasuk status `Dibuat`) | H | 🟢 |

---

## 6. Skenario Eksekusi per Klaster

### Klaster A — Batas waktu, pembatalan, dan approval (8 item)

Persiapan: pesanan `Diterima` dengan `batas_pembayaran_pada` diset ±5 menit dari sekarang via tinker.

| # | Skenario | Setup | Aksi | Expected (sumber) |
|---|---|---|---|---|
| A-1 | Tanpa bukti lewat batas | Deadline lewat | Jalankan scheduler | `Dibatalkan`, `dibatalkan_oleh=Sistem`, alasan tersimpan, 1 riwayat (PB-26-N, AD-26-N, KW-11) |
| A-2 | Bukti tetap waktu | Attempt `Menunggu`, `diunggah_pada` ≤ deadline | Scheduler setelah deadline | Tetap `Diterima`, attempt tetap `Menunggu` (PB-26-P, AD-26-P, KW-10) |
| A-3 | Bukti terlambat | `diunggah_pada` = deadline + 1 menit | Scheduler | `Dibatalkan` (KW-10) |
| A-4 | Admin lambat memeriksa | Bukti A-2 | Admin validasi setelah deadline | Validasi ditolak / direkonsiliasi; pesanan tidak kembali aktif (BR-16) |
| A-5 | Unggah setelah batal | Pesanan `Dibatalkan` | POST bukti via UI dan via request langsung | Ditolak, tidak ada attempt baru (KW-10) |
| A-6 | Idempoten | A-1 | Jalankan scheduler 2× | Hanya 1 riwayat pembatalan |
| A-7 | Setujui ulang / setelah deadline | Pesanan sudah `Diterima`; dan pesanan lewat deadline | Admin klik Konfirmasi | Ditolak dengan pesan (AD-13-N) |
| A-8 | Tepat 19:00:00 | Deadline = 19:00:00 | Setujui tepat 19:00:00 | SKPL: **ditolak** (Setujui hanya sebelum batas). Saat ini `sudahLewat` memakai `>` sehingga tepat 19:00 mungkin lolos → verifikasi |
| A-9 | Pesanan besok | Sekarang 18:59:59 / 19:00:00 / 19:00:01 | Checkout tanggal besok | 18:59:59 lolos; pada/atau setelah 19:00 ditolak (KW-04) |
| A-10 | Status `Dibuat` lewat batas | Pesanan `Dibuat`, deadline lewat | Scheduler | `Dibatalkan` (keputusan: status `Dibuat` boleh dibatalkan otomatis) |

**Metode mencapai batas waktu:**
- Tepat detik (19:00:00 / 19:00:01) → andalkan `BatasPembayaranTest` dan `OrderRequestCutoffTest` (PHPUnit), karena jam server proses web tidak dapat diinject dari UI.
- Manual → set `batas_pembayaran_pada` beberapa detik ke depan di DB, lalu lakukan aksi sebelum/sesudah. Untuk KW-04 via UI, jalankan UAT setelah pukul 19.00 WIB, atau pakai VM dengan jam dimajukan (tidak disarankan di mesin kerja).
- Verifikasi UI: halaman lacak (status + alasan + deadline), daftar admin (tab Dibatalkan, filter, status count), dan tidak ada status pembayaran `Kedaluwarsa`.

### Klaster B — Berkas privat hilang/rusak (AD-06-N, AD-16-N)

1. Baseline: admin membuka detail pesanan dengan referensi/bukti → tautan tampil dan berkas terbuka (inline JPG/PNG/PDF).
2. Hapus berkas fisik di storage uji → klik tautan. **Expected TC:** pesan "referensi/berkas tidak tersedia". **Saat ini:** tautan tetap ada dan halaman error (404; laporan menyebut 403).
3. Rusak berkas (rename TXT → JPG / potong isi) → expected pesan jelas, bukan gambar rusak.
4. Path DB tidak aman (`../../.env`) → harus 404, bukan 500 atau kebocoran.
5. Pembeli lain / non-admin mengakses URL → 403/404 sesuai otorisasi.
6. Bukti bayar: ID pembayaran tidak cocok dengan pesanan → 404; admin nonaktif → 403.

Bukti: screenshot tautan tetap tampil, HTTP status, potongan log, query path DB.

### Klaster C — Tautan pengiriman (PB-29-N, AD-31, AD-32)

Admin membuka pesanan `Diproses` (delivery) → isi tautan → kirim.

| Input | Expected |
|---|---|
| Kosong | Ditolak |
| `abc` | Ditolak |
| `http://shopee.co.id/x` | **Ditolak** (minta https) → saat ini diterima |
| `https://s.shopee.co.id/x` | Diterima, status Dikirim |
| `https://` (tanpa host) | Ditolak |
| `javascript://…` / `data:text/html,…` | Ditolak |
| 255 karakter | Diterima |
| 319 karakter | **Diterima** (keputusan: tanpa batas panjang) |
| 3.000 karakter | Diterima |
| ±60.000 karakter | Diterima selama masih dalam kapasitas kolom `TEXT` MySQL |
| Pick-up order | Tautan diabaikan |

Catatan teknis: kolom `tautan_pengiriman` sudah `TEXT` sejak migrasi `2026_12_12`. `TEXT` berbatas 65.535 byte; jika ingin benar-benar tanpa batas, pertimbangkan `MEDIUMTEXT`, atau minimal tambahkan validasi yang memberi pesan ramah saat melebihi kapasitas DB (bukan HTTP 500). Uji di MySQL (mode strict) untuk membuktikan tidak ada truncation/error.

Tambahan: pembeli melihat tautan di halaman lacak setelah Dikirim; tautan non-http(s) tidak boleh dirender sebagai link aktif.

### Klaster D — Keranjang (PB-36, PB-37)

**PB-36 (klik ganda):** buka detail produk → panel kustomisasi → klik CTA "Tambahkan ke keranjang" 2× cepat. Variasi: double click mouse, dua tap mobile, Enter 2×, CPU throttle 6× + Slow 3G. Periksa jumlah baris `keranjang_item` di DB, badge navbar, dan isi halaman keranjang. Expected: 1 baris. Saat ini: 2 baris (tombol tidak dinonaktifkan saat submit dan tidak ada idempotency server).

**PB-37 (gagal simpan):** DevTools → Offline → klik CTA. Expected: pesan error terlihat dan pembeli bisa mencoba lagi. Variasi: server 500, timeout, navigasi ditinggalkan saat request. Setelah online, retry harus berhasil dan hanya membuat 1 baris. Saat ini error ditelan di `katalog.tsx` (`catch { return; }`) sehingga tidak ada pesan.

### Klaster E — Pencarian admin (AD-04-P)

- Halaman **Kelola Toko**: cari nama lengkap/sebagian (case-insensitive), nomor pesanan (awalan/akhiran), dan nomor WA.
- Variasi WA: `62812…` (tersimpan), `0812…`, `+62 812-…`, dengan spasi/tanda hubung. Expected: hasil ditemukan dengan normalisasi digit.
- Negatif: query tidak ada, kosong, hanya spasi, karakter khusus `%`/`_`.
- Gabungkan dengan filter status dan pagination (parameter search harus bertahan).
- Ulangi di halaman **Daftar Pesanan** (filter server-side) untuk pesanan aktif dan selesai.
- Catatan: backend Kelola Toko sudah mencari `kontak_pembeli`, tetapi filter klien di `kelola-toko.tsx` hanya mencocokkan nama dan nomor pesanan → dugaan penyebab gagal.

### Klaster F — QRIS belum dikonfigurasi (PB-20-N)

1. Kosongkan path QRIS, `config:clear`, buka halaman pembayaran.
2. Expected (keputusan): tab QRIS **tampil nonaktif** (`aria-disabled`) dengan pesan "QRIS belum dikonfigurasi".
3. Pastikan tidak muncul gambar QR bawaan (fallback `/images/qris.png` di `lacak-pesanan.tsx`).
4. Kasus tambahan: semua metode kosong → pesan jelas, tanpa data palsu; path terisi tapi file hilang → pesan tidak tersedia; path valid → QR tampil.
5. Jangan pernah menampilkan nomor rekening/QRIS kosong atau dummy.
6. Catatan implementasi: saat ini `MetodePembayaranService` menyaring metode yang belum dikonfigurasi, sehingga frontend tidak menerima informasi QRIS sama sekali. Untuk membuat tab nonaktif, backend perlu mengirim status konfigurasi terpisah dari daftar metode siap pakai.

### Klaster G — Catatan custom (PB-10-N)

1. Checkout dengan custom design, isi catatan 10.026 karakter berisi `<script>alert(1)</script>` → submit.
2. Expected (keputusan): pesan validasi. Batas yang disepakati: **maksimum 1.000 karakter** setelah `trim` (rekomendasi QA; konsisten dengan `catatan_validasi`). Karakter diizinkan: Unicode printable, baris baru, dan tab; tolak null byte dan karakter kontrol lain.
3. Probe batas: 999 / 1.000 / 1.001 karakter → 1.001 harus ditolak.
4. Variasi: emoji/Unicode, baris baru, null byte, string panjang tanpa spasi.
5. Jika tersimpan: buka sebagai admin → pastikan `<script>` tampil sebagai teks (React escaping) dan **tidak tereksekusi**; periksa DOM. Jika ada eksekusi → eskalasi S1.
6. Implementasi yang diharapkan: server `['nullable', 'string', 'max:1000']` + rule karakter kontrol; UI `maxLength={1000}`, penghitung karakter, dan pesan error inline.
7. Temuan sampingan: `catatan_item` (keranjang/item pesanan) juga belum punya batas; sebaiknya diselaraskan.

### Klaster H — Halaman error storefront (PB-01-N)

1. Muat penuh halaman utama saat server dihentikan → expected pesan "website sedang bermasalah" + tombol coba lagi; saat ini halaman error browser/Laravel.
2. Navigasi Inertia (klik link) saat server mati → apakah ada modal error Inertia?
3. HTTP 500 dengan `APP_DEBUG=false` (via Local Overrides/proxy) → expected pesan ramah, bukan stack trace.
4. Offline reload → pesan ramah.
5. Klik "coba lagi" setelah server hidup → halaman pulih.

---

## 7. Keputusan yang Sudah Disepakati

> Acuan keputusan produk: `docs/Pacotta project_Notion.html` (utama). SKPL hanya referensi pendukung.

| # | Item | Keputusan |
|---|---|---|
| 1 | AD-32 | Tautan pengiriman **tidak memiliki batasan panjang**. TC lama (tolak >255) obsolete; expected baru: diterima utuh. |
| 2 | PB-10-N | Batas catatan custom: **1.000 karakter** (rekomendasi QA), Unicode printable + newline + tab; tolak karakter kontrol. |
| 3 | PB-20-N | QRIS kosong → tab **nonaktif** dengan pesan "QRIS belum dikonfigurasi", tanpa gambar QR. |
| 4 | KW-11 | Status `Dibuat` **boleh** dibatalkan otomatis. SKPL BR-17 ("Dibuat ... tidak dibatalkan otomatis") perlu direvisi agar tidak ambigu. |
| 5 | Lingkungan | Eksekusi pada **MySQL lokal**, database uji `pacotta_qa`. |

### Sisa catatan yang perlu perhatian saat eksekusi

- AD-13-N: uji khusus tepat 19:00:00 untuk "Setujui" (SKPL: ditolak; kode saat ini memakai pembandingan `>`).
- KW-04: jadwalkan UAT setelah pukul 19.00 WIB agar bisa diuji lewat UI tanpa memajukan jam mesin.
- AD-06-N/AD-16-N: endpoint memang sengaja 404 (sudah diuji PHPUnit); yang dinilai adalah pesan ramah di UI.
- PB-36: tetapkan perilaku duplikat yang benar (1 baris dengan quantity bertambah, atau ditolak).

---

## 8. Entry & Exit Criteria

**Entry:**
- Commit dibekukan dan dicatat; aplikasi berjalan; DB uji terisi.
- Akun, data pesanan, dan berkas uji siap; storage dapat ditulis.
- Scheduler dapat dijalankan manual; config QRIS dapat diubah.
- Baseline PHPUnit subset relevan dijalankan dan hasilnya dicatat.

**Exit:**
- 19/19 item dieksekusi dengan status Lulus / Gagal / Blocked (Blocked wajib beralasan).
- Seluruh item prioritas High: Lulus atau defect diterima product owner.
- Tidak ada defect S1 terbuka.
- Setiap Gagal memiliki laporan defect + bukti + langkah reproduksi, dan sudah ditriase.
- Matriks ketertelusuran diperbarui dan rencana ditandatangani (sign-off).

---

## 9. Jadwal & Estimasi (3 hari kerja)

| Hari | Aktivitas | Estimasi |
|---|---|---|
| 1 | Persiapan lingkungan, data uji, baseline PHPUnit; Klaster A (deadline backend + scheduler) | 8 jam |
| 2 | Klaster A (UI/KW-04 setelah 19.00), Klaster B, Klaster C | 8 jam |
| 3 | Klaster D–H, triase defect, retest, penyusunan laporan | 8 jam |

---

## 10. Manajemen Defect

| Severity | Definisi | Contoh |
|---|---|---|
| S1 Kritis | Kehilangan data, kebocoran berkas privat, XSS aktif, pesanan disetujui setelah batas | Catatan custom mengeksekusi script |
| S2 Mayor | Fungsi inti gagal tanpa workaround | Bukti bayar tidak dapat dilihat; keranjang ganda; http diterima |
| S3 Minor | Fungsi bisa dipakai tetapi ada perilaku salah/pesan hilang | Pencarian WA gagal; QRIS fallback; pesan error tidak muncul |
| S4 Kosmetik | Tampilan/teks | — |

Format laporan:
`DEF-xx | TC-ID | Judul | Severity | Lingkungan/commit | Prasyarat | Langkah | Actual | Expected | Bukti (SS/video/HAR/log) | Dugaan lokasi kode`

Aturan: defect S1/S2 langsung dilaporkan ke developer; S3 dikumpulkan lalu ditriase harian.

---

## 11. Deliverable

1. Dokumen rencana ini (final).
2. Matriks ketertelusuran terisi status akhir + bukti per item.
3. Laporan pengujian (ringkasan pass/fail, defect, risiko).
4. Log defect terpusat dengan tautan bukti.
5. Rekomendasi perbaikan dan kebutuhan requirement yang masih terbuka.

---

## 12. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Pengujian bergantung waktu | Hasil tidak stabil | Batas detik presisi via PHPUnit; manual pakai jendela ±menit dengan manipulasi DB |
| Beda SQLite (test) vs MySQL (UAT) | Panjang kolom, LIKE case-sensitivity berbeda | Jalankan semua kasus batas di MySQL UAT |
| Laporan dibuat dari commit lama | Temuan sudah tidak relevan | Reproduksi dulu di HEAD; tandai "tidak tereproduksi" dengan bukti |
| Scheduler bersamaan dengan aksi admin | Race condition | Uji buka halaman + validasi bersamaan; ulangi 2× untuk idempotensi |
| State browser/Inertia tersisa | False negative | Hard reload dan reset sesi antar kasus |
| Playwright tidak tersedia di repo | Tidak ada regression otomatis | Manual sebagai utama; tambah Playwright di fase terpisah bila diminta |

---

## 13. Lampiran — Checklist Eksekusi

| ID | Status | Severity defect | Bukti | Catatan |
|---|---|---|---|---|
| PB-01-N | ☐ | | | |
| PB-10-N | ☐ | | | |
| PB-20-N | ☐ | | | |
| PB-26-P | ☐ | | | |
| PB-26-N | ☐ | | | |
| PB-29-N | ☐ | | | |
| PB-36 | ☐ | | | |
| PB-37 | ☐ | | | |
| AD-04-P | ☐ | | | |
| AD-06-N | ☐ | | | |
| AD-13-N | ☐ | | | |
| AD-16-N | ☐ | | | |
| AD-26-P | ☐ | | | |
| AD-26-N | ☐ | | | |
| AD-31 | ☐ | | | |
| AD-32 | ☐ | | | |
| KW-04 | ☐ | | | |
| KW-10 | ☐ | | | |
| KW-11 | ☐ | | | |
