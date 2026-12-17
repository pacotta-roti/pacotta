# Pacotta — Order Lifecycle & Tracking Guide for OpenCode

> **Tujuan:** menjadi panduan domain dan implementasi bagi OpenCode untuk mengerjakan lifecycle pesanan dari `Dibuat` sampai `Selesai`, termasuk pembeli pada halaman **Lacak Pesanan** dan admin pada halaman **Kelola Toko** serta **Daftar Pesanan**.
>
> **Versi panduan:** 2.0 — diselaraskan dengan koreksi Figma dan keputusan pengguna sampai 8 Desember 2026.
>
> **Aturan paling penting:** status progres pesanan dan status validasi pembayaran adalah dua hal berbeda. Validasi pembayaran dilakukan ketika pesanan berstatus `Diterima`. Ketika admin menerima bukti, pembayaran berubah menjadi `Valid` dan pesanan langsung berubah menjadi `Diproses` dalam **satu aksi**. Tidak ada tombol atau transisi “Mulai Produksi” yang terpisah.

---

## 1. Instruksi utama untuk OpenCode

Sebelum membuat perubahan:

1. Baca seluruh guide ini dan halaman Notion **Pacotta Project**: Pacotta project_Notion.html.
2. Periksa repository aktual: <https://github.com/pacotta-roti/pacotta>. Verifikasi branch aktif, working tree, route, migration, model, controller, Form Request, middleware, React pages/components, TypeScript types, tests, command, scheduler, dan konfigurasi deployment. Snapshot repository di guide ini hanya petunjuk audit awal.
3. Periksa desain Figma dan SKPL yang tersedia. Figma menjadi acuan tampilan/interaksi; keputusan bisnis eksplisit terbaru dalam guide/Notion mengesampingkan dokumen lama yang bertentangan.
4. Sebelum mengedit, buat tabel **aturan → implementasi saat ini → gap → perubahan yang diperlukan**. Identifikasi route dan controller yang sudah ada agar tidak membuat implementasi duplikat.
5. Rencanakan implementasi terlebih dahulu. Setelah rencana jelas, kerjakan secara bertahap dan tambahkan automated tests.
6. Laporkan konflik dan asumsi secara eksplisit. Jangan membuat keputusan bisnis sendiri untuk hal yang belum dikonfirmasi.

### Batasan repository

- Repository: `pacotta-roti/pacotta`.
- Branch backend/order yang terakhir dibahas: `bima/feature/be-pesanan`. Branch aktif wajib diperiksa ulang.
- **Jangan mengubah atau menargetkan branch `main`.**
- Jangan commit, push, merge, atau membuat PR kecuali operator secara eksplisit meminta tindakan tersebut.
- Hindari refactor luas yang tidak diperlukan untuk lifecycle ini.
- Pertahankan pola arsitektur dan naming repository apabila tidak bertentangan dengan aturan bisnis.

### Hierarki sumber kebenaran

| Sumber                                                                    | Acuan                                                                         |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Keputusan terbaru yang eksplisit dari pengguna dan Notion Pacotta Project | Aturan bisnis dan keputusan final                                             |
| Repository aktif                                                          | Kondisi teknis yang benar-benar ada: schema, code, route, test                |
| Figma                                                                     | Tampilan, label, tombol, modal, dan detail interaksi                          |
| SKPL                                                                      | Kebutuhan awal selama tidak bertentangan dengan koreksi terbaru               |
| Asumsi agent                                                              | Bukan aturan; tandai sebagai usulan dan minta keputusan bila berdampak bisnis |

---

## 2. Konteks aplikasi dan batas fitur

Pacotta adalah aplikasi pemesanan kue. Satu pesanan (`Pesanan`) dapat berisi beberapa baris kue (`ItemPesanan`). Additional item dan Custom Character/Design diterapkan pada **setiap baris kue**, bukan satu kali untuk seluruh pesanan.

Stack yang terakhir teridentifikasi: Laravel 13, React 19, Inertia.js 3, TypeScript, Tailwind CSS 4, MySQL/Eloquent. Verifikasi versi aktual melalui `composer.json` dan `package.json`.

### Aktor dan halaman

| Aktor   | Halaman           | Tanggung jawab                                                                                                                                        |
| ------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pembeli | Lacak Pesanan     | Melihat pesanan sendiri, status progres, status pembayaran, detail tagihan, upload bukti atau upload ulang saat diizinkan, dan pembatalan terbatas    |
| Admin   | Kelola Toko       | Memeriksa pesanan baru berstatus `Dibuat`, menentukan harga custom dan ongkir, menerima atau menolak pesanan                                          |
| Admin   | Daftar Pesanan    | Menangani bukti pembayaran, memulai proses/produksi sekaligus menerima pembayaran valid, mengirim/menyiapkan pengambilan, dan menyelesaikan pesanan   |
| Sistem  | Scheduler/command | Membatalkan pesanan yang melewati deadline sesuai aturan dan tanpa membatalkan bukti yang sudah diajukan tepat waktu serta masih menunggu pemeriksaan |

Gunakan `nomor_pesanan` sebagai identifier publik yang terlihat oleh pembeli dan digunakan pada template WhatsApp. Jangan menampilkan primary key database sebagai nomor pesanan.

---

## 3. Model status: dua lifecycle yang terpisah

**Jangan mencampur status pesanan dengan status pembayaran.** Halaman Figma memiliki lima status progres utama. Status pembayaran hanya menjelaskan hasil pemeriksaan bukti ketika pesanan berada pada tahap `Diterima`.

### 3.1 Lima status progres pesanan menurut Figma

Urutan normal pada timeline pembeli:

1. `Dibuat`
2. `Diterima`
3. `Diproses`
4. `Dikirim` atau `Diambil`
5. `Selesai`

Arti masing-masing:

| `pesanan.status` | Makna                                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------- |
| `Dibuat`         | Order berhasil dibuat dan menunggu review admin                                                                     |
| `Diterima`       | Admin menyetujui pesanan dan menetapkan tagihan final. Tahap pembayaran berlangsung di sini                         |
| `Diproses`       | Bukti pembayaran sudah dinyatakan valid oleh admin; pesanan masuk ke proses produksi/persiapan                      |
| `Dikirim`        | Pesanan delivery sudah diserahkan ke proses pengiriman                                                              |
| `Diambil`        | Kue sudah siap diambil di toko. Label pembeli wajib **Siap Diambil**; status ini belum berarti kue telah diserahkan |
| `Selesai`        | Kue sudah benar-benar diterima/diserahkan kepada pembeli                                                            |

