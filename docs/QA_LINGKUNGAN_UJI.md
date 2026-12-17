# Lingkungan Uji QA — Pacotta

**Tanggal:** 15 Desember 2026
**Terkait:** `docs/RENCANA_PENGUJIAN_QA.md`
**Database uji:** MySQL lokal `pacotta_qa` (terpisah dari DB kerja `roti`)

Dokumen ini menjelaskan cara menyiapkan, menjalankan, dan mereset lingkungan untuk UAT manual tanpa menyentuh database kerja harian.

---

## 1. Prasyarat

- PHP 8.3+ (diuji dengan PHP 8.5.11)
- MySQL lokal (Laragon, port 3306)
- Node.js + `node_modules` (`npm install`)
- `.env.qa` di root project (lokal, **tidak di-commit**; sudah masuk `.gitignore`)

---

## 2. Penyiapan Awal (sekali)

### 2.1 Database

```sql
CREATE DATABASE pacotta_qa CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2.2 File environment

`.env.qa` adalah salinan `.env` dengan perbedaan:

```dotenv
APP_ENV=qa
DB_DATABASE=pacotta_qa
```

`APP_KEY` milik sendiri dibuat dengan:

```bash
php artisan key:generate --env=qa --force
```

### 2.3 Migrasi + seed dasar

```bash
php artisan migrate:fresh --seed --env=qa --force
```

> Jangan memakai `mf.bat`; perintah itu mengosongkan DB default, bukan DB QA.

### 2.4 Fixture QA

```bash
php artisan db:seed --class=QaFixtureSeeder --env=qa --force
```

---

## 3. Menjalankan Aplikasi

Dua terminal:

```powershell
# Terminal 1
npm run dev

# Terminal 2
$env:APP_ENV='qa'; $env:DB_DATABASE='pacotta_qa'
php artisan serve --env=qa --port=8001
```

Buka `http://localhost:8001`.

> Catatan: `serve --env=qa` saja tidak selalu diteruskan ke proses server child. Set `APP_ENV` dan `DB_DATABASE` eksplisit seperti di atas agar aplikasi pasti memakai `.env.qa` dan DB `pacotta_qa`. Gunakan port lain bila 8000 sudah dipakai.

---

## 4. Akun Uji

| Akun | Email | Password | Peran |
|---|---|---|---|
| Admin utama | `admin@example.com` | `12345678` | Admin aktif (dari `.env.qa`) |
| Admin QA | `admin.qa@pacotta.test` | `password` | Admin aktif |
| Admin nonaktif | `admin.nonaktif@pacotta.test` | `password` | Admin nonaktif (uji auth) |
| Pembeli QA | `pembeli.qa@pacotta.test` | `password` | Pembeli aktif |
| Pembeli nonaktif | `pembeli.nonaktif@pacotta.test` | `password` | Pembeli nonaktif (uji auth) |

> Kredensial hanya untuk database uji lokal. Jangan dipakai di staging/produksi.

---

## 5. Fixture Pesanan

Dibuat oleh `QaFixtureSeeder` dengan prefix nomor `QA-`.

| Nomor Pesanan | Status | Pembayaran | Kegunaan |
|---|---|---|---|
| `QA-DIBUAT-FUTURE` | Dibuat | - | AD-13-N setujui; referensi custom valid |
| `QA-DIBUAT-EXPIRED` | Dibuat | - | AD-13-N lewat batas; A-10 pembatalan `Dibuat` |
| `QA-DITERIMA-FUTURE` | Diterima | - | Unggah bukti sebelum batas |
| `QA-DITERIMA-EXPIRED-NOPROOF` | Diterima | - | PB-26-N, AD-26-N, KW-11 (scheduler) |
| `QA-DITERIMA-EXPIRED-ONTIME` | Diterima | Menunggu (tepat waktu) | PB-26-P, AD-26-P, KW-10 |
| `QA-DITERIMA-EXPIRED-LATE` | Diterima | Menunggu (terlambat) | KW-10 |
| `QA-DITERIMA-INVALID-PROOF` | Diterima | Tidak Valid | Regresi validasi bukti |
| `QA-DIBATALKAN` | Dibatalkan | - | Tampilan status final |
| `QA-KIRIM-DELIVERY` | Diproses (delivery) | - | PB-29-N, AD-31, AD-32 |
| `QA-KIRIM-PICKUP` | Diproses (pick-up) | - | Tautan pengiriman diabaikan |
| `QA-CUSTOM-MISSING-FILE` | Dibuat | - | AD-06-N (file referensi tidak ada) |
| `QA-BUKTI-MISSING-FILE` | Diterima | Menunggu (file hilang) | AD-16-N |
| `QA-CATATAN-PANJANG` | Dibuat | - | PB-10-N: catatan >10.000 char + `<script>` |
| `QA-DIBAYAR` | Dibayar | Valid | Status final pembayaran |

