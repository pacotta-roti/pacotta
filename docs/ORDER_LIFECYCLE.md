# Pacotta — Implementation Guide: Order Lifecycle

## 1. Role dan objective

Bertindak sebagai **Senior Full-Stack Developer dan Software Architect** yang bertanggung jawab mengimplementasikan alur pesanan Pacotta dari pembeli membuat pesanan dengan status `Dibuat` hingga pesanan mencapai status akhir `Selesai`.

Lakukan implementasi secara end-to-end pada backend Laravel dan frontend React + Inertia.js.

Prioritaskan:

- Konsistensi data transaksi.
- Validasi business rules di backend.
- Keamanan akses pembeli dan admin.
- Atomic database transactions.
- Konsistensi status pesanan dan riwayatnya.
- Integrasi dengan komponen dan desain frontend yang sudah tersedia.
- Test coverage untuk seluruh alur dan kondisi tepi.

Jangan hanya membuat contoh kode atau dokumentasi. Audit repository, implementasikan perubahan, jalankan test, dan laporkan hasilnya.

---

## 2. Repository dan aturan branch

**Repository:** `https://github.com/pacotta-roti/pacotta`

**Branch kerja:** `bima/feature/be-lacak-pesanan`

Aturan wajib:

1. Pastikan seluruh pekerjaan dilakukan pada branch `bima/feature/be-lacak-pesanan`.
2. Jangan pernah mengubah, checkout, merge, atau melakukan commit ke branch `main`.
3. Jangan melakukan push atau membuat pull request tanpa instruksi eksplisit.
4. Jangan menimpa perubahan yang sudah ada di working tree.
5. Sebelum mengubah file, periksa implementasi dan konvensi yang sudah ada.
6. Hindari membuat file, class, migration, atau komponen duplikat apabila sudah tersedia implementasi yang bisa dikembangkan.

## 3. Technology stack

- Backend: Laravel 13, PHP.
- Frontend: React 19, TypeScript.
- Full-stack integration: Inertia.js 3.
- Styling: Tailwind CSS 4.
- Database: MySQL + Eloquent ORM.
- Authentication: gunakan sistem autentikasi yang sudah tersedia pada repository.

Pertahankan pola arsitektur dan konvensi penamaan proyek. Jangan memperkenalkan framework, library, atau dependency baru tanpa alasan teknis yang kuat.

---

## 4. Scope implementasi

Implementasikan tiga fase utama.

### A. Review pesanan

```text
Pembeli checkout
      |
      v
    DIBUAT
      |
      +------> DITERIMA
      |
      +------> DITOLAK
      |
      +------> DIBATALKAN
```

### B. Pembayaran

```text
DITERIMA
    |
    v
MENUNGGU VALIDASI
    |
    +------> BUKTI TIDAK VALID
    |                |
    |                +---- Pembeli upload ulang
    |                          |
    |                          v
    |                  MENUNGGU VALIDASI
    |
    +------> DIBAYAR
```

### C. Pemenuhan pesanan

```text
DIBAYAR
   |
   v
DIPROSES
   |
   +------> DIKIRIM ------+
   |                     |
   +------> DIAMBIL -----+
                         |
                         v
                       SELESAI
```

Pembatalan otomatis juga harus diimplementasikan untuk pesanan yang melewati deadline pembayaran.

**Batas scope:** dimulai dari pembeli membuat pesanan sampai pesanan berstatus `Selesai`. Jangan berhenti pada `Dibayar`.

---

## 5. Business rules yang wajib dipatuhi

### 5.1 Data pembeli

- Informasi pembeli utama diambil dari akun yang sedang login.
- Nomor WhatsApp menggunakan data akun.
- Jika UI menyediakan kolom pengganti WhatsApp, gunakan nilai pengganti tersebut.
- Jika kolom pengganti kosong, gunakan nomor WhatsApp dari akun.
- Pembeli hanya dapat melihat dan mengelola pesanan miliknya.
- Nomor pesanan bukan pengganti mekanisme autentikasi atau otorisasi.

### 5.2 Detail produk