`Dikirim` dan `Diambil` merupakan cabang alternatif, dipilih berdasarkan `metode_pengambilan`:

- `delivery` → `Dikirim`.
- `pick_up` → `Diambil` (UI pembeli: **Siap Diambil**).

Jangan membuat status tambahan `Siap Diambil` di database. Itu hanya label UI untuk status `Diambil`.

### 3.2 Status pengecualian: ditolak dan dibatalkan

Keputusan sebelumnya menetapkan `Ditolak` dan `Dibatalkan` sebagai hasil terminal di luar lima tahap progres normal:

- `Ditolak`: admin menolak order ketika masih `Dibuat`; alasan penolakan wajib disimpan.
- `Dibatalkan`: order dibatalkan pembeli atau sistem karena melewati deadline.
- Keduanya bukan milestone pada timeline progres normal di Figma. Tampilkan sebagai kondisi akhir/pengecualian jika UI memerlukan.
- `dibatalkan_oleh` hanya boleh `Pembeli` atau `Sistem`. Jangan menambahkan aktor `Admin`.

Jangan menganggap penolakan bukti pembayaran sebagai `Ditolak`. Dalam flow terbaru, penolakan **bukti** hanya mengubah `pembayaran.status_validasi` menjadi `Tidak Valid`; `pesanan.status` tetap `Diterima`.

Jika Figma atau schema aktif menunjukkan bahwa `Ditolak`/`Dibatalkan` harus direpresentasikan dengan cara lain, laporkan konflik tersebut sebelum mengubah model data. Jangan diam-diam menghapus aturan pengecualian yang sudah dikonfirmasi sebelumnya.

### 3.3 Status pembayaran

Status pembayaran berlaku pada setiap record percobaan di tabel `pembayaran`:

| `pembayaran.status_validasi` | Makna                                                               |
| ---------------------------- | ------------------------------------------------------------------- |
| `Menunggu`                   | Pembeli sudah mengunggah bukti dan menunggu pemeriksaan admin       |
| `Tidak Valid`                | Admin menolak bukti tersebut                                        |
| `Valid`                      | Admin menerima bukti dan memastikan dana benar-benar telah diterima |

`Kedaluwarsa` **tidak digunakan** dalam business flow. Jika enum migration masih memuat `Kedaluwarsa`, jangan gunakan nilai tersebut. Jangan membuat migration penghapusan enum kecuali ada kebutuhan teknis yang telah diaudit dan disepakati.

### 3.4 State machine pesanan

| Status asal | Trigger/aktor                         | Status tujuan | Aturan                                                                                                        |
| ----------- | ------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------- |
| `Dibuat`    | Admin menyetujui                      | `Diterima`    | Harga custom lengkap, ongkir sesuai metode pengambilan, total final dihitung dan disimpan                     |
| `Dibuat`    | Admin menolak                         | `Ditolak`     | Alasan penolakan wajib                                                                                        |
| `Dibuat`    | Pembeli membatalkan                   | `Dibatalkan`  | Belum pernah ada bukti dan belum melewati deadline                                                            |
| `Dibuat`    | Sistem expiry                         | `Dibatalkan`  | Deadline terlewati                                                                                            |
| `Diterima`  | Admin menerima bukti pembayaran valid | `Diproses`    | Dalam aksi yang sama, pembayaran terbaru menjadi `Valid`; dana harus sudah diterima                           |
| `Diterima`  | Pembeli membatalkan                   | `Dibatalkan`  | Hanya jika belum pernah ada bukti dan belum melewati deadline                                                 |
| `Diterima`  | Sistem expiry                         | `Dibatalkan`  | Tidak ada bukti yang diajukan tepat waktu; pengecualian untuk bukti tepat waktu yang sedang menunggu validasi |
| `Diproses`  | Admin mengirim pesanan delivery       | `Dikirim`     | Simpan tautan tracking bila tersedia/dipersyaratkan UI                                                        |
| `Diproses`  | Admin menyiapkan pick-up              | `Diambil`     | Pembeli melihat label **Siap Diambil**                                                                        |
| `Dikirim`   | Handover/diterima pembeli             | `Selesai`     | Hanya setelah serah terima aktual                                                                             |
| `Diambil`   | Kue diserahkan kepada pembeli         | `Selesai`     | Hanya setelah serah terima aktual                                                                             |

Tidak ada transisi order ke `Menunggu Validasi`, `Bukti Tidak Valid`, atau `Dibayar` pada model Figma terbaru. Ketiganya adalah konsep yang direpresentasikan melalui status pembayaran, bukan `pesanan.status`.

### 3.5 State machine pembayaran dan hubungan ke pesanan

**Inilah aturan inti yang wajib diimplementasikan persis.** Semua perubahan validasi pembayaran terjadi saat `pesanan.status = Diterima`.

| Kejadian                                       | Record pembayaran                                          | Status pesanan                                               |
| ---------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------ |
| Belum ada bukti                                | Belum ada attempt                                          | `Diterima`                                                   |
| Pembeli upload bukti pertama                   | Buat attempt baru `Menunggu`                               | Tetap `Diterima`                                             |
| Admin menolak bukti                            | Attempt itu menjadi `Tidak Valid`                          | Tetap `Diterima`                                             |
| Pembeli upload ulang                           | Buat attempt baru `Menunggu`; jangan mengubah attempt lama | Tetap `Diterima`                                             |
| Admin menerima bukti dan memastikan dana masuk | Attempt terbaru menjadi `Valid`                            | **Langsung berubah menjadi `Diproses` dalam aksi yang sama** |

Konsekuensi penting:

- Pesanan tidak pernah berpindah ke status order `Menunggu Validasi` atau `Bukti Tidak Valid`.
- Penolakan attempt tidak memindahkan pesanan dari `Diterima`.
- Percobaan upload ulang adalah record `pembayaran` baru. Jangan menimpa record attempt sebelumnya.
- Tidak ada langkah atau tombol terpisah **“Mulai Produksi”** setelah pembayaran valid.
- Satu aksi admin **“Terima bukti”** harus melakukan dua hal atomik: validasi pembayaran menjadi `Valid` dan order berubah dari `Diterima` menjadi `Diproses`.
- Setelah aksi tersebut berhasil, tombol/aksi admin berikutnya berubah menjadi **“Kirim pesanan”**.
- Tombol **“Kirim pesanan”** melanjutkan fulfillment sesuai metode pengambilan: delivery → `Dikirim`; pick-up → `Diambil` (label pembeli `Siap Diambil`). Pastikan behavior dan copy tombol persis mengikuti Figma.