Semua pesanan memakai menu pertama dari katalog hasil `MenuSeeder`.

---

## 6. Berkas Uji

Tersimpan di disk privat `local` (`storage/app/private/`):

| Path | Isi |
|---|---|
| `bukti-pembayaran/qa/bukti-valid.png` | PNG valid |
| `bukti-pembayaran/qa/bukti-rusak.jpg` | Teks (bukan gambar valid) |
| `custom-karakter/qa/referensi-valid.png` | PNG valid |

Path yang sengaja tidak memiliki berkas: `custom-karakter/qa/tidak-ada.png` dan `bukti-pembayaran/qa/tidak-ada.png`.

---

## 7. Reset Fixture

Jalankan ulang seeder (idempoten) untuk mengembalikan pesanan ke keadaan awal, termasuk menghapus riwayat dan pembayaran fixture:

```bash
php artisan db:seed --class=QaFixtureSeeder --env=qa --force
```

Lakukan ini sebelum mengulang skenario scheduler atau validasi.

---

## 8. Skenario Konfigurasi

### 8.1 QRIS belum dikonfigurasi (PB-20-N)

Kosongkan di `.env.qa`:

```dotenv
PACOTTA_QRIS_IMAGE_PATH=
```

Lalu:

```bash
php artisan config:clear --env=qa
```

Kembalikan ke `/images/qris.png` setelah selesai.

### 8.2 Simulasi batas waktu

Ubah deadline pesanan lewat tinker, lalu jalankan aksi/scheduler:

```bash
php artisan tinker --env=qa
>>> $p = App\Models\Pesanan::where('nomor_pesanan', 'QA-DITERIMA-FUTURE')->first();
>>> $p->update(['batas_pembayaran_pada' => now()->addSeconds(30)]);
```

### 8.3 Scheduler pembatalan

```bash
# Sekali jalan
php artisan pembayaran:batalkan-kedaluwarsa --env=qa

# Atau biarkan berjalan tiap menit
php artisan schedule:work --env=qa
```

### 8.4 Simulasi offline / server error

- Offline: DevTools → Network → Offline.
- HTTP 500: DevTools Local Overrides atau proxy lokal; jalankan dengan `APP_DEBUG=false` untuk halaman error gaya produksi.

---

## 9. Baseline Otomatis

```bash
php artisan test
```

Hasil 15 Desember 2026: **263 test lulus, 1.536 assertion** (SQLite in-memory sesuai `phpunit.xml`, tidak menyentuh DB QA).

Subset terkait rencana QA:

```bash
php artisan test --filter=PembatalanOtomatis
php artisan test --filter=BatasPembayaran
php artisan test --filter=OrderRequestCutoff
php artisan test --filter=PengirimanPesanan
php artisan test --filter=Keranjang
php artisan test --filter=CustomKarakterReference
php artisan test --filter=BuktiPembayaranAccess
```

---

## 10. Catatan Kebersihan Data

- `.env.qa` bersifat lokal dan di-ignore Git.
- DB `pacotta_qa` terpisah dari `roti`; jangan mengarahkan `.env` kerja ke DB QA atau sebaliknya.
- Hapus/ubah berkas di `storage/app/private/` hanya pada lingkungan uji.
- Jangan menjalankan `migrate:fresh` pada DB kerja.