- Satu pesanan dapat berisi beberapa menu.
- Setiap menu disimpan sebagai baris tersendiri pada `item_pesanan`.
- Jumlah kue disimpan per item pesanan.
- Additional item diterapkan pada tingkat masing-masing kue, bukan pada tingkat seluruh pesanan.
- Custom karakter juga diterapkan pada tingkat masing-masing kue.
- Simpan snapshot nama dan harga produk agar perubahan katalog tidak mengubah histori transaksi.

Additional item yang tersedia:

- `LILIN`
- `PISAU_KUE`
- `KARTU_UCAPAN`
- `PAPER_BAG`

Ketentuan eligibility:

- Sementara masih mengikuti aturan dari seeder

### 5.3 Custom karakter

- Foto referensi dan catatan disimpan untuk setiap item kue.
- Harga custom karakter ditentukan admin setelah berdiskusi dengan pembeli melalui WhatsApp.
- `harga_final = NULL` berarti harga belum ditetapkan.
- `harga_final = 0` berarti harga memang ditetapkan gratis.
- Admin tidak boleh menyetujui pesanan jika masih ada custom karakter yang belum memiliki harga final.
- File referensi harus divalidasi dan disimpan dengan mekanisme storage yang aman.

### 5.4 Tanggal pelaksanaan

- Gunakan hanya `tanggal_pelaksanaan`.
- Jangan menambahkan atau menggunakan `jam_pelaksanaan`.
- Minimum pemesanan adalah H+1.
- Besok hanya dapat dipilih jika waktu saat ini masih sebelum pukul 19.00 WIB.
- Jika waktu saat ini sudah pukul 19.00 WIB atau sesudahnya, tanggal paling awal adalah lusa.
- Validasi tanggal harus dilakukan di backend, bukan hanya frontend.

### 5.5 Deadline pembayaran

- Deadline pembayaran adalah H-1 pukul 19.00 WIB dari `tanggal_pelaksanaan`.
- Simpan deadline pada kolom `batas_pembayaran_pada` ketika pesanan dibuat.
- Jangan menghitung ulang deadline berdasarkan waktu admin membuka pesanan.
- Tepat pukul 19:00:00 WIB masih diperbolehkan.
- Setelah pukul 19:00:00 WIB, pembeli tidak boleh memulai pembayaran atau mengirim bukti pembayaran baru.
- Pesanan yang tetap berstatus `Dibuat` karena tidak ditindaklanjuti admin harus otomatis dibatalkan setelah deadline.
- Pesanan lain yang belum memiliki pembayaran/bukti yang diajukan sebelum deadline juga harus ditangani sesuai aturan kedaluwarsa.
- Jika pembeli sudah mengunggah bukti sebelum deadline dan masih menunggu validasi admin, jangan otomatis membatalkan hanya karena admin melakukan pemeriksaan setelah deadline. Gunakan timestamp pengajuan pembayaran sebagai dasar pemeriksaan. Pembayaran yang belum terbukti valid tetap memerlukan keputusan admin.

Semua perhitungan tanggal dan waktu harus konsisten menggunakan timezone `Asia/Jakarta`.

### 5.6 Metode pengambilan

Pembeli dapat memilih:

- Delivery.
- Pick-up.

Delivery membutuhkan informasi alamat dan biaya pengiriman sesuai UI/Figma.

Jangan mengarang nominal ongkir, aturan Shopee Instant, atau detail operasional yang belum tersedia. Audit desain UI dan implementasi yang sudah ada.

Gunakan nilai enum/string metode pengambilan yang benar-benar digunakan oleh database saat ini.

### 5.7 Pembayaran

- Metode pembayaran: QRIS dan transfer BCA.
- Validasi pembayaran dilakukan secara manual oleh admin.
- Tidak menggunakan payment gateway dalam scope ini.
- Informasi QRIS dikelola admin melalui mekanisme popup yang tersedia pada desain, kemudian disampaikan kepada pembeli.
- Jangan hardcode informasi rekening atau QRIS pada frontend.
- Untuk BCA, ikuti konfigurasi dan desain yang tersedia; jangan mengarang data rekening.
- Pembeli mengunggah bukti pembayaran.
- Admin memeriksa nominal dan memastikan dana benar-benar masuk.
- Upload bukti tidak otomatis berarti pembayaran sudah valid.

### 5.8 Penghapusan data

Gunakan soft delete untuk entitas yang memang mendukungnya, terutama katalog menu.