### 3.6 Ilustrasi alur singkat

```mermaid
flowchart TD
    A[Pesanan: Dibuat] -->|Admin setujui| B[Pesanan: Diterima]
    B -->|Pembeli upload bukti| C[Pembayaran: Menunggu<br/>Pesanan tetap Diterima]
    C -->|Admin tolak bukti| D[Pembayaran: Tidak Valid<br/>Pesanan tetap Diterima]
    D -->|Pembeli upload ulang| C
    C -->|Admin terima bukti + dana masuk| E[Pembayaran: Valid<br/>Pesanan langsung Diproses]
    E -->|Aksi admin: Kirim pesanan| F{Metode pengambilan}
    F -->|Delivery| G[Pesanan: Dikirim]
    F -->|Pick-up| H[Pesanan: Diambil<br/>Label: Siap Diambil]
    G -->|Diterima pembeli| I[Pesanan: Selesai]
    H -->|Diserahkan kepada pembeli| I
```

---

## 4. Deadline, tanggal, pembatalan, dan expiry

Semua aturan waktu bisnis menggunakan zona waktu `Asia/Jakarta`.

### 4.1 Tanggal pelaksanaan

- Minimum pemesanan adalah H+1.
- Besok hanya dapat dipilih jika order dibuat **sebelum 19:00 WIB** pada hari ini.
- Pada atau setelah 19:00 WIB, tanggal paling awal yang dapat dipilih adalah lusa.
- Hanya ada `tanggal_pelaksanaan` bertipe date-only. Tidak ada `jam_pelaksanaan`.

### 4.2 Deadline pembayaran

- `batas_pembayaran_pada` adalah H-1 pukul `19:00:00 WIB`.
- Tepat pukul `19:00:00` masih diperbolehkan; lewat deadline berarti waktu sekarang **lebih besar** daripada deadline.
- Deadline dihitung dan disimpan pada saat order dibuat. Jangan menghitung ulang dari tanggal saat admin membuka order.
- Order `Dibuat` yang tidak ditindaklanjuti admin tetap harus dibatalkan otomatis ketika deadline terlewati.
- Order `Diterima` yang belum mengajukan bukti tepat waktu dapat dibatalkan sistem ketika deadline terlewati.
- Jika attempt bukti sudah diajukan tepat waktu dan masih `Menunggu`, jangan otomatis membatalkan order hanya karena admin terlambat memeriksa.
- Jika attempt terakhir `Tidak Valid` dan deadline sudah lewat, pembeli tidak boleh upload ulang; order mengikuti aturan pembatalan sistem. Bila attempt ditolak oleh admin setelah deadline, cegah retry dan selesaikan expiry sesuai aturan yang sama.

### 4.3 Pembatalan oleh pembeli

Pembeli hanya dapat membatalkan jika seluruh syarat berikut terpenuhi:

1. `pesanan.status` adalah `Dibuat` atau `Diterima`.
2. Belum pernah ada bukti pembayaran yang diunggah pada pesanan tersebut (bukan hanya tidak ada attempt yang masih menunggu).
3. Waktu saat ini belum melewati `batas_pembayaran_pada`.

Pembeli tidak dapat membatalkan sendiri setelah pernah upload bukti, termasuk ketika attempt berstatus `Tidak Valid`, atau setelah pesanan menjadi `Diproses`. Jangan hanya menyembunyikan tombol; backend harus menolak request yang tidak memenuhi syarat.

### 4.4 Konvensi timestamp

- Timestamp disimpan UTC; konversi ke `Asia/Jakarta` hanya untuk kalkulasi business rules dan tampilan.
- `tanggal_pelaksanaan` adalah date-only.
- Jangan melakukan konversi massal data lama tanpa mengaudit apakah nilainya sudah UTC atau WIB.
- Uji boundary pada `18:59:59`, `19:00:00`, dan `19:00:01` WIB.
- Scheduler expiry harus idempotent, concurrency-safe, dan tidak menambahkan history ganda.

---

## 5. Aturan harga, snapshot, dan custom

### 5.1 Snapshot menu

- Saat order dibuat, simpan snapshot nama menu dan harga satuan di `ItemPesanan`.
- Subtotal menu = `harga_satuan_snapshot × ItemPesanan.jumlah`.
- Perubahan harga menu berikutnya tidak boleh mengubah histori order.

### 5.2 Additional item

Master additional yang dibahas:

- `LILIN`
- `PISAU_KUE`
- `KARTU_UCAPAN`
- `PAPER_BAG`

Aturan:

- Additional dipilih per baris kue menggunakan checkbox; UI tidak menyediakan quantity control.
- Satu checkbox berarti satu unit additional untuk **setiap kue** dalam baris itu.
- Contoh: jumlah kue 3 dan pembeli mencentang `LILIN` → jumlah pivot additional adalah 3.
- Backend menentukan `item_pesanan_additional_item.jumlah = item_pesanan.jumlah`; jangan mempercayai quantity dari browser.
- Simpan snapshot nama dan harga satuan additional.
- Biaya additional = `harga_satuan_snapshot × jumlah_pivot`. Jangan kalikan dengan jumlah kue lagi jika jumlah pivot sudah menyimpan jumlah total unit.
- Additional harus aktif dan terhubung dengan menu terpilih melalui `menu_additional_item`.
- Keempat additional wajib terhubung dan tersedia untuk setiap menu; `additional_item.aktif` tetap menentukan apakah item boleh dipilih. Tidak ada pembatasan per paket atau per kategori menu.

### 5.3 Custom Character / Design

- Label UI: **Custom Character atau Design (opsional)** dengan checkbox.
- Checkbox tidak aktif → jangan membuat record `CustomKarakter`.
- Checkbox aktif → foto referensi wajib diunggah; catatan/deskripsi opsional.
- Custom berlaku per baris kue.
- Harga custom **digabung ke `pesanan.biaya_tambahan`**: admin memasukkan satu total manual (custom + permintaan tambahan) pada popup konfirmasi.
- Saat konfirmasi, `CustomKarakter.harga_final` diisi `0` dan `admin_id`/`ditetapkan_pada` diisi sebagai tanda sudah ditinjau; `0` di sini berarti tidak ada tagihan custom terpisah, bukan klaim bahwa custom gratis.
- `harga_final = NULL` hanya berarti belum ditinjau dan tidak lagi menjadi jalur utama approval karena harga custom diisi lewat biaya tambahan.
- Admin menetapkan total setelah diskusi dengan pembeli melalui WhatsApp. Nilai tambahan, `admin_id`, dan `ditetapkan_pada` hanya ditetapkan oleh backend admin yang terotorisasi.
- Foto referensi disimpan di private storage. Validasi MIME/ukuran dan buat path di server; jangan menerima arbitrary path dari browser.

### 5.4 Formula tagihan final

Saat admin mengonfirmasi pesanan pada `Dibuat → Diterima`, hitung tagihan final dari database:

```text
subtotal_menu = Σ(item.harga_satuan_snapshot × item.jumlah)
subtotal_additional = Σ(additional.harga_satuan_snapshot × additional.jumlah)
biaya_pengiriman = biaya admin untuk delivery; wajib 0 untuk pick_up
biaya_tambahan = total manual admin untuk custom + permintaan tambahan

total_final = subtotal_menu + subtotal_additional + biaya_pengiriman + biaya_tambahan
```

Additional dihitung memakai jumlah pivot yang telah diturunkan dari jumlah kue. Harga custom tidak lagi dihitung terpisah karena sudah termasuk `biaya_tambahan`.

### 5.5 PENDING CONFIRMATION — `pesanan.total_harga` saat status `Dibuat`

Rekomendasi yang pernah dibahas: nilai awal `total_harga` pada `Dibuat` berisi subtotal menu + additional, tanpa custom yang belum ditetapkan dan tanpa ongkir yang belum ditetapkan. Admin menghitung dan menyimpan nilai tagihan final saat menerima pesanan.

Namun, rekomendasi ini **belum dikonfirmasi secara eksplisit oleh pengguna**. OpenCode wajib:

- memeriksa perilaku aktual branch dan label nominal pada Figma;
- tidak mengubah makna `total_harga` atau menampilkan nilai sementara seolah-olah tagihan final;
- tidak mengubah formula awal tanpa keputusan eksplisit;
- jika perlu, pisahkan DTO/label subtotal sementara dan total final setelah keputusan dikonfirmasi.

---

## 6. Pembayaran manual dan payment attempts

### 6.1 Metode pembayaran

- Pembayaran baseline manual, tanpa payment gateway.
- Hanya ada dua pilihan: `QRIS` dan `BCA_TRANSFER`; keduanya selalu aktif.
- Tidak ada tabel/model/seeder `payment_method_settings`.
- `pembayaran.metode_bayar` menyimpan salah satu nilai tersebut.
- Gambar QRIS statis disimpan di `public`.
- Detail rekening BCA berasal dari environment melalui Laravel config. Jangan memanggil `env()` langsung dari controller, hardcode nomor rekening, atau mengekspos semua environment kepada frontend.
- Pembeli memilih metode dan mengunggah bukti. Pembeli **tidak mengisi nominal pembayaran** dan tidak memasukkan referensi transaksi.
- Admin mencocokkan bukti terhadap tagihan final dan memastikan dana benar-benar masuk sebelum menyatakan pembayaran valid.
- Baseline tidak mensyaratkan admin mengisi nominal aktual pembayaran.
- `referensi_transaksi` tidak digunakan. Jika kolom existing masih ada, biarkan nullable dan jangan jadikan wajib atau hapus tanpa audit/keputusan baru.
- Kolom `nominal_pembayaran` yang mungkin masih ada di schema bukan input wajib buyer.

### 6.2 Setiap upload adalah percobaan pembayaran baru

Satu pesanan dapat mempunyai beberapa record `pembayaran` yang merepresentasikan beberapa percobaan upload:

| Attempt | `status_validasi` | Keterangan                                                      |
| ------- | ----------------- | --------------------------------------------------------------- |
| 1       | `Tidak Valid`     | Admin menolak bukti pertama                                     |
| 2       | `Tidak Valid`     | Admin menolak bukti kedua                                       |
| 3       | `Valid`           | Bukti ketiga valid dan dana diterima; order langsung `Diproses` |

Aturan:

- Jangan mengubah attempt lama `Tidak Valid` menjadi `Menunggu`.
- Upload ulang harus membuat record baru dengan `diunggah_pada` baru.
- Validasi harus dilakukan terhadap attempt terbaru yang masih `Menunggu`.
- Setelah ada attempt `Valid` dan order menjadi `Diproses`, upload bukti baru tidak boleh dilakukan.
- Riwayat pembayaran bisa dibentuk dari seluruh attempt order; jangan hanya mengirim attempt terbaru jika admin membutuhkan audit.

### 6.3 Timestamp pembayaran

| Field                           | Makna                                                            |
| ------------------------------- | ---------------------------------------------------------------- |
| `pesanan.konfirmasi_bayar_pada` | Waktu pertama kali pembeli mengajukan bukti untuk order tersebut |
| `pembayaran.diunggah_pada`      | Waktu setiap attempt upload                                      |
| `pembayaran.divalidasi_pada`    | Waktu admin menyelesaikan validasi attempt                       |
| `pesanan.dibayar_pada`          | Waktu admin menyatakan pembayaran valid                          |

`konfirmasi_bayar_pada` hanya diisi pada upload pertama dan tidak ditimpa oleh upload ulang.

### 6.4 Transaksi atomik saat admin menerima bukti

Satu tombol/aksi **Terima bukti** harus menjalankan seluruh perubahan berikut dalam **satu database transaction**:

1. Lock pesanan dan payment attempt terbaru.
2. Pastikan `pesanan.status = Diterima`.
3. Pastikan attempt yang diperiksa adalah attempt terbaru dan `status_validasi = Menunggu`.
4. Verifikasi nominal pada bukti sesuai tagihan final dan dana benar-benar telah diterima secara independen.
5. Set attempt `status_validasi = Valid`, isi `divalidasi_pada`, `admin_id`, dan field audit terkait.
6. Set `pesanan.dibayar_pada`.
7. Ubah `pesanan.status` dari `Diterima` langsung menjadi `Diproses`.
8. Tambahkan satu record `riwayat_status_pesanan` (`Diterima → Diproses`) dengan aktor `Admin`.
9. Commit.