Jangan menghapus secara permanen transaksi, detail pembayaran, maupun riwayat status yang diperlukan untuk audit.

---

## 6. Audit awal repository

Sebelum implementasi, periksa branch dan struktur aktual. Jangan mengandalkan nama file atau contoh kode dari dokumentasi ini tanpa verifikasi.

Periksa minimal:

### Backend

- `routes/web.php`
- `app/Models/Pesanan.php`
- `app/Models/ItemPesanan.php`
- `app/Models/Pembayaran.php`
- `app/Models/RiwayatStatusPesanan.php`
- `app/Models/CustomKarakter.php`
- `app/Models/AdditionalItem.php`
- `app/Http/Controllers/PesananController.php`
- `app/Http/Controllers/Admin/KelolaTokoController.php`
- Controller pembayaran dan tracking jika sudah ada.
- Seluruh migration yang terkait pesanan, pembayaran, dan riwayat status.
- Form Request dan middleware autentikasi/admin.
- `routes/console.php` dan scheduler yang sudah ada.

### Frontend

- Halaman katalog dan checkout.
- Komponen cart dan customization.
- Halaman daftar pesanan admin.
- Halaman detail pesanan admin.
- Halaman `lacak-pesanan.tsx`.
- Komponen `OrderTimeline.tsx`.
- Komponen status badge.
- TypeScript interfaces.
- File dummy yang masih menjadi sumber data tracking atau transaksi.

### Dokumentasi

- SKPL Pacotta v1.6.
- Figma/UI/UX yang tersedia.
- Dokumentasi teknis proyek.

**Catatan konflik spesifikasi:** SKPL v1.6 sebelumnya mendefinisikan `Dibayar` sebagai status final dan menempatkan produksi/pengiriman di luar lingkup, sedangkan UI/UX menggambarkan proses sampai `Selesai`. Untuk pekerjaan ini, ikuti scope eksplisit implementasi sampai `Selesai`. Catat ketidaksesuaian tersebut dalam laporan; jangan diam-diam mengubah dokumen spesifikasi formal.

Setelah audit, buat daftar:

1. Fitur yang sudah tersedia dan bisa digunakan.
2. Fitur yang belum tersedia.
3. Bug atau ketidaksesuaian.
4. Migration yang diperlukan.
5. Bagian yang berisiko merusak data atau behavior lama.

---

## 7. Backend architecture

### 7.1 Centralized order status

Gunakan PHP Enum untuk status apabila sesuai dengan konvensi proyek.

Status yang diperlukan:

```php
enum OrderStatus: string
{
    case Dibuat = 'Dibuat';
    case Diterima = 'Diterima';
    case Ditolak = 'Ditolak';
    case Dibatalkan = 'Dibatalkan';

    case MenungguValidasi = 'Menunggu Validasi';
    case BuktiTidakValid = 'Bukti Tidak Valid';
    case Dibayar = 'Dibayar';

    case Diproses = 'Diproses';
    case Dikirim = 'Dikirim';
    case Diambil = 'Diambil';
    case Selesai = 'Selesai';
}
```

Buat Enum/representasi aktor yang melakukan perubahan:

- `Pembeli`
- `Admin`
- `Sistem`

### 7.2 OrderStatusTransitionService

Buat satu service pusat untuk perubahan status.

Tanggung jawab:

- Memeriksa status asal.
- Memvalidasi status tujuan.
- Memastikan aktor memiliki izin melakukan transisi.
- Memastikan status sesuai metode pengambilan.
- Memvalidasi deadline bila diperlukan.
- Menyimpan status terbaru.
- Membuat record riwayat status.
- Menjaga perubahan data dalam satu database transaction.

Gunakan tabel transisi yang jelas. Jangan menyebarkan logika perubahan status ke banyak controller.

Aturan minimal:

| Status asal       | Status tujuan     | Aktor                                |
| ----------------- | ----------------- | ------------------------------------ |
| Dibuat            | Diterima          | Admin                                |
| Dibuat            | Ditolak           | Admin                                |
| Dibuat            | Dibatalkan        | Sistem / Pembeli jika diizinkan      |
| Diterima          | Menunggu Validasi | Pembeli                              |
| Diterima          | Dibatalkan        | Sistem / Pembeli jika diizinkan      |
| Menunggu Validasi | Dibayar           | Admin                                |
| Menunggu Validasi | Bukti Tidak Valid | Admin                                |
| Menunggu Validasi | Dibatalkan        | Sistem jika memenuhi aturan deadline |
| Bukti Tidak Valid | Menunggu Validasi | Pembeli                              |
| Bukti Tidak Valid | Dibatalkan        | Sistem jika memenuhi aturan deadline |
| Dibayar           | Diproses          | Admin                                |
| Diproses          | Dikirim           | Admin, delivery                      |
| Diproses          | Diambil           | Admin, pick-up                       |
| Dikirim           | Selesai           | Admin                                |
| Diambil           | Selesai           | Admin                                |

Status `Ditolak`, `Dibatalkan`, dan `Selesai` merupakan status terminal.

Jangan izinkan transisi di luar tabel tersebut tanpa business rule yang jelas.

Setiap perubahan harus menggunakan `DB::transaction()` dan `lockForUpdate()` pada record pesanan. Cegah race condition ketika admin dan scheduler memproses pesanan yang sama.

Jangan mengandalkan frontend untuk memvalidasi transisi.

### 7.3 OrderPricingService

Buat service khusus untuk menghitung harga final.

Rumus dasar:

```text
Total =
  (Harga menu x jumlah)
  + (Harga additional item x jumlah additional)
  + Harga custom karakter per kue
  + Biaya pengiriman
```

Ketentuan:

- Ambil harga dari database.
- Jangan mempercayai harga atau total yang dikirim browser.
- Gunakan snapshot harga pada detail pesanan.
- Pastikan semua custom karakter sudah memiliki harga final sebelum order diterima.
- `NULL` bukan harga gratis.
- Pick-up tidak boleh mendapatkan ongkir delivery.
- Perhitungan harus konsisten antara review admin dan tampilan pembeli.

### 7.4 OrderExpirationService

Buat service untuk memproses pesanan yang melewati deadline.

Kebutuhan:

- Mencari pesanan yang deadline-nya terlewati.
- Memeriksa status terkini dengan row lock.
- Memastikan tidak ada pembayaran yang sudah disetujui.
- Memeriksa timestamp pengajuan bukti pembayaran untuk menghindari pembatalan order yang masih menunggu validasi atas bukti yang diajukan tepat waktu.
- Mengubah status menjadi `Dibatalkan` jika memenuhi kondisi.
- Menyimpan alasan pembatalan.
- Membuat riwayat status dengan aktor `Sistem`.
- Aman dijalankan berulang kali (idempotent).

Gunakan Artisan Command dan Laravel Scheduler. Jangan menjalankan proses kedaluwarsa hanya ketika pembeli membuka halaman.

---

## 8. Implementasi flow backend

### 8.1 Create order — pembeli

Implementasikan proses checkout melalui `PesananController` atau controller yang sesuai dengan struktur aktual.

Urutan proses:

1. Validasi user login.
2. Validasi semua produk masih tersedia.
3. Validasi kuantitas.
4. Validasi additional item berdasarkan relasi menu.
5. Validasi custom karakter per item.
6. Validasi tanggal pelaksanaan.
7. Validasi metode delivery/pick-up beserta alamat jika diperlukan.
8. Hitung harga awal di backend.
9. Buat nomor pesanan unik.
10. Hitung deadline H-1 pukul 19.00 WIB.
11. Simpan record pesanan.
12. Simpan semua `item_pesanan`.
13. Simpan additional item untuk setiap item kue.
14. Simpan custom karakter per item.
15. Simpan riwayat status pertama `Dibuat`.
16. Commit transaction.
17. Redirect pembeli ke halaman detail/lacak pesanan.

Seluruh penyimpanan order dan detailnya wajib atomic. Jika satu bagian gagal, jangan sisakan pesanan parsial.

### 8.2 Admin review — `Dibuat`

Admin dapat melihat detail pesanan dan:

- Memeriksa menu serta jumlah.
- Memeriksa additional item.
- Memeriksa foto dan catatan custom karakter.
- Memeriksa tanggal pelaksanaan.
- Memeriksa metode pengambilan dan alamat delivery.
- Menentukan harga custom karakter.
- Menentukan biaya pengiriman.
- Menyetujui atau menolak pesanan.

Saat menyetujui:

- Kunci record pesanan.
- Pastikan status masih `Dibuat`.
- Pastikan harga custom lengkap.
- Hitung ulang total final.
- Simpan harga dan ongkir.
- Ubah status menjadi `Diterima`.
- Catat admin dan waktu finalisasi.
- Simpan riwayat status.

Saat menolak:

- Wajib ada alasan penolakan.
- Ubah status menjadi `Ditolak`.
- Simpan alasan dan riwayat.

Jangan menyimpan harga/ongkir di luar transaksi finalisasi yang sama.

### 8.3 Payment confirmation dan upload bukti — pembeli

Setelah `Diterima`:

- Pembeli melihat harga final.
- Pembeli memilih QRIS atau transfer BCA.
- Pembeli melihat instruksi pembayaran.
- Pembeli melakukan pembayaran.
- Pembeli mengunggah bukti.

Saat upload bukti:

- Pastikan pesanan milik pembeli.
- Pastikan status memungkinkan pembayaran.
- Pastikan deadline belum terlewati.
- Validasi ukuran dan tipe file.
- Simpan bukti di private storage.
- Simpan record pembayaran atau percobaan pembayaran.
- Ubah status pesanan menjadi `Menunggu Validasi`.
- Catat riwayat status.

Jangan menghapus bukti lama ketika pembeli upload ulang. Riwayat upload dan penolakan harus tetap bisa diaudit.

### 8.4 Payment validation — admin

Admin memeriksa:

- Bukti pembayaran.
- Metode pembayaran.
- Nominal.
- Kesesuaian dengan total final.
- Dana benar-benar masuk.
- Referensi transaksi bila tersedia.

Jika valid:

- Tandai pembayaran sebagai valid.
- Simpan admin dan waktu validasi.
- Ubah status menjadi `Dibayar`.
- Simpan riwayat.

Jika tidak valid:

- Wajib menyimpan alasan.
- Tandai bukti sebagai tidak valid.
- Ubah status menjadi `Bukti Tidak Valid`.
- Simpan riwayat.

Pembeli dapat mengunggah bukti baru setelah memperbaiki pembayaran. Upload baru mengembalikan status ke `Menunggu Validasi`.

Pastikan validasi pembayaran tidak bisa dilakukan dua kali dan referensi transaksi tidak dapat digunakan untuk pembayaran lain.

### 8.5 Fulfillment — admin

Setelah `Dibayar`, admin dapat memperbarui status:

| Kondisi                                                           | Perubahan                       |
| ----------------------------------------------------------------- | ------------------------------- |
| Pesanan mulai disiapkan                                           | `Dibayar` → `Diproses`          |
| Delivery diserahkan untuk pengiriman                              | `Diproses` → `Dikirim`          |
| Pick-up sudah siap diambil atau diserahkan sesuai makna status UI | `Diproses` → `Diambil`          |
| Pesanan telah diterima/diserahkan kepada pembeli                  | `Dikirim`/`Diambil` → `Selesai` |

Periksa kembali makna label `Diambil` pada UI. Jika sebenarnya berarti "siap diambil", jangan memperlakukan tahap tersebut sebagai bukti bahwa pembeli telah menerima pesanan. Pertahankan istilah yang disepakati pada desain atau usulkan koreksi yang konsisten.

---

## 9. Controller, route, dan authorization

Gunakan controller sesuai domain:

- `PesananController`: pembuatan pesanan.
- `PembayaranController`: konfirmasi, upload bukti, validasi admin.
- `OrderTrackingController`: halaman pelacakan pembeli.
- `KelolaTokoController`: review dan finalisasi order jika memang sudah menjadi tanggung jawabnya.
- `OrderFulfillmentController`: perubahan status pemenuhan.

Nama file dan route harus mengikuti konvensi repository yang aktual. Jangan membuat controller duplikat.

Route wajib menggunakan middleware autentikasi dan role yang benar.

Security:

- Pembeli hanya dapat mengakses order miliknya.
- Admin hanya dapat mengakses endpoint admin.
- File bukti pembayaran tidak boleh dapat dibuka publik tanpa authorization.
- Foto custom karakter dan bukti pembayaran harus divalidasi.
- Gunakan Form Request untuk validasi input kompleks.
- Jangan menerima `status`, total harga, harga custom, atau identitas aktor yang tidak dipercaya dari client tanpa validasi server.
- Gunakan policy/gate jika proyek sudah memilikinya.