Jika satu langkah gagal, semua perubahan harus rollback. Jangan membuat update pembayaran `Valid` terpisah dari perubahan order menjadi `Diproses`.

### 6.5 Transaksi saat admin menolak bukti

Satu aksi **Tolak bukti**:

1. Lock pesanan dan attempt yang akan divalidasi.
2. Pastikan order masih `Diterima` dan attempt adalah attempt terbaru dengan status `Menunggu`.
3. Ubah attempt itu menjadi `Tidak Valid`, isi `divalidasi_pada`, `admin_id`, dan catatan alasan penolakan bila diminta UI.
4. **Jangan mengubah `pesanan.status`; tetap `Diterima`.**
5. Jangan membuat status history order palsu karena status pesanan tidak berubah. Audit hasilnya melalui record payment attempt.
6. Commit secara atomik.

### 6.6 Penyimpanan file bukti

Bukti pembayaran disimpan di private storage. Jangan mengembalikan path internal sebagai URL publik. Gunakan endpoint yang memeriksa otorisasi admin/pemilik order, atau mekanisme URL sementara yang sesuai dengan arsitektur aplikasi.

---

## 7. Detail alur per halaman

### 7.1 Pembeli — Lacak Pesanan

Halaman hanya menampilkan order milik user yang sedang login, terbaru lebih dulu, dan memungkinkan pemilihan order berdasarkan `nomor_pesanan` di antara order miliknya sendiri.

Konten yang perlu ditampilkan sesuai status dan Figma:

- nomor pesanan, tanggal dibuat, tanggal pelaksanaan;
- timeline progres lima tahap: `Dibuat → Diterima → Diproses → Dikirim/Siap Diambil → Selesai`;
- detail baris kue, jumlah, snapshot harga, catatan, additional, dan detail custom yang aman ditampilkan;
- tipe pengambilan, alamat untuk delivery, ongkir dan total sesuai tahap finalisasi;
- saat status `Diterima`: metode/instruksi pembayaran dan status attempt terbaru (`Menunggu`, `Tidak Valid`, atau `Valid` jika masih perlu ditampilkan);
- jika pembayaran `Tidak Valid`: catatan admin dan kontrol upload ulang selama deadline masih berlaku;
- jika pembayaran `Menunggu`: indikator sedang diperiksa, jangan menawarkan upload ulang kecuali Figma memang mendukung beberapa unggahan paralel (baseline: satu attempt menunggu di satu waktu);
- setelah pembayaran `Valid`, status order sudah `Diproses`; tidak perlu status order `Dibayar`;
- ketika status database `Diambil`, pembeli melihat **Siap Diambil**;
- ketika `Dikirim`, tampilkan tautan tracking pengiriman tersimpan jika valid/tersedia;
- alasan penolakan (`Ditolak`) atau pembatalan (`Dibatalkan`) yang aman diketahui pembeli.

Aksi pembeli:

- Upload bukti saat pesanan `Diterima`, belum kedaluwarsa, dan tidak ada payment attempt `Menunggu`/`Valid` yang menghalangi upload baru.
- Upload ulang setelah attempt sebelumnya `Tidak Valid`, selama masih dalam deadline.
- Batalkan hanya pada `Dibuat`/`Diterima`, sebelum bukti apa pun pernah diunggah, dan sebelum deadline.
- Tidak dapat mengubah nominal, total, status, timestamp, status validasi, aktor, atau keputusan admin.

Keamanan:

- Query server wajib membatasi `where pembeli_id = auth()->id()`.
- Nomor order atau primary key dari browser bukan bukti kepemilikan.
- Jangan mengirim data order pelanggan lain meski pembeli mencari nomor order lain.
- Foto custom dan bukti pembayaran tidak boleh terekspos melalui storage publik.
- Link diskusi WhatsApp harus menuju kontak resmi admin Pacotta, bukan nomor pembeli.

### 7.2 Admin — Kelola Toko

Menampilkan order `Dibuat` yang memerlukan review.

Admin perlu melihat identitas/kontak pembeli, nomor order, deadline, tanggal pelaksanaan, metode pengambilan, alamat delivery, detail menu, quantity, catatan, additional, foto/catatan custom, harga custom per kue, serta ongkir.

Aksi terima:

1. Periksa request dan kelayakan operasional.
2. Tetapkan harga custom per kue pada setiap baris yang memiliki Custom Character/Design.
3. Pastikan semua harga custom sudah ditetapkan; `0` hanya jika memang gratis.
4. Tetapkan ongkir hanya untuk delivery; `pick_up` wajib ongkir 0.
5. Hitung total final dari server.
6. Simpan total final, `admin_finalisasi_id`, `difinalisasi_pada`, status `Diterima`, dan status history secara atomik.

Aksi tolak:

- Alasan penolakan wajib.
- Ubah status order menjadi `Ditolak`, bukan `Dibatalkan`.
- Simpan actor `Admin` pada status history; jangan mengisi `dibatalkan_oleh`.

### 7.3 Admin — Daftar Pesanan

Menampilkan pesanan setelah keluar dari antrean `Dibuat`, dengan filter dan detail sesuai Figma.

Alur tombol/aksi yang wajib dipertahankan:

| Status order | Kondisi pembayaran               | Aksi admin berikutnya                                                  |
| ------------ | -------------------------------- | ---------------------------------------------------------------------- |
| `Diterima`   | Belum ada bukti                  | Menunggu pembeli upload bukti; tidak ada validasi yang dapat dilakukan |
| `Diterima`   | Attempt terbaru `Menunggu`       | Admin dapat **Terima bukti** atau **Tolak bukti**                      |
| `Diterima`   | Attempt terbaru `Tidak Valid`    | Menunggu pembeli upload ulang selama deadline masih berlaku            |
| `Diproses`   | Attempt pembayaran sudah `Valid` | Tombol berubah menjadi **Kirim pesanan**                               |
| `Dikirim`    | Delivery sedang berlangsung      | Kelola tracking/serah terima dan tandai `Selesai` ketika diterima      |
| `Diambil`    | Kue sudah siap diambil           | Tandai `Selesai` setelah diserahkan kepada pembeli                     |
| `Selesai`    | Terminal                         | Tidak ada aksi fulfillment lanjutan                                    |

Ketika admin menerima bukti, status `Diproses` dan perubahan tombol harus terjadi sebagai hasil response server yang sukses. Jangan optimistically menganggap pembayaran valid sebelum backend menyatakan transaksi berhasil.

Untuk aksi **Kirim pesanan**, target status didasarkan pada `metode_pengambilan`:

- `delivery` → `Dikirim` (dan simpan `tautan_pengiriman` bila diperlukan/tersedia).
- `pick_up` → `Diambil` (pembeli melihat label **Siap Diambil**).

Jangan mengubah `Diambil` menjadi `Selesai` otomatis. `Selesai` hanya setelah handover.

---

## 8. Status history, payment audit, dan konsistensi database

### 8.1 Riwayat status pesanan

`riwayat_status_pesanan` adalah audit trail append-only untuk perubahan **`pesanan.status`**. Simpan entry untuk initial `Dibuat` dan setiap transisi order yang benar-benar terjadi.

Jangan membuat status history order ketika bukti ditolak/diunggah ulang jika `pesanan.status` tetap `Diterima`. Percobaan tersebut sudah memiliki record audit tersendiri pada tabel `pembayaran`.

Field history minimal:

- `pesanan_id`;
- `status_lama` dan `status_baru`;
- `diubah_oleh` (`Pembeli`, `Admin`, atau `Sistem`);
- `pembeli_id`/`admin_id` yang relevan;
- `keterangan` jika ada;
- `diubah_pada`.

### 8.2 Aturan integritas

- Simpan update order + insert history dalam satu `DB::transaction()`.
- Admin menerima bukti: update attempt `Valid` + set paid timestamp + order `Diproses` + history order dalam satu transaksi.
- Admin menolak bukti: update attempt `Tidak Valid` dalam transaksi; order tetap `Diterima`.
- Upload bukti: create payment attempt baru + set timestamp konfirmasi pertama bila belum ada, dalam transaksi.
- Aksi sensitif harus memakai `lockForUpdate()`/locking sesuai database dan pola aplikasi.
- Validasi ulang status dan ownership di dalam transaksi, bukan hanya sebelum transaksi.
- Cegah duplicate submission dan double validation.
- Jangan menerima status, total, paid timestamp, actor, admin ID, pembeli ID, deadline, atau storage path tepercaya dari payload browser.
- Gunakan service/action terpusat untuk transition rules agar logika tidak tersebar di beberapa controller.

---

## 9. Repository snapshot audit — 8 Desember 2026

Berikut hanya catatan dari snapshot branch `bima/feature/be-pesanan` yang dibaca pada 8 Desember 2026. **Wajib verifikasi ulang** karena branch dapat berubah.

### 9.1 File yang diperiksa

- `routes/web.php`
- `app/Http/Controllers/PesananController.php`
- `app/Http/Controllers/Admin/KelolaTokoController.php`
- `app/Http/Controllers/Admin/DaftarPesananController.php`
- `resources/js/pages/lacak-pesanan.tsx`
- `resources/js/pages/admin/daftar-pesanan.tsx`
- `resources/js/components/ecommerce/OrderTimeline.tsx`
- migration `create_pesanan_table`
- migration `create_pembayaran_table`
- migration `create_riwayat_status_pesanan_table`
- `app/Models/Pesanan.php`
- `app/Models/Pembayaran.php`

### 9.2 Temuan snapshot yang harus di-audit

1. **Model status lama perlu disesuaikan dengan Figma terbaru.** Snapshot controller/DTO/UI sebelumnya memakai/mengharapkan order states `Menunggu Validasi`, `Bukti Tidak Valid`, dan `Dibayar`. Pada desain terbaru, status tersebut harus direpresentasikan pada `pembayaran.status_validasi`, bukan `pesanan.status`.
2. **Timeline React sudah berisi lima milestone utama**, tetapi perlu dipastikan label `Diambil` menjadi **Siap Diambil** dan tidak menggambarkan bahwa handover sudah terjadi.
3. **Route dan aksi admin tampak tidak sinkron.** `routes/web.php` snapshot mendeklarasikan POST `/admin/kelola-toko/{pesanan}/konfirmasi` dan `/tolak`, sementara snapshot UI `daftar-pesanan.tsx` memanggil path seperti `/admin/daftar-pesanan/{id}/setujui`, `/tolak`, `/ongkir`, dan `/custom-harga`. Audit semua files/route sebelum memutuskan kontrak final; jangan menambah duplikat tanpa kebutuhan.
4. **Endpoint pembayaran belum tampak pada route snapshot.** Tidak terlihat endpoint buyer upload/resubmit proof atau admin accept/reject proof. Periksa seluruh repository terlebih dahulu.
5. **Endpoint fulfillment belum tampak pada route snapshot.** Periksa implementasi `Kirim pesanan`, update tracking link, `Dikirim`/`Diambil`, dan `Selesai` sebelum menambahkan route baru.
6. **Harga custom per kue harus dikalikan quantity.** Snapshot `KelolaTokoController@konfirmasi` menambahkan `harga_final` custom sekali per item line; rumus yang benar adalah `harga_final × ItemPesanan.jumlah`.
7. **Konfirmasi admin berpotensi melakukan mutasi parsial.** Snapshot mengubah ongkir/harga custom sebelum seluruh validasi dan transaksi lengkap. Validasi, lock, mutasi harga, hitung total, perubahan status, dan history perlu dirancang atomik.
8. **Jangan membuat row custom tanpa permintaan custom yang valid.** Custom row hanya dibuat jika checkbox aktif dan foto referensi wajib telah diunggah. Snapshot yang membuat record dengan foto/catatan null perlu diaudit.
9. **Additional quantity berasal dari jumlah cake line.** Snapshot `PesananController@store` menggunakan `addData['jumlah'] ?? 1`; backend harus memaksa `jumlah = ItemPesanan.jumlah` sesuai keputusan terbaru, bukan memakai nilai client.
10. **Eligibility additional perlu dicek dari relasi.** Upload/store harus memastikan master aktif dan linked to selected menu lewat `menu_additional_item`; jangan hanya memeriksa `aktif` pada master.
11. **WhatsApp tracking perlu memakai kontak admin resmi.** Snapshot halaman tracking pernah memakai `order.customerPhone` sebagai tujuan link bantuan; itu nomor pembeli, bukan admin.
12. **Link tracking delivery perlu memakai field pesanan.** Snapshot buyer memakai placeholder `#lacak-pengiriman`; integrasikan ke `tautan_pengiriman` yang tersimpan dan valid.
13. **Data payment attempt harus diserialisasi sebagai riwayat.** Jangan hanya mengirim status tunggal jika admin perlu melihat beberapa percobaan upload.
14. **Expiry scheduler belum teridentifikasi pada entrypoint awal.** `routes/console.php` snapshot hanya mendefinisikan command `inspire`; audit commands, scheduler, cron deployment, dan queue sebelum menyimpulkan job belum ada atau menambah duplikat.
15. **Timestamp perlu konsisten UTC.** Beberapa controller snapshot menggunakan `now('Asia/Jakarta')` untuk timestamp database; keputusan project menetapkan penyimpanan UTC. Audit existing data dan ubah secara hati-hati tanpa konversi massal sebelum audit.
16. **Makna `total_harga` saat `Dibuat` masih pending confirmation.** Snapshot `PesananController@store` menghitung menu + additional. Rekomendasi tersebut belum dikonfirmasi eksplisit; jangan mengubah interpretasi nominal awal secara sepihak.
17. **Payment migration berisi kolom/enum yang tidak dipakai baseline.** `nominal_pembayaran`, `referensi_transaksi`, `Kedaluwarsa` tidak boleh digunakan sebagai field wajib hanya karena sudah ada di schema.
18. **Pertahankan `PesananController@lacak`.** Method tracking tersebut sudah ada pada snapshot. Jangan membuat controller/route tracking kedua tanpa alasan kuat.