---

## 10. Frontend implementation

Gunakan React + TypeScript + Inertia.js sesuai pola existing.

### 10.1 Checkout pembeli

Pastikan frontend:

- Menampilkan cart dan ringkasan produk.
- Menampilkan additional item sesuai eligibility dari backend.
- Memisahkan additional item untuk masing-masing kue.
- Menampilkan custom karakter per item.
- Mengirim tanggal pelaksanaan dan metode pengambilan.
- Mengirim informasi delivery bila relevan.
- Menampilkan ringkasan harga.
- Menangani validasi backend dan loading state.
- Tidak menghitung harga final sebagai sumber kebenaran transaksi.

### 10.2 Halaman tracking

Ubah halaman tracking agar tidak menggunakan dummy data.

Controller mengirimkan data pesanan milik user yang login, termasuk:

- Nomor pesanan.
- Status terkini.
- Tanggal pembuatan.
- Tanggal pelaksanaan.
- Metode pengambilan.
- Detail item.
- Total harga.
- Instruksi pembayaran jika sudah tersedia.
- Riwayat status.

Gunakan komponen `OrderTimeline.tsx` yang sudah ada apabila memungkinkan.

Timeline harus mencerminkan status sebenarnya dari backend, bukan state lokal atau dummy.

### 10.3 Halaman admin

Hubungkan UI admin dengan data database.

Admin membutuhkan:

- Daftar pesanan dan filter status.
- Detail pesanan.
- Detail setiap item kue.
- Additional item dan custom karakter.
- Input harga custom.
- Input biaya pengiriman.
- Aksi setujui/tolak.
- Pemeriksaan dan validasi pembayaran.
- Aksi perubahan status fulfillment.
- Riwayat status.

Tampilkan tombol berdasarkan status dan kewenangan admin. Backend tetap menjadi sumber kebenaran.

### 10.4 Frontend data contract

Buat atau perbarui TypeScript interfaces untuk:

- Order.
- OrderItem.
- AdditionalItem.
- CustomCharacter.
- Payment.
- OrderHistory.
- OrderStatus.
- PaymentStatus.

Hindari penggunaan `any` dan hindari mempertahankan dummy data sebagai sumber produksi setelah halaman dihubungkan ke backend.

---

## 11. Database dan migration

Audit migration aktual sebelum membuat perubahan.

Tabel yang relevan:

| Tabel                         | Peran                                         |
| ----------------------------- | --------------------------------------------- |
| `pesanan`                     | Data utama transaksi dan status               |
| `item_pesanan`                | Detail kue per pesanan                        |
| `additional_item`             | Master additional item                        |
| `menu_additional_item`        | Eligibility additional item per menu          |
| Pivot additional per item kue | Relasi additional item pada masing-masing kue |
| `custom_karakter`             | Referensi dan harga custom karakter           |
| `pembayaran`                  | Bukti dan informasi pembayaran                |
| `riwayat_status_pesanan`      | Audit perubahan status                        |
| `rekonsiliasi_pembayaran`     | Penanganan kasus pembayaran                   |

Perhatikan:

- Relasi additional harus mengacu ke `item_id`, bukan `pesanan_id`.
- Jika nama pivot masih `pesanan_additional_item` tetapi isinya mengacu ke `item_pesanan`, evaluasi penamaan agar mencerminkan domain dengan benar.
- Jangan mengedit migration yang sudah pernah dijalankan pada environment bersama.
- Jika migration sudah diterapkan, buat forward migration yang aman untuk perubahan struktur.
- Periksa foreign key, index, unique constraint, cascade behavior, casts, dan model relationship.
- Jangan membuat kolom duplikat tanpa kebutuhan.
- Pastikan `batas_pembayaran_pada` tersedia dan tersimpan sejak order dibuat.

Jangan mengasumsikan nama kolom dari contoh guide. Gunakan struktur database aktual sebagai acuan.

---

## 12. Testing requirements

Buat Feature Test, Unit Test, dan frontend test sesuai fasilitas yang tersedia di proyek.

### 12.1 Order creation