### 9.3 Schema teknis yang pernah diperiksa

`pesanan` memuat antara lain `pesanan_id`, `pembeli_id`, `nomor_pesanan`, snapshot identitas pembeli, `metode_pengambilan`, `alamat_pengiriman`, `tanggal_pelaksanaan`, `biaya_pengiriman`, `tautan_pengiriman`, `total_harga`, `status` (string), `catatan_penolakan`, `batas_pembayaran_pada`, `konfirmasi_bayar_pada`, `dibatalkan_pada`, `dibatalkan_oleh`, `alasan_pembatalan`, `dibayar_pada`, `admin_finalisasi_id`, `difinalisasi_pada`, timestamps.

`pembayaran` memuat `pembayaran_id`, `pesanan_id`, `metode_bayar`, `file_bukti`, `status_validasi`, optional `nominal_pembayaran`, optional `referensi_transaksi`, `diunggah_pada`, `divalidasi_pada`, `catatan_validasi`, `admin_id`, `detail_pembayaran_snapshot`, timestamps. Pada migration snapshot `status_validasi` enum memuat `Menunggu`, `Valid`, `Tidak Valid`, `Kedaluwarsa`; nilai terakhir tidak digunakan.

`riwayat_status_pesanan` menyimpan transisi status pesanan dan aktor. Pembayaran yang ditolak/diunggah ulang tanpa mengubah status order dicatat lewat payment attempts, bukan fake order-status transition.

---

## 10. Security dan validasi wajib

- Buyer routes wajib autentikasi dan account-active middleware.
- Admin routes wajib autentikasi, account-active, dan admin-role middleware.
- Pembeli hanya dapat membaca atau mengubah order yang `pembeli_id`-nya sesuai user login.
- Setiap admin action memvalidasi role, order status, dan payment attempt status di backend.
- Gunakan private storage untuk bukti pembayaran dan foto custom; validasi MIME asli, ukuran, ekstensi, dan nama file.
- Jangan menerima arbitrary storage path dari browser.
- Jangan percaya total, harga, ongkir, quantity additional, status, actor, deadline, atau timestamp yang dikirim client.
- Escape/render catatan, alasan, dan teks buyer secara aman.
- Jangan mengekspos environment, internal storage path, data order pengguna lain, atau informasi rekening selain instruksi pembayaran yang memang perlu ditampilkan.
- Untuk nilai uang, gunakan decimal/integer money representation yang konsisten; jangan mengandalkan floating-point untuk perhitungan final.

---

## 11. Acceptance tests yang wajib

### 11.1 Order review dan pricing

- Order baru berstatus `Dibuat`; initial status history tercatat.
- Hanya order `Dibuat` masuk antrean review Kelola Toko.
- Admin dapat menerima order tanpa custom jika memang tidak ada custom request.
- Custom yang belum memiliki `harga_final` (`NULL`) memblokir approval.
- Custom dengan `harga_final = 0` dianggap eksplisit gratis.
- Harga custom dikalikan jumlah kue pada baris yang sesuai.
- Ongkir `pick_up` selalu 0.
- Checkbox additional menyimpan jumlah pivot setara quantity kue; quantity dari browser tidak dipercaya.
- Snapshot harga dan nama tidak berubah jika master menu/additional diedit.
- Penolakan order saat `Dibuat` menghasilkan `Ditolak`, dengan alasan wajib.

### 11.2 Payment attempts dan status pesanan

- Pembeli upload bukti pada order `Diterima` → attempt baru `Menunggu`; order tetap `Diterima`.
- Admin menolak attempt → attempt `Tidak Valid`; order tetap `Diterima`.
- Pembeli upload ulang → attempt baru `Menunggu`; attempt lama tetap `Tidak Valid`.
- Admin menerima attempt terbaru → payment `Valid` dan order `Diproses` pada satu transaksi.
- Tidak ada status order `Menunggu Validasi`, `Bukti Tidak Valid`, atau `Dibayar` pada flow baru.
- Setelah payment valid, button admin berubah menjadi **Kirim pesanan**.
- Payment `Kedaluwarsa` tidak digunakan.
- Satu order tidak dapat memiliki dua attempt `Menunggu` aktif secara tidak sengaja, kecuali desain eksplisit mengizinkan multi-upload paralel.
- Attempt yang bukan terbaru atau sudah diputuskan tidak dapat divalidasi ulang.
- Upload dan validasi ganda/race condition tidak menghasilkan data inkonsisten.

### 11.3 Deadline dan pembatalan