- Pembeli berhasil membuat pesanan.
- Pesanan memiliki nomor unik.
- Detail dan additional item tersimpan pada item yang benar.
- Custom karakter tersimpan per item.
- Riwayat pertama adalah `Dibuat`.
- Deadline dihitung dengan benar.
- Input harga dari client tidak dipercaya.
- Gagal menyimpan satu detail tidak meninggalkan transaksi parsial.

### 12.2 Date dan deadline

- H+1 boleh dipilih sebelum pukul 19.00.
- H+1 tidak boleh dipilih pada atau setelah pukul 19.00.
- H+2 diperbolehkan sebagai tanggal terdekat setelah cutoff.
- Deadline H-1 pukul 19.00 dihitung dalam `Asia/Jakarta`.
- Tepat pukul 19:00:00 masih diperbolehkan.
- Setelah pukul 19:00:00, aksi pembayaran baru ditolak.
- Pesanan `Dibuat` yang melewati deadline otomatis dibatalkan.
- Scheduler tidak membatalkan pesanan yang mempunyai bukti pengajuan tepat waktu dan masih menunggu validasi.

Gunakan frozen clock / `Carbon::setTestNow()` agar pengujian waktu deterministik.

### 12.3 Admin review

- Admin dapat menyetujui pesanan valid.
- Admin dapat menolak dengan alasan.
- Custom karakter tanpa harga final menghalangi persetujuan.
- Admin tidak dapat menyetujui pesanan yang sudah diproses oleh request lain.
- Total dihitung ulang dari database.
- Perubahan harga dan status bersifat atomic.

### 12.4 Payment

- Pembeli hanya dapat upload bukti untuk pesanan sendiri.
- File invalid ditolak.
- Bukti disimpan secara privat.
- Upload bukti mengubah status menjadi `Menunggu Validasi`.
- Admin dapat mengesahkan pembayaran.
- Admin dapat menolak bukti dengan alasan.
- Pembeli dapat mengirim bukti baru setelah ditolak.
- Pembayaran tidak dapat divalidasi dua kali.
- Nominal harus cocok dengan total final.
- Bukti yang diunggah setelah deadline ditolak.

### 12.5 Fulfillment

- `Dibayar` dapat berubah menjadi `Diproses`.
- Delivery hanya dapat masuk ke `Dikirim`.
- Pick-up hanya dapat masuk ke `Diambil`.
- `Dikirim`/`Diambil` dapat berubah menjadi `Selesai`.
- Transisi yang tidak valid ditolak.
- Pembeli tidak dapat mengubah status fulfillment.
- Semua perubahan mempunyai audit history.

### 12.6 Authorization dan concurrency

- Pembeli A tidak dapat melihat atau mengubah pesanan pembeli B.
- Non-admin tidak dapat mengakses endpoint admin.
- Double submission tidak membuat transaksi ganda.
- Admin approval dan scheduler tidak menimbulkan status yang inkonsisten.
- Setiap transisi menghasilkan maksimal satu perubahan status yang sah.

---

## 13. Expected implementation sequence

Kerjakan secara bertahap dan pastikan tiap tahap berjalan sebelum lanjut.

### Phase 1 — Audit dan fondasi

- Audit model, controller, route, migration, dan frontend.
- Identifikasi komponen yang dapat dipakai kembali.
- Buat/rapikan status enum.
- Implementasikan `OrderStatusTransitionService`.
- Tambahkan tests untuk transisi status.

### Phase 2 — Create order dan admin review

- Implementasikan checkout backend.
- Integrasikan order dan detail item.
- Simpan deadline.
- Implementasikan finalisasi harga custom dan ongkir.
- Implementasikan approve/reject admin.
- Hubungkan halaman daftar dan detail pesanan.

### Phase 3 — Payment lifecycle

- Implementasikan instruksi QRIS/BCA sesuai desain.
- Implementasikan upload bukti secara privat.
- Implementasikan validasi pembayaran oleh admin.
- Implementasikan penolakan dan upload ulang bukti.
- Pastikan pembayaran tercatat dengan aman.

### Phase 4 — Expiration

- Implementasikan `OrderExpirationService`.
- Buat Artisan Command.
- Daftarkan pada Laravel Scheduler.
- Uji cutoff tepat pukul 19.00 dan kondisi konkurensi.

### Phase 5 — Fulfillment lifecycle

- Implementasikan aksi `Diproses`.
- Implementasikan cabang `Dikirim` dan `Diambil`.
- Implementasikan `Selesai`.
- Hubungkan action UI admin dan pembaruan riwayat.

### Phase 6 — Tracking pembeli

- Implementasikan controller tracking.
- Ganti dummy data dengan data database.
- Hubungkan timeline dan status badge.
- Tampilkan instruksi pembayaran dan detail pesanan sesuai status.
- Periksa ownership dan keamanan akses.

### Phase 7 — Quality assurance

- Jalankan seluruh test.
- Jalankan formatter, linter, dan type check yang tersedia.
- Perbaiki regression.
- Uji alur dari checkout sampai `Selesai` pada environment lokal.

---

## 14. Engineering constraints

- Jangan menaruh business logic kompleks di controller.
- Jangan mengizinkan perubahan status bebas melalui mass assignment.
- Jangan mempercayai harga, ongkir, total, atau status dari client.
- Jangan menyimpan bukti pembayaran di public storage.
- Jangan menghapus riwayat transaksi.
- Jangan membuat dummy data baru untuk menggantikan backend.
- Jangan mengimplementasikan eligibility additional item berdasarkan hardcoded frontend conditions.
- Jangan menggunakan `jam_pelaksanaan`.
- Jangan mengabaikan deadline pesanan yang masih `Dibuat`.
- Jangan mengubah migration lama yang sudah diterapkan tanpa strategi forward migration.
- Jangan mengubah desain UI secara besar-besaran tanpa kebutuhan.
- Jangan menambahkan dependency tanpa justifikasi.
- Jangan mengubah branch `main`.

## 15. Definition of Done

Implementasi dianggap selesai jika:

- [ ] Pembeli dapat melakukan checkout dan menghasilkan pesanan `Dibuat`.
- [ ] Seluruh detail kue, additional item, dan custom karakter tersimpan dengan benar.
- [ ] Deadline pembayaran tersimpan ketika pesanan dibuat.
- [ ] Admin dapat meninjau, menentukan harga, menyetujui, atau menolak pesanan.
- [ ] Pembeli dapat melihat harga final dan instruksi pembayaran.
- [ ] Pembeli dapat mengunggah bukti pembayaran.
- [ ] Admin dapat memvalidasi atau menolak bukti pembayaran.
- [ ] Pembeli dapat mengunggah ulang bukti yang tidak valid.
- [ ] Pesanan yang melewati deadline ditangani secara otomatis.
- [ ] Pesanan dapat masuk ke `Diproses`.
- [ ] Pesanan dapat masuk ke `Dikirim` atau `Diambil` sesuai metode pengambilan.
- [ ] Pesanan dapat mencapai `Selesai`.
- [ ] Seluruh perubahan status masuk ke riwayat.
- [ ] Halaman tracking pembeli menggunakan data backend, bukan dummy.
- [ ] Hak akses pembeli dan admin teruji.
- [ ] Tidak ada regression pada fitur yang sudah ada.
- [ ] Seluruh test relevan lulus.

## 16. Final report

Setelah implementasi, berikan laporan dengan format:

1. **Implementation Summary** — fitur yang berhasil dibuat.
2. **Architecture Changes** — service, controller, model, route, dan komponen baru/diubah.
3. **Database Changes** — migration dan perubahan relasi.
4. **Buyer Flow** — implementasi dari checkout hingga selesai.
5. **Admin Flow** — review, finalisasi, validasi pembayaran, dan fulfillment.
6. **Deadline Mechanism** — perhitungan dan scheduler.
7. **Security & Data Integrity** — authorization, private storage, transactions, dan locking.
8. **Testing Results** — command yang dijalankan dan hasil aktual.
9. **Remaining Issues** — bagian yang belum selesai atau keputusan bisnis yang belum jelas.
10. **Changed Files** — daftar file yang dibuat atau diubah.

Jangan mengklaim test berhasil jika belum dijalankan.

**Prinsip utama:** implementasikan seluruh lifecycle sebagai satu domain workflow yang konsisten. Backend harus menjadi sumber kebenaran untuk status, harga, deadline, dan hak akses. Frontend bertugas menyajikan informasi dan menyediakan aksi sesuai status serta peran pengguna.