- H+1 tersedia sebelum 19:00 WIB; tepat/setelah 19:00 earliest date menjadi lusa.
- Deadline H-1 19:00 WIB dihitung dan disimpan saat order dibuat.
- 18:59:59 dan 19:00:00 masih dalam deadline; 19:00:01 sudah terlewati.
- Pembeli hanya dapat membatalkan status `Dibuat`/`Diterima`, sebelum pernah upload proof dan belum melewati deadline.
- Pembeli tidak dapat cancel setelah pernah upload bukti.
- `Dibuat` yang melewati deadline dibatalkan sistem.
- `Diterima` tanpa bukti tepat waktu dibatalkan sistem saat deadline.
- Bukti yang diunggah tepat waktu dan masih `Menunggu` tidak dibatalkan otomatis karena admin terlambat.
- Attempt `Tidak Valid` setelah deadline tidak dapat di-upload ulang; order mengikuti expiry rule.
- Expiry command/job idempotent dan tidak menggandakan riwayat.

### 11.4 Fulfillment dan tracking

- Setelah order `Diproses`, aksi admin berikutnya adalah **Kirim pesanan**.
- Untuk `delivery`, aksi tersebut mengubah status menjadi `Dikirim` dan menyimpan tracking link bila tersedia.
- Untuk `pick_up`, aksi tersebut mengubah status menjadi `Diambil`; UI pembeli menampilkan **Siap Diambil**.
- `Diambil` tidak berarti sudah diserahkan; `Selesai` hanya setelah handover.
- `Dikirim` menjadi `Selesai` hanya setelah buyer menerima pesanan.
- UI tidak mencampur status payment dengan progress timeline.
- Buyer hanya melihat order miliknya; status/payment information cocok dengan records di database.

### 11.5 Security, history, concurrency

- Non-admin tidak dapat mengakses admin endpoints.
- Buyer tidak dapat melihat/mengubah order pengguna lain meski mengetahui primary/public order ID.
- Bukti pembayaran dan foto custom terlindungi dari akses publik.
- Admin accept proof atomik: payment Valid + paid timestamp + order Diproses + status history.
- Admin reject proof hanya mengubah attempt pembayaran dan tidak membuat status order berubah.
- Semua perubahan status order memiliki satu history record yang benar.
- Dua admin request bersamaan tidak dapat melakukan validasi/transisi yang saling menimpa.

---

## 12. Urutan implementasi yang disarankan

1. **Audit repository dan Figma.** Konfirmasi route, status/type, model, migration, page, controller, API/requests, scheduler, dan test.
2. **Tetapkan domain transition rules.** Pastikan order hanya mengikuti lima milestone progres utama serta exceptional outcomes `Ditolak`/`Dibatalkan`; payment attempts punya status `Menunggu`/`Tidak Valid`/`Valid`.
3. **Perbaiki review dan final bill.** Harga custom per unit × quantity, ongkir delivery, validasi eligibility, transaction, dan order `Dibuat → Diterima` atau `Ditolak`.
4. **Implementasikan buyer upload/resubmit.** Buat payment attempt baru, validasi ownership/deadline, private storage, `konfirmasi_bayar_pada` pada upload pertama.
5. **Implementasikan admin payment validation.** Reject proof hanya mengubah payment attempt. Accept proof harus mengubah payment Valid dan order langsung `Diproses` dalam satu transaksi.
6. **Implementasikan fulfillment.** Setelah `Diproses`, action **Kirim pesanan** menghasilkan `Dikirim` atau `Diambil` sesuai metode; implementasikan handover ke `Selesai`.
7. **Implementasikan buyer tracking.** Timeline hanya status progres; panel payment ditampilkan ketika order `Diterima`; data hanya order milik buyer.
8. **Implementasikan expiry scheduler.** Lindungi timely pending payment attempt dan pastikan idempotency.
9. **Tambahkan integration/end-to-end tests.** Uji pickup dan delivery dari order dibuat hingga selesai.

---

## 13. Definition of Done

Fitur hanya dianggap selesai jika:

- alur `Dibuat → Diterima → Diproses → Dikirim/Diambil → Selesai` berjalan end-to-end;
- `Ditolak` dan `Dibatalkan` ditangani sebagai exceptional/terminal outcomes sesuai keputusan bisnis;
- payment attempts menggunakan `Menunggu`, `Tidak Valid`, dan `Valid`, tanpa memakai `Kedaluwarsa`;
- menolak bukti tidak mengubah order dari `Diterima`;
- menerima bukti mengubah pembayaran ke `Valid` dan order ke `Diproses` dalam satu aksi/transaksi;
- tombol admin setelah itu menjadi **Kirim pesanan**;
- buyer hanya melihat data sendiri dan label status benar;
- harga final benar, termasuk custom per kue dan additional per line;
- deadline tidak membatalkan proof yang diajukan tepat waktu dan masih menunggu admin;
- setiap perubahan order punya status history; setiap percobaan pembayaran tersimpan;
- file pribadi terlindungi; route/action UI cocok dengan route backend;
- test authorization, concurrency, cutoff, payment retry, fulfillment, dan handover lulus;
- branch `main` tidak berubah.

---

## 14. Output yang harus diberikan OpenCode

### Sebelum implementasi

1. Branch aktif dan status working tree.
2. Peta halaman, route, controller, model, migration, scheduler, dan tests yang sudah ada.
3. Tabel gap antara guide/Figma dan implementasi aktual.
4. Rencana file-by-file; jelaskan jika perlu migration dan mengapa.
5. Konfirmasi satu hal yang masih **PENDING CONFIRMATION**: makna `pesanan.total_harga` saat `Dibuat`.

### Setelah implementasi

1. Ringkasan perubahan per file.
2. Matriks transisi order dan payment yang benar-benar diterapkan.
3. Endpoint dan payload/response pembeli-admin.
4. Tests yang ditambahkan/dijalankan beserta hasilnya.
5. Gap tersisa, asumsi, keputusan yang masih menunggu konfirmasi, dan langkah manual operator.

**Prinsip akhir:** jangan mengubah status order untuk sekadar merepresentasikan status bukti pembayaran. Ketika order `Diterima`, bukti bisa `Menunggu`, `Tidak Valid`, atau `Valid`. Saat admin menerima bukti valid, order langsung menjadi `Diproses`; sesudah itu aksi berikutnya adalah **Kirim pesanan**. Pertahankan jejak audit dan jangan mengarang aturan bisnis.
