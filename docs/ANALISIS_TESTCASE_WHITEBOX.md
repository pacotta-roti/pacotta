# Analisis Test Case White-Box - Pacotta

Tanggal analisis: 2026-12-19 (berdasarkan kode aktual di workspace)

Dokumen ini disusun secara **read-only** dari inspeksi kode sumber dan test yang ada. Tidak ada kode aplikasi, konfigurasi, database, maupun file `tests/` yang diubah.

## 1. Ringkasan Cakupan

### 1.1 Rekap per fitur

| Fitur | File Kode Terkait (utama) | Sudah Tercakup di `tests/` | Perlu Ditambah | Prioritas Tertinggi |
|---|---|---|---|---|
| 1. Autentikasi, Sesi, Profil & Reset Password | `routes/web.php`, `app/Http/Controllers/Auth/*`, `app/Http/Controllers/AccountSettingsController.php`, `app/Http/Controllers/Admin/AdminAuthController.php`, `app/Http/Middleware/EnsureAccountIsActive.php`, `app/Http/Middleware/EnsureUserIsAdmin.php`, `app/Http/Requests/Auth/*`, `app/Http/Controllers/Concerns/UpdatesUserPassword.php`, `app/Models/ResetPasswordToken.php`, `app/Models/User.php` | Login/register admin & pembeli, return URL aman, reset password portal, ganti password, profil, akun nonaktif dasar. | Guard portal/cross-portal lebih dalam, session revoke behavior by driver, profile/admin password edge cases, logout side effects, middleware direct unit cases. | Tinggi |
| 2. Katalog, Produk & Kelola Menu Admin | `app/Http/Controllers/CatalogController.php`, `app/Http/Controllers/MenuController.php`, `app/Http/Controllers/ProductImageController.php`, `app/Services/MenuSerializer.php`, `app/Services/MenuAdditionalItemSyncer.php`, `app/Models/Menu.php`, `app/Models/AdditionalItem.php` | Katalog render/filter, image fallback/serve, menu CRUD sync additional, eligibility sync. | Auth/role guard menu routes, validation failures, toggle/delete side effects, ProductImageController path/MIME negative cases, empty controller dead code (`KelolaMenuController`). | Sedang |
| 3. Keranjang & Custom Karakter | `app/Http/Controllers/CartController.php`, `app/Services/CartService.php`, `app/Models/KeranjangItem.php`, `app/Rules/CatatanValid.php`, `app/Support/ReferensiCustom.php` | Tambah/update/hapus/select-all, idempotency, owner scope, custom reference upload/view/replace/delete, validasi file. | Transaksi/rollback file saat exception lebih eksplisit, path traversal/ownership pada reference, race update/delete, invalid state (menu hilang saat update) lebih lengkap. | Tinggi |
| 4. Checkout & Pengajuan Pesanan | `app/Http/Controllers/PesananController.php`, `app/Http/Requests/Auth/OrderRequest.php`, `app/Services/CartService.php`, `app/Support/BatasPembayaran.php`, `app/Support/Money.php` | Checkout pakai selected DB cart, snapshot harga, validasi tanggal/cutoff, custom reference aman, rollback gagal item, auth/admin restriction. | Boundary jumlah item besar, duplikasi custom_karakter payload, mismatch kontak/nama fallback, transaksi lock/race, pickup address nulling, nomor pesanan unik/collision handling. | Tinggi |
| 5. Review, Persetujuan & Penolakan Pesanan Admin | `app/Http/Controllers/Admin/KelolaTokoController.php`, `app/Http/Requests/Auth/AdminOrderReviewRequest.php`, `app/Support/Money.php`, `app/Support/BatasPembayaran.php` | Approve/reject happy path, biaya tambahan, pickup zero shipping, custom pending/reviewed, expired/double approve guard, non-admin forbidden. | Payload mismatch `pesanan_id`, invalid decimal/negative boundaries, reason trim/length, DB lock race, status transition side effects, query/search normalization. | Tinggi |
| 6. Pembayaran, Validasi Bukti & Pembatalan Otomatis | `app/Http/Controllers/PembayaranController.php`, `app/Http/Controllers/Admin/ValidasiPembayaranController.php`, `app/Http/Requests/Pembayaran/*`, `app/Services/PembayaranService.php`, `app/Services/ValidasiPembayaranService.php`, `app/Services/PembatalanOtomatisService.php`, `app/Console/Commands/BatalkanPesananKedaluwarsa.php`, `routes/console.php` | Upload/reupload, batas waktu, validasi admin accept/reject, late proof rules, scheduler registration, pembatalan buyer/sistem, ownership/file access. | Boundary file MIME/size/ext mismatch, metode config unavailable path, lock contention, command output/exit, middleware expiry effect on show, reject-then-expired history. | Sangat Tinggi |
| 7. Pengiriman & Pelacakan Pesanan | `app/Http/Controllers/Admin/DaftarPesananController.php`, `app/Services/PengirimanPesananService.php`, `app/Http/Requests/Admin/KirimPesananRequest.php`, `app/Http/Controllers/PesananController.php` (lacak), `app/Rules/HttpsUrl.php` | Transisi kirim/diambil/selesai, validasi tautan HTTPS, history atomik, non-admin forbidden, lacak pesanan serialization & highlight. | URL boundary/control chars/max length, pickup payload exclusion, wrong-status transitions, duplicate endpoint hit, lacak ordering/filter edge cases. | Tinggi |
| 8. Pencarian, Filter & Kelola Toko Admin | `app/Http/Controllers/Admin/KelolaTokoController.php`, `app/Http/Controllers/Admin/DaftarPesananController.php`, `app/Support/Kontak.php` | Normalisasi pencarian WA di daftar pesanan/kelola toko (sebagian terindikasi), filter status dasar, pagination/segregation selesai. | Query injection-like wildcard behavior (functional), empty/whitespace search, status filter invalid value, pagination query string, kontak normalisasi edge cases. | Sedang |
| 9. Berkas Privat & Keamanan Akses | `app/Http/Controllers/BuktiPembayaranController.php`, `app/Http/Controllers/CustomKarakterReferenceController.php`, `app/Http/Controllers/Admin/CustomKarakterReferenceController.php`, `app/Support/BerkasPrivat.php`, `app/Support/ReferensiCustom.php`, `app/Http/Middleware/*` | Ownership bukti/referensi, private headers, missing/unsafe/invalid content 404, admin/pembeli route separation. | Symlink/realpath traversal beyond prefix check, MIME mismatch PDF/JPEG/PNG polyglot edge, missing fileExists vs exists branch, header override behavior. | Sangat Tinggi |
| 10. Error Handling & Utilitas Sistem | `bootstrap/app.php`, `routes/web.php` (testing endpoints), `config/pacotta.php`, `app/Services/MetodePembayaranService.php`, `app/Support/Money.php`, `app/Support/Waktu.php`, command console. | Error page 404/500/503, config fallback metode pembayaran, money conversion, scheduler command registration. | JSON API exception shape, testing-only route guard, config null/blank/0 behavior, command failure/DB exception, timezone cache test-now behavior. | Sedang |

### 1.2 Celah white-box paling berisiko (prioritas)

1. **Upload bukti + penyimpanan file + transaksi DB tidak sepenuhnya atomik terhadap semua kegagalan** (`PembayaranService::simpanBukti`, `RekonsiliasiPembayaranController::selesaikan`) — file bisa tersimpan lalu DB gagal; cleanup ada di beberapa jalur tapi rekonsiliasi simpan file tanpa try/catch hapus.
2. **Race condition validasi/pembatalan/upload saat deadline** (`ValidasiPembayaranService`, `PembayaranService`, `PembatalanOtomatisService`) — banyak lock, tetapi kombinasi endpoint/scheduler perlu test konkurensi nyata; aturan "proof timely pending dilindungi" kritikal.
3. **Keamanan akses berkas privat bergantung pada validasi path + MIME sniffing** (`BerkasPrivat::isSafePath/mimeType/response`) — perlu test bypass: `..`, backslash, absolute path, null byte, ekstensi ganda, PDF palsu, gambar palsu, file valid tapi di luar prefix.
4. **Normalisasi/validasi identitas kontak tidak konsisten antar jalur** (`RegisterRequest`, `UpdateProfileRequest`, `OrderRequest`, `PesananController::normalizeWhatsApp`) — potensi mismatch data, pencarian, dan fallback akun.
5. **State transition pesanan memiliki banyak guard tersebar** (`PesananController`, `KelolaTokoController`, `PembayaranService`, `ValidasiPembayaranService`, `PengirimanPesananService`, `PembatalanOtomatisService`) — rawan celah transisi ilegal jika guard salah urutan; perlu matriks transisi negatif.
6. **Idempotensi upload/pembatalan/konfirmasi bergantung branch DB** — ada tes sebagian, tapi belum terlihat untuk double-submit paralel endpoint HTTP/command yang sama.
7. **Endpoint/Controller dead code atau route-logic mismatch** (`CheckoutController`, `OrderTrackingController`, `Admin\KelolaMenuController` kosong; route admin pakai `MenuController`) — indikasi drift desain; perlu test route yang benar-benar dipakai.
8. **Config-driven payment method bisa menonaktifkan semua metode** (`MetodePembayaranService`) — UI/flow harus gagal aman; sudah ada unit test, tapi belum terlihat integration test untuk `PembayaranController::show/unggah*` saat daftar metode kosong.
9. **Kalkulasi uang campuran string/float/int** (`Money::toCents/fromCents`, beberapa serializer pakai `(float)`) — konversi aman di service, tapi serialisasi JSON dapat memunculkan representasi float; perlu test nilai boundary desimal.
10. **Testing-only routes dibatasi environment `testing`** (`routes/web.php` `/ _e2e/*`) — aman secara desain, tapi perlu regression test memastikan route tidak terdaftar di environment non-testing.

## 2. Detail Analisis per Fitur

### 1) Autentikasi, Sesi, Profil & Reset Password

**Ringkasan logika kode.** Portal pembeli dan admin dipisah lewat route/controller/request berbeda (`CustomerAuthController`/`LoginRequest` vs `AdminAuthController`/`AdminLoginRequest`), keduanya membatasi login ke akun `aktif` dan role yang sesuai, serta memakai throttle. `EnsureUserIsAdmin` melindungi `/admin/*` dan `EnsureAccountIsActive` memaksa logout akun nonaktif; profil pembeli diupdate lewat `AccountSettingsController`+`UpdateProfileRequest`, password/reset memakai token hash di tabel `reset_password_token` dengan expiry 60 menit dan revokasi sesi DB.

**File kode & file test terkait.**
- Kode: `routes/web.php`, `app/Http/Controllers/Auth/CustomerAuthController.php`, `app/Http/Controllers/Auth/PasswordResetController.php`, `app/Http/Controllers/Admin/AdminAuthController.php`, `app/Http/Controllers/AccountSettingsController.php`, `app/Http/Controllers/Concerns/UpdatesUserPassword.php`, `app/Http/Middleware/EnsureAccountIsActive.php`, `app/Http/Middleware/EnsureUserIsAdmin.php`, `app/Http/Middleware/HandleInertiaRequests.php`, `app/Http/Requests/Auth/LoginRequest.php`, `app/Http/Requests/Auth/AdminLoginRequest.php`, `app/Http/Requests/Auth/RegisterRequest.php`, `app/Http/Requests/Auth/UpdateProfileRequest.php`, `app/Http/Requests/Auth/UpdatePasswordRequest.php`, `app/Http/Requests/Auth/UpdateCustomerPasswordRequest.php`, `app/Http/Requests/Auth/ForgotPasswordRequest.php`, `app/Http/Requests/Auth/ResetPasswordRequest.php`, `app/Models/User.php`, `app/Models/ResetPasswordToken.php`.
- Test: `tests/Feature/Auth/LoginTest.php`, `tests/Feature/Auth/AdminAuthenticationTest.php`, `tests/Feature/Auth/LoginReturnUrlTest.php`, `tests/Feature/Auth/RegistrationTest.php`, `tests/Feature/Auth/PasswordResetTest.php`, `tests/Feature/Auth/PasswordChangeTest.php`, `tests/Feature/AccountSettingsTest.php`, `tests/Feature/Auth/AuthPageTest.php`.

| ID | Target (File::Method) | Kondisi / Jalur Kode | Teknik | Input / State Internal | Expected Result | Status di `tests/` | Prioritas |
|---|---|---|---|---|---|---|---|
| WB-AUTH-001 | `CustomerAuthController::store` | Kredensial pembeli valid + intended aman | Path/State | user pembeli aktif, session intended `/keranjang` | Login sukses, session regenerate, redirect intended | Sudah Tercakup (`LoginTest::test_pembeli_dapat_login`, `LoginReturnUrlTest::test_protected_keranjang_intended_is_returned_after_login`) | P1 |
| WB-AUTH-002 | `CustomerAuthController::store` / `LoginRequest::authenticate` | Password salah / akun nonaktif / admin di portal pembeli | Branch/Condition | wrong password; `aktif=false`; `is_admin=true` | Auth gagal, error kredensial umum, tidak ada sesi | Sudah Tercakup (`LoginTest` beberapa method) | P1 |
| WB-AUTH-003 | `LoginRequest::ensureIsNotRateLimited` | Percobaan login ke-6 dalam throttle key sama | Boundary/State | 5 gagal + 1 percobaan berikutnya | Request ke-6 ditolak dengan pesan throttle | Sudah Tercakup (`LoginTest::test_percobaan_login_dibatasi`) | P1 |
| WB-AUTH-004 | `CustomerAuthController::showLogin` / `safeCustomerReturnUrl` | Intended berbahaya (`//`, backslash, external, CRLF, userinfo) | Security/Branch | query/session previous URL berbahaya | Fallback ke katalog, tidak redirect eksternal | Sudah Tercakup (`LoginReturnUrlTest` unsafe cases) | P1 |
| WB-AUTH-005 | `CustomerAuthController::showLogin` / `store` | Intended menunjuk area admin | Security/Path | session intended `/admin/kelola-toko` atau `/admin/login` | Login pembeli tidak membajak intended admin | Sudah Tercakup (`LoginReturnUrlTest::test_login_page_does_not_hijack_admin_intended`, `...sanitizes_unsafe_session_intended...`) | P1 |
| WB-AUTH-006 | `AdminAuthController::store` / `AdminLoginRequest::authenticate` | Admin valid vs pembeli/nonaktif/salah password | Branch/Condition | role/aktif/kredensial bervariasi | Hanya admin aktif bisa masuk portal admin | Sudah Tercakup (`AdminAuthenticationTest` login/deny cases) | P1 |
| WB-AUTH-007 | `EnsureUserIsAdmin::handle` | User null / non-admin / admin | Branch | guest, pembeli login, admin login akses `/admin/kelola-toko` | Guest redirect admin.login; pembeli 403; admin 200 | Sudah Tercakup (`AdminAuthenticationTest` guest/pembeli/admin cases) | P1 |
| WB-AUTH-008 | `EnsureAccountIsActive::handle` | User nonaktif akses area pembeli/admin | Branch/State | session user aktif lalu `aktif=false` | Session invalidated, redirect ke login portal sesuai path, error muncul | Sebagian (`PasswordChangeTest::test_akun_nonaktif_tidak_dapat_mengganti_password`) | P1 |
| WB-AUTH-009 | `PasswordResetController::sendResetLink` | Email ada/tidak ada, role tidak cocok, akun nonaktif | Branch/Security | pembeli reset admin portal, admin reset pembeli portal, email unknown | Selalu respons umum; token hanya dibuat untuk akun portal yang cocok dan aktif | Sudah Tercakup (`PasswordResetTest`) | P1 |
| WB-AUTH-010 | `PasswordResetController::resetPassword` | Token valid/expired/salah portal/sudah dipakai | State Transition | token hash cocok, kedaluwarsa, portal mismatch, reuse | Password berubah hanya untuk token valid; token dihapus; sesi direvoke (driver DB) | Sebagian (`PasswordResetTest` valid/expired/wrong portal/once/admin reset) | P1 |
| WB-AUTH-011 | `PasswordResetController::ensureRequestIsNotRateLimited` | Lebih dari 3 permintaan reset per key | Boundary | 4 request email sama + IP sama + portal sama | Request ke-4 ditolak validasi throttle | Belum Ada | P2 |
| WB-AUTH-012 | `UpdatesUserPassword::persistPasswordChange` | Password lama benar/salah, revokasi sesi lain | Branch/State | session driver database/non-database, current session id lain | Password update, token reset dihapus, sesi lain terhapus saat driver database | Sebagian (`PasswordChangeTest` success/fail) | P2 |
| WB-AUTH-013 | `AccountSettingsController::update` / `UpdateProfileRequest` | Normalisasi email/WA, unique ignore self, fallback name | Boundary/Validation | email uppercase/spasi, WA `08...`/`+62...`, email milik user lain | Data tersimpan ternormalisasi; email sendiri boleh; email lain ditolak | Sudah Tercakup (`AccountSettingsTest`) | P2 |
| WB-AUTH-014 | `RegisterRequest::prepareForValidation` + `rules` | Password < 8, WA invalid, role injection | Validation/Security | password pendek, WA salah, payload `is_admin=true` | Ditolak/diabaikan sesuai rule; user baru tetap non-admin aktif | Sudah Tercakup (`RegistrationTest`) | P1 |

**Temuan potensial / kode rawan bug.**
- Normalisasi WA ada di beberapa tempat (`RegisterRequest`, `UpdateProfileRequest`, `OrderRequest`, `PesananController::normalizeWhatsApp`) dengan implementasi mirip tapi tidak satu helper tunggal; rawan drift.
- `CustomerAuthController::showLogin` menganggap intended admin login sebagai "bukan reserved" untuk disanitasi sebagai fallback katalog (karena `isAdminLoginReturnUrl` dikecualikan), perilaku ini aman tapi tidak eksplisit dan perlu test regresi.
- `UpdatesUserPassword::revokeOtherSessions` dan `PasswordResetController::revokeSessions` hanya aktif saat session driver `database`; behavior berbeda di driver lain tanpa test eksplisit.

### 2) Katalog, Produk & Kelola Menu Admin

**Ringkasan logika kode.** Katalog publik mengambil menu beserta additional item aktif lalu diserialisasi ke shape frontend oleh `MenuSerializer`, termasuk fallback image bila file tidak ada. `MenuController` (admin) melakukan CRUD menu, upload gambar, toggle tersedia, soft delete, dan sinkronisasi additional item berdasarkan kategori lewat `MenuAdditionalItemSyncer`. `ProductImageController` hanya melayani file gambar aman dari disk `public/menu` dengan validasi regex nama file dan MIME.

**File kode & file test terkait.**
- Kode: `app/Http/Controllers/CatalogController.php`, `app/Http/Controllers/MenuController.php`, `app/Http/Controllers/ProductImageController.php`, `app/Services/MenuSerializer.php`, `app/Services/MenuAdditionalItemSyncer.php`, `app/Models/Menu.php`, `app/Models/AdditionalItem.php`, `routes/web.php`.
- Test: `tests/Feature/KatalogRenderTest.php`, `tests/Feature/MenuImageTest.php`, `tests/Feature/MenuAdditionalItemTest.php`, `tests/Feature/MenuAdditionalEligibilityTest.php`, `tests/Feature/AdditionalItemTest.php`.

| ID | Target (File::Method) | Kondisi / Jalur Kode | Teknik | Input / State Internal | Expected Result | Status di `tests/` | Prioritas |
|---|---|---|---|---|---|---|---|
| WB-MENU-001 | `CatalogController::index` | Menu + additional aktif/nonaktif/kategori campuran | Path/State | menu tersedia/tidak tersedia, additional aktif/nonaktif | Produk & categories ter-serialisasi, additional nonaktif tidak tampil | Sudah Tercakup (`KatalogRenderTest`, `MenuAdditionalEligibilityTest::test_catalog_serializer...`) | P2 |
| WB-MENU-002 | `MenuSerializer::imageUrl` | Filename valid ada/tidak ada, prefix `menu/`, path invalid | Branch/Boundary | `foto-kue.jpg`, `menu/foto.png`, path traversal/URL | URL route image bila file ada; fallback asset bila invalid/missing | Sudah Tercakup (`MenuImageTest`) | P2 |
| WB-MENU-003 | `ProductImageController::show` | Filename regex lolos/tidak, file ada/tidak, MIME invalid | Security/Branch | `abc.png`, `../a.png`, file non-image, missing | Hanya file gambar valid di `public/menu` yang dilayani; lainnya 404 | Sebagian (`MenuImageTest` serve/not served) | P1 |
| WB-MENU-004 | `MenuController::store` | Upload gambar opsional, tersedia default true, sync additional by category | Path/Transaction | payload valid tanpa/ dengan gambar, `tersedia` kosong | Menu tersimpan, file di disk public, pivot additional tersinkron | Sudah Tercakup (`MenuAdditionalItemTest::test_store_syncs...`) | P2 |
| WB-MENU-005 | `MenuController::update` | Ganti gambar lama, kategori berubah, tersedia dipertahankan saat field tidak dikirim | Branch/Transaction | menu punya gambar lama, upload baru, kategori berubah | Gambar lama dihapus bila ada, gambar baru tersimpan, pivot resync | Sudah Tercakup (`MenuAdditionalItemTest::test_update_resyncs...`) | P2 |
| WB-MENU-006 | `MenuController::toggleTersedia` / `destroy` | Toggle boolean dan soft delete | State Transition | menu tersedia true lalu toggle; delete | `tersedia` berbalik; record soft-deleted | Belum Ada | P2 |
| WB-MENU-007 | `MenuController` routes auth/admin | Guest/pembeli akses admin kelola-menu | Security | GET/POST/PATCH/DELETE route admin kelola-menu | Ditolak oleh middleware admin/active | Belum Ada | P1 |
| WB-MENU-008 | `MenuAdditionalItemSyncer::eligibleKodes/syncForMenu` | Kategori dikenal/tidak dikenal/kosong | Branch | BBC Cake, unknown, null/blank | Mapping kategori sesuai konstanta; unknown fallback ke semua fixed kodes | Sudah Tercakup (`MenuAdditionalEligibilityTest`) | P2 |

**Temuan potensial / kode rawan bug.**
- `app/Http/Controllers/Admin/KelolaMenuController.php` kosong, sementara route admin memakai `App\Http\Controllers\MenuController`. Ini dead code/drift yang bisa membingungkan maintenance.
- `MenuController::store/update` tidak memvalidasi `kategori` terhadap daftar kategori bisnis yang dikenal; kategori unknown tetap diterima lalu syncer fallback ke semua additional item.
- `ProductImageController` mengandalkan `mimeType()` disk; perlu test untuk file berekstensi valid tapi konten bukan PNG/JPEG.

### 3) Keranjang & Custom Karakter

**Ringkasan logika kode.** `CartController` menangani CRUD item keranjang pembeli aktif dengan validasi menu/additional, idempotency key (hash niat submit), penyimpanan referensi custom privat, dan endpoint reference file owner-scoped. `CartService` menserialisasi item dengan filter menu/additional aktif dan menyisipkan metadata referensi (`tersedia`, URL). Batas catatan dikendalikan `CatatanValid`.

**File kode & file test terkait.**
- Kode: `app/Http/Controllers/CartController.php`, `app/Services/CartService.php`, `app/Rules/CatatanValid.php`, `app/Support/ReferensiCustom.php`, `app/Support/BerkasPrivat.php`, `app/Models/KeranjangItem.php`.
- Test: `tests/Feature/KeranjangCartTest.php`, `tests/Feature/KeranjangCheckoutTest.php`, `tests/Feature/CustomKarakterReferencePembeliTest.php`, `tests/Feature/TemporaryWhiteBoxProofTest.php`.

| ID | Target (File::Method) | Kondisi / Jalur Kode | Teknik | Input / State Internal | Expected Result | Status di `tests/` | Prioritas |
|---|---|---|---|---|---|---|---|
| WB-CART-001 | `CartController::store` | Tambah item valid/inactive menu/deleted menu/additional invalid | Branch/Validation | menu tersedia, menu unavailable, menu soft-deleted, additional inactive/unattached | Hanya data valid tersimpan; invalid ditolak | Sudah Tercakup (`KeranjangCartTest`) | P1 |
| WB-CART-002 | `CartController::store` | Idempotency key sama / request identik / additional berbeda | State/Idempotency | submit sama 2x, key eksplisit sama, additional berbeda | Request sama tidak membuat row ganda; additional berbeda jadi row terpisah | Sudah Tercakup (`KeranjangCartTest` idempotency tests) | P1 |
| WB-CART-003 | `CartController::store` | Custom design checked but file missing/invalid/empty/oversized | Boundary/Security | tanpa file, mime salah, size 0, >5MB, file valid jpg/png/pdf | Invalid ditolak; valid disimpan di disk local privat | Sudah Tercakup (`KeranjangCartTest` custom design cases) | P1 |
| WB-CART-004 | `CartController::store` | Duplicate custom design submit paralel/berulang | Race/State | same payload + reference file | Satu row & satu file efektif; duplicate cleanup berjalan | Sudah Tercakup (`KeranjangCartTest::test_duplicate_custom_design_submit...`) | P1 |
| WB-CART-005 | `CartController::update` | Update qty/additional/selected/notes; qty 0 delete; invalid negative | Branch/State | qty 0, qty negatif, additional invalid/duplicate | Update atomik; qty 0 hapus row+ pivot; invalid tidak partial update | Sudah Tercakup (`KeranjangCartTest`) | P1 |
| WB-CART-006 | `CartController::setAllSelected/destroy/destroyAll` | Scope user saat bulk action | Security/State | dua user dengan item | Hanya item milik user aktif saat ini yang berubah/hapus | Sudah Tercakup (`KeranjangCartTest`) | P1 |
| WB-CART-007 | `CartController::reference/showReference/updateReference/destroyReference` | Owner-only dan path aman | Security/Path | owner, user lain, guest, inactive, path null/unsafe/missing | Hanya owner aktif bisa lihat/ubah/hapus; path tidak aman/missing 404 | Sebagian (`KeranjangCartTest`, `CustomKarakterReferencePembeliTest`) | P1 |
| WB-CART-008 | `CartController::updateReference` | Replace file sukses/gagal DB | Transaction/Error handling | upload baru, old path ada; simulate DB exception | File baru dihapus bila transaksi gagal; file lama dihapus hanya setelah commit sukses | Belum Ada (perlu fault injection) | P1 |
| WB-CART-009 | `CartService::serializeItem` | Menu hilang/null relation, additional aktif/nonaktif, reference MIME availability | Branch | item tanpa menu, reference pdf/png/jpg, file missing | Exception logic untuk menu null; metadata reference sesuai ketersediaan | Sebagian (banyak jalur lewat feature tests) | P2 |
| WB-CART-010 | `CatatanValid::validate` | Panjang >1000, control char, unicode printable, newline/tab | Boundary/Validation | 1000 chars, 1001 chars, null byte/control char | Input valid diterima; invalid ditolak dengan pesan sesuai | Sudah Tercakup (`KeranjangCartTest::test_catatan_item_dibatasi...`) | P2 |

**Temuan potensial / kode rawan bug.**
- `CartController::update` memuat menu dengan `whereNull('deleted_at')` manual; ini konsisten tapi duplikatif dengan soft delete behavior model (risiko drift jika query lain lupa filter).
- `updateReference/destroyReference` menghapus file lama setelah commit (bagus), tetapi tidak ada test fault-injection untuk kegagalan setelah commit/delete file.
- Endpoint `showReference` dan `reference` punya perilaku mirip (dua route) — fungsional tapi redundan.

### 4) Checkout & Pengajuan Pesanan

**Ringkasan logika kode.** `PesananController::create` menampilkan item checkout dari DB cart yang dicentang. `store` memvalidasi request (`OrderRequest`: normalisasi WA, mode pickup alias, tanggal H+1, cutoff H-1 19:00 WIB), lalu dalam transaksi DB: lock item keranjang terpilih, validasi menu/additional aktif/terpasang, hitung total dengan `Money` integer cents, buat pesanan/item/additional snapshot/custom karakter, tulis riwayat awal, lalu hapus item keranjang yang diproses.

**File kode & file test terkait.**
- Kode: `app/Http/Controllers/PesananController.php`, `app/Http/Requests/Auth/OrderRequest.php`, `app/Services/CartService.php`, `app/Support/BatasPembayaran.php`, `app/Support/Money.php`, `app/Support/ReferensiCustom.php`, `app/Models/Pesanan.php`, `app/Models/ItemPesanan.php`, `app/Models/ItemPesananAdditionalItem.php`, `app/Models/CustomKarakter.php`, `app/Models/RiwayatStatusPesanan.php`.
- Test: `tests/Feature/KeranjangCheckoutTest.php`, `tests/Feature/Pembayaran/OrderRequestCutoffTest.php`, `tests/Feature/LacakPesananTest.php`, `tests/Feature/Pembayaran/BatasPembayaranTest.php`.

| ID | Target (File::Method) | Kondisi / Jalur Kode | Teknik | Input / State Internal | Expected Result | Status di `tests/` | Prioritas |
|---|---|---|---|---|---|---|---|
| WB-CHK-001 | `OrderRequest::withValidator` | Batas pembayaran lewat / tepat 19:00 / setelah 19:00 WIB | Boundary Time | tanggal H+1 pada 18:59:59, 19:00:00, 19:00:01 WIB | 18:59:59 & 19:00:00 valid, 19:00:01 ditolak | Sudah Tercakup (`OrderRequestCutoffTest`) | P1 |
| WB-CHK-002 | `OrderRequest::rules/withValidator` | Tanggal < besok, besok setelah cutoff, format salah | Boundary/Validation | today, tomorrow+cutoff, invalid format | Ditolak dengan pesan sesuai | Sudah Tercakup (`OrderRequestCutoffTest`) | P1 |
| WB-CHK-003 | `PesananController::store` | Hanya item keranjang dicentang yang diproses | Path/State | checked+unchecked items, client items palsu | Server pakai DB selected items saja; unchecked tetap ada | Sudah Tercakup (`KeranjangCheckoutTest::test_store_uses_selected_db_items...`, `...removes_only_processed_checked_items...`) | P1 |
| WB-CHK-004 | `PesananController::store` | Menu unavailable/deleted/additional inactive/unattached | Branch/Rollback | salah satu item invalid di tengah transaksi | ValidationException; order/item/riwayat/cart rollback | Sudah Tercakup (`KeranjangCheckoutTest`) | P1 |
| WB-CHK-005 | `PesananController::store` | Custom reference path unsafe/missing/custom data tanpa foto | Security/Branch | path traversal, file missing, custom item id ada tapi foto null | Ditolak dan rollback | Sudah Tercakup (`KeranjangCheckoutTest::test_checkout_rejects_unsafe_or_missing_custom_reference...`, `...without_photo_referensi...`) | P1 |
| WB-CHK-006 | `PesananController::store` | Perhitungan total snapshot (menu+additional+qty) | State/Calculation | harga menu/additional berubah setelah checkout | Total/snapshot order pakai harga saat checkout, bukan harga baru | Sudah Tercakup (`KeranjangCheckoutTest` snapshot tests) | P1 |
| WB-CHK-007 | `PesananController::store` | Fallback nama/kontak pembeli | Branch | nama_pembeli kosong, kontak kosong, akun punya no_whatsapp | Nama fallback ke `user->name`; kontak fallback ke WA akun ternormalisasi | Sebagian (`KeranjangCheckoutTest` nama fallback) | P2 |
| WB-CHK-008 | `PesananController::store` | Custom data duplikat / item_id tidak cocok | Path/Data integrity | array custom_karakter punya entri ganda untuk item sama | Baris pertama cocok dipakai; tidak boleh membuat custom ganda/inkonsisten (perlu ditegaskan) | Belum Ada | P2 |
| WB-CHK-009 | `PesananController::store` | Race checkout ganda pada cart yang sama | Concurrency/Idempotency | dua request store paralel user sama | Satu sukses, satu gagal/empty cart; tidak ada double order dari row sama | Belum Ada | P1 |
| WB-CHK-010 | `PesananController::lacak` | Highlight nomor dari query/flash, order milik user lain | Security/Path | query `nomor_pesanan`, flash session, user lain punya order | Hanya order milik user; highlight diambil dari query lalu flash | Sudah Tercakup (`LacakPesananTest`) | P2 |

**Temuan potensial / kode rawan bug.**
- `OrderRequest` menormalisasi WA kosong menjadi string kosong (`''`) lalu rule `nullable|regex` bisa gagal untuk user yang tidak isi kontak tapi juga tidak punya fallback valid di akun; perlu skenario eksplisit.
- `PesananController::store` memakai `lockForUpdate()` pada item keranjang, bagus untuk race, tetapi belum ada test konkurensi.
- `nomorPesanan` dibuat dari random 8 char tanpa cek unik loop; probabilitas kecil tapi tidak ada penanganan collision.

### 5) Review, Persetujuan & Penolakan Pesanan Admin

**Ringkasan logika kode.** `KelolaTokoController::index` menampilkan pesanan status `Dibuat` dengan filter pencarian nomor/nama/WA ternormalisasi. `konfirmasi` mengunci pesanan, memastikan masih `Dibuat` dan belum lewat batas, menghitung total dari snapshot item/additional + ongkir + biaya tambahan manual (pickup dipaksa 0), menandai custom sebagai reviewed (`harga_final=0`), lalu mengubah status ke `Diterima` dan mencatat riwayat. `tolak` mewajibkan alasan, mengunci pesanan, set `Ditolak` + `catatan_penolakan`, dan mencatat riwayat.

**File kode & file test terkait.**
- Kode: `app/Http/Controllers/Admin/KelolaTokoController.php`, `app/Http/Requests/Auth/AdminOrderReviewRequest.php`, `app/Support/Money.php`, `app/Support/BatasPembayaran.php`, `app/Support/Kontak.php`.
- Test: `tests/Feature/Admin/KelolaTokoPricingTest.php`, `tests/Feature/Admin/DaftarPesananPhase4Test.php`.

| ID | Target (File::Method) | Kondisi / Jalur Kode | Teknik | Input / State Internal | Expected Result | Status di `tests/` | Prioritas |
|---|---|---|---|---|---|---|---|
| WB-ADMREV-001 | `KelolaTokoController::konfirmasi` | Order Dibuat valid delivery/pickup + biaya tambahan | Path/Calculation | item+additional+shipping+extra cost; pickup | Total final benar, status jadi Diterima, riwayat dibuat, custom reviewed | Sudah Tercakup (`KelolaTokoPricingTest`) | P1 |
| WB-ADMREV-002 | `KelolaTokoController::konfirmasi` | Order bukan Dibuat / sudah expired / double approve | State Transition/Boundary | status Diterima, batas lewat, submit dua kali | Ditolak dengan ValidationException; tidak ada double finalize | Sudah Tercakup (`KelolaTokoPricingTest::test_order_cannot_be_approved_twice_or_after_expiry`) | P1 |
| WB-ADMREV-003 | `KelolaTokoController::tolak` | Alasan kosong/terisi, status bukan Dibuat | Branch/Validation | alasan kosong, alasan valid, status Diterima | Tolak butuh alasan; status jadi Ditolak + catatan; invalid state ditolak | Sudah Tercakup (`KelolaTokoPricingTest::test_order_rejection_requires_reason...`) | P1 |
| WB-ADMREV-004 | `AdminOrderReviewRequest::rules` | Action konfirmasi/tolak, decimal biaya, payload pesanan_id mismatch | Validation/Boundary | `biaya_pengiriman` negatif/3 desimal, `action` invalid, `pesanan_id` beda route | Request invalid ditolak sebelum/oleh controller | Sebagian (`KelolaTokoPricingTest` invalid biaya tambahan) | P1 |
| WB-ADMREV-005 | `KelolaTokoController::konfirmasi` | Payload `pesanan_id` tidak cocok route param | Security/Condition | body pesanan_id A, route pesanan B | ValidationException "ID pesanan... tidak cocok" | Belum Ada | P2 |
| WB-ADMREV-006 | `KelolaTokoController::index` | Pencarian nomor/nama/nomor WA normalisasi | Branch | search `0812...`, `+62...`, nama parsial | Query cocok dengan normalisasi kontak | Sebagian (`DaftarPesananPhase4Test` untuk daftar pesanan; KelolaToko query serupa) | P2 |
| WB-ADMREV-007 | `KelolaTokoController::konfirmasi` | Race dua admin approve bersamaan | Concurrency/Lock | dua request paralel | Satu sukses, satu gagal karena status lock/recheck | Belum Ada | P1 |

**Temuan potensial / kode rawan bug.**
- Saat approve, code memanggil `$pesananTerkunci->load([...])` dua kali (duplikat) — tidak salah, tapi indikasi noise.
- `konfirmasi` menerima `biaya_tambahan` nullable lalu default 0; request rule mengizinkan nullable tapi tidak wajib ada. Perlu test eksplisit untuk field kosong/null.
- `tolak` tidak mengecek expiry seperti `konfirmasi` (hanya status Dibuat). Secara bisnis mungkin masih bisa menolak order expired; perlu diputuskan/ditest sebagai aturan eksplisit.

### 6) Pembayaran, Validasi Bukti & Pembatalan Otomatis

**Ringkasan logika kode.** Pembeli dapat melihat ringkasan, konfirmasi bayar, unggah bukti, unggah ulang, dan batal lewat `PembayaranController`+`PembayaranService` dengan ownership check ketat. Service memakai transaksi + lock pesanan, cek expiry, cek status/attempt terbaru, simpan file privat, dan snapshot instruksi metode. Admin memvalidasi/tolak attempt terbaru via `ValidasiPembayaranService`; accept mengubah attempt jadi Valid dan order jadi Diproses atomik, reject menyimpan alasan tanpa mengubah order (kecuali expiry menyusul). `PembatalanOtomatisService` membatalkan `Dibuat/Diterima` expired kecuali ada proof Menunggu terbaru yang timely.

**File kode & file test terkait.**
- Kode: `app/Http/Controllers/PembayaranController.php`, `app/Http/Controllers/Admin/ValidasiPembayaranController.php`, `app/Http/Controllers/BuktiPembayaranController.php`, `app/Http/Middleware/PeriksaBatasPembayaran.php`, `app/Http/Requests/Pembayaran/UnggahBuktiRequest.php`, `app/Http/Requests/Pembayaran/BatalkanPesananRequest.php`, `app/Http/Requests/Admin/ValidasiPembayaranRequest.php`, `app/Http/Requests/Admin/TolakPembayaranRequest.php`, `app/Services/PembayaranService.php`, `app/Services/ValidasiPembayaranService.php`, `app/Services/PembatalanOtomatisService.php`, `app/Services/MetodePembayaranService.php`, `app/Console/Commands/BatalkanPesananKedaluwarsa.php`, `routes/console.php`.
- Test: `tests/Feature/Pembayaran/KonfirmasiPembayaranTest.php`, `tests/Feature/Pembayaran/UnggahBuktiPembayaranTest.php`, `tests/Feature/Pembayaran/UnggahUlangBuktiTest.php`, `tests/Feature/Pembayaran/ValidasiPembayaranTest.php`, `tests/Feature/Pembayaran/PembatalanPembeliTest.php`, `tests/Feature/Pembayaran/PembatalanOtomatisTest.php`, `tests/Feature/Pembayaran/PembatalanOtomatisPhase5Test.php`, `tests/Feature/Pembayaran/BatasPembayaranTest.php`, `tests/Feature/Pembayaran/BuktiPembayaranAccessTest.php`, `tests/Feature/Pembayaran/PaymentAttemptSerializationTest.php`, `tests/Feature/Pembayaran/SchedulerRegistrationTest.php`, `tests/Feature/Pembayaran/OrderRequestCutoffTest.php`.

| ID | Target (File::Method) | Kondisi / Jalur Kode | Teknik | Input / State Internal | Expected Result | Status di `tests/` | Prioritas |
|---|---|---|---|---|---|---|---|
| WB-PAY-001 | `PembayaranService::konfirmasi` | Status Diterima, belum konfirmasi, sudah konfirmasi, expired, status lain | Branch/State | Diterima tanpa timestamp, sudah ada timestamp, Dibuat, expired | Konfirmasi idempoten set timestamp; invalid state/expired ditolak atau dibatalkan | Sudah Tercakup (`KonfirmasiPembayaranTest`) | P1 |
| WB-PAY-002 | `PembayaranService::unggahBukti/unggahUlangBukti` | Upload pertama, duplicate Menunggu, setelah Ditolak, setelah Valid, expired | State Transition | no attempt, Menunggu, Tidak Valid, Valid, deadline lewat | Hanya jalur yang diizinkan sukses; lainnya ValidationException/pembatalan | Sudah Tercakup (`UnggahBuktiPembayaranTest`, `UnggahUlangBuktiTest`) | P1 |
| WB-PAY-003 | `UnggahBuktiRequest::rules` + `PembayaranService::simpanBukti` | Metode tidak dikenal/tidak tersedia config, file mime/ext/size invalid | Validation/Security | metode random, QRIS config missing, file pdf/jpg/png valid, exe/txt, >5MB | Request ditolak; metode unavailable ditolak aman; file valid diterima | Sebagian (`UnggahBuktiPembayaranTest`) | P1 |
| WB-PAY-004 | `PembayaranService::simpanBukti` | Simpan file lalu DB gagal / path store kosong | Error handling/Transaction | UploadedFile valid, force exception DB | File cleanup dilakukan, exception diteruskan, tidak ada record yatim | Belum Ada (fault injection) | P1 |
| WB-PAY-005 | `PembayaranService::batalkan` | Dibuat/Diterima tanpa bukti, sudah ada bukti, status lain, expired | Branch/State | no proof, has proof Menunggu/Tidak Valid/Valid, Diproses | Cancel hanya sebelum proof; after proof ditolak; expired jadi pembatalan sistem | Sudah Tercakup (`PembatalanPembeliTest`) | P1 |
| WB-PAY-006 | `ValidasiPembayaranService::validasi` | Attempt Menunggu terbaru valid, proof timely tapi admin terlambat, stale attempt | State/Boundary Time | latest Menunggu, uploaded before deadline, admin after deadline, old attempt id | Accept atomic ke Valid+Diproses; stale attempt ditolak; timely proof masih bisa divalidasi | Sudah Tercakup (`ValidasiPembayaranTest`) | P1 |
| WB-PAY-007 | `ValidasiPembayaranService::tolak` | Reject reason kosong, reject sebelum deadline, reject setelah deadline | Branch/State | alasan kosong/isi, deadline belum/lewat | Reason wajib; sebelum deadline order tetap Diterima; setelah deadline bisa dibatalkan oleh expiry | Sudah Tercakup (`ValidasiPembayaranTest`) | P1 |
| WB-PAY-008 | `PembatalanOtomatisService::batalkanKedaluwarsa` | Dibuat/Diterima no proof, Diterima Menunggu timely, Menunggu late, Tidak Valid terbaru, terminal status | State Transition Matrix | kombinasi status+attempt+deadline | Hanya kandidat expired yang sesuai aturan dibatalkan; timely pending dilindungi; terminal tidak berubah | Sudah Tercakup (`PembatalanOtomatisTest`, `PembatalanOtomatisPhase5Test`) | P1 |
| WB-PAY-009 | `PembatalanOtomatisService` + scheduler/command | Idempotency dan paralel run | Concurrency/Idempotency | dua run scheduler/command berurutan/paralel | Tidak ada history ganda, status tetap Dibatalkan sekali | Sudah Tercakup (`PembatalanOtomatisPhase5Test`) | P1 |
| WB-PAY-010 | `PeriksaBatasPembayaran::handle` | User admin vs pembeli, pesanan milik sendiri/orang lain | Branch/Side effect | admin buka route dengan middleware; pembeli buka payment | Admin sweep semua; pembeli hanya miliknya; status refresh setelah middleware | Belum Ada | P1 |
| WB-PAY-011 | `BuktiPembayaranController::show/showAdmin` | Owner/non-owner/admin/guest/mismatch pesanan-bukti/file missing | Security/Path | owner benar, pembeli lain, route admin oleh pembeli, pembayaran bukan milik pesanan | Akses hanya sesuai role/ownership; mismatch 404; missing 404 | Sudah Tercakup (`BuktiPembayaranAccessTest`) | P1 |

**Temuan potensial / kode rawan bug.**
- `PembayaranService::simpanBukti` membersihkan file saat exception (`catch` delete), bagus. Namun `PembayaranController` mengandalkan `$request->file('bukti')` non-null setelah FormRequest; jika request manual aneh, ada guard ValidationException.
- `PeriksaBatasPembayaran` dipasang hanya pada `pembayaran.show`; endpoint lain (konfirmasi/upload/batal) tetap memeriksa expiry di service, yang benar, tapi perilaku "show" bisa membatalkan pesanan saat dibuka (side effect GET) — perlu disadari sebagai business rule.
- `ValidasiPembayaranService::tolak` melakukan reject lalu cek expiry lagi setelah refresh; ini bisa menghasilkan attempt `Tidak Valid` lalu order `Dibatalkan` dalam satu aksi. Perlu test eksplisit untuk histori/audit yang diharapkan.

### 7) Pengiriman & Pelacakan Pesanan

**Ringkasan logika kode.** `PengirimanPesananService` mengunci pesanan lalu mengubah `Diproses -> Dikirim` untuk delivery (wajib URL HTTPS) atau `Diproses -> Diambil` untuk pickup, kemudian `Dikirim/Diambil -> Selesai`. Semua perubahan status menulis `RiwayatStatusPesanan`. `DaftarPesananController` menampilkan daftar aktif/selesai, detail pesanan, dan panel "harus segera dikirim" (Diproses + tanggal pelaksanaan hari ini WIB). Pelacakan pembeli (`PesananController::lacak`) menampilkan order milik user dengan item, custom reference URL, payment attempts, dan flag `canCancel`.

**File kode & file test terkait.**
- Kode: `app/Services/PengirimanPesananService.php`, `app/Http/Controllers/Admin/DaftarPesananController.php`, `app/Http/Requests/Admin/KirimPesananRequest.php`, `app/Rules/HttpsUrl.php`, `app/Http/Controllers/PesananController.php`, `routes/web.php`.
- Test: `tests/Feature/Pembayaran/PengirimanPesananTest.php`, `tests/Feature/Admin/DaftarPesananPhase4Test.php`, `tests/Feature/LacakPesananTest.php`.

| ID | Target (File::Method) | Kondisi / Jalur Kode | Teknik | Input / State Internal | Expected Result | Status di `tests/` | Prioritas |
|---|---|---|---|---|---|---|---|
| WB-SHIP-001 | `PengirimanPesananService::kirim` | Delivery Diproses dengan URL valid | State Transition | status Diproses, metode delivery, URL https | Status jadi Dikirim, tautan tersimpan, riwayat tercatat | Sudah Tercakup (`PengirimanPesananTest`) | P1 |
| WB-SHIP-002 | `PengirimanPesananService::kirim` | Pickup Diproses tanpa URL / payload URL diabaikan | Branch | metode pick_up, tautan ada/tidak ada | Status jadi Diambil, tautan tidak wajib/tidak dipakai sesuai implementasi | Sudah Tercakup (`PengirimanPesananTest`) | P1 |
| WB-SHIP-003 | `PengirimanPesananService::selesai` | Dikirim/Diambil -> Selesai; status lain ditolak | State Transition | Dikirim, Diambil, Dibuat/Diterima/Diproses | Hanya Dikirim/Diambil bisa selesai; lainnya ValidationException | Sudah Tercakup (`PengirimanPesananTest`) | P1 |
| WB-SHIP-004 | `KirimPesananRequest::rules` + `HttpsUrl` | URL kosong/non-https/control char/terlalu panjang/valid panjang | Boundary/Security | `http://`, `https://`, URL >255, >65535, control char | Hanya https valid <= 65535 diterima | Sudah Tercakup (`PengirimanPesananTest`) | P1 |
| WB-SHIP-005 | `PengirimanPesananService` history atomicity | Insert riwayat gagal saat kirim/selesai | Error handling/Transaction | DB exception saat create history | Update status rollback, tidak ada partial transition | Sudah Tercakup (`PengirimanPesananTest`) | P1 |
| WB-SHIP-006 | `DaftarPesananController::index` | "Harus segera dikirim" hanya Diproses + tanggal hari ini WIB | Boundary Time/Filter | today WIB, yesterday/tomorrow, timezone boundary | Hanya order hari ini WIB status Diproses masuk panel | Sudah Tercakup (`DaftarPesananPhase4Test`) | P1 |
| WB-SHIP-007 | `DaftarPesananController::index/show` | Pencarian WA normalisasi, filter status, detail serialization | Branch/State | search `08..`, status filter, detail with proof/custom/tracking | Hasil sesuai filter; detail memuat field aman tanpa data privat mentah | Sudah Tercakup (`DaftarPesananPhase4Test`) | P2 |
| WB-SHIP-008 | `PesananController::lacak` | canCancel/payment attempts/custom reference URL serialization | Branch | no proof before deadline, has proof, invalid/missing reference | Flag dan serialisasi sesuai state | Sudah Tercakup (`LacakPesananTest`, `CustomKarakterReferencePembeliTest`) | P2 |

**Temuan potensial / kode rawan bug.**
- `PengirimanPesananService::kirim` memvalidasi URL lagi di service walau FormRequest sudah memvalidasi; redundan tapi aman (defense in depth).
- `DaftarPesananController::show` memuat `pembayaran` dua kali (satu lewat relasi awal `load`, satu saat mapping) — tidak salah, hanya redundan.
- `KirimPesananRequest` meng-exclude `tautan_pengiriman` untuk pickup; service juga mengabaikan. Bagus, tetapi perlu test bahwa payload pickup dengan field kosong tidak memicu error.

### 8) Pencarian, Filter & Kelola Toko Admin

**Ringkasan logika kode.** Pencarian daftar pesanan/kelola toko memakai `LIKE` pada nomor pesanan/nama pembeli dan, jika input mengandung digit, juga mencocokkan nomor WA yang dinormalisasi (`Kontak::untukPencarian/normalisasi`). Kelola toko hanya status `Dibuat`; daftar pesanan memisahkan active vs completed statuses dan mendukung filter status.

**File kode & file test terkait.**
- Kode: `app/Http/Controllers/Admin/KelolaTokoController.php`, `app/Http/Controllers/Admin/DaftarPesananController.php`, `app/Support/Kontak.php`.
- Test: `tests/Feature/Admin/DaftarPesananPhase4Test.php`.

| ID | Target (File::Method) | Kondisi / Jalur Kode | Teknik | Input / State Internal | Expected Result | Status di `tests/` | Prioritas |
|---|---|---|---|---|---|---|---|
| WB-SRCH-001 | `Kontak::normalisasi/untukPencarian` | Input `08`, `62`, `+62`, spasi/tanda hubung, kosong | Boundary/Normalization | `0812-345`, `+62812 345`, `abc` | Digit dinormalisasi ke prefix 62; input tanpa digit -> null | Belum Ada (langsung unit) | P2 |
| WB-SRCH-002 | `DaftarPesananController::applyOrderFilters` | Search nomor/nama/WA, status filter valid | Branch | keyword nama, nomor pesanan, WA lokal/internasional, status Diproses | Hasil terfilter benar | Sebagian (`DaftarPesananPhase4Test::test_pencarian_nomor_whatsapp_dinormalisasi`) | P2 |
| WB-SRCH-003 | `KelolaTokoController::index` | Search WA ternormalisasi pada status Dibuat | Branch | search WA lokal | Pesanan Dibuat cocok ditemukan | Belum Ada | P2 |
| WB-SRCH-004 | `DaftarPesananController::index` | Status filter nilai tidak dikenal / kosong | Robustness/Branch | status `Semua status` (null), status acak | Null tidak memfilter; status tak dikenal tidak boleh bocorkan data tak terduga | Belum Ada | P3 |
| WB-SRCH-005 | `applyOrderFilters` | Input search whitespace saja | Boundary | `"   "` | Trim menghasilkan string kosong? saat ini `filled` true tapi trim dilakukan manual; perilaku perlu dipastikan | Belum Ada | P3 |

**Temuan potensial / kode rawan bug.**
- `applyOrderFilters` memakai `$request->filled('search')` lalu `trim()`; string spasi akan dianggap filled oleh Laravel, tetapi setelah trim bisa jadi kosong dan tetap dipakai sebagai LIKE `%%` (efeknya no-op tapi query tetap dibuat). Minor.
- Pencarian LIKE tidak escape wildcard `%`/`_` — bukan SQL injection (parameterized), tapi secara fungsional user bisa memakai wildcard.

### 9) Berkas Privat & Keamanan Akses

**Ringkasan logika kode.** Semua file privat dilayani lewat `BerkasPrivat::response()` yang memvalidasi path prefix + segment + ekstensi, memastikan file ada dan readable, mendeteksi MIME (`finfo`/`mime_content_type`), lalu memverifikasi isi nyata (PDF header `%PDF-`, gambar via `getimagesize`). Controller bukti pembayaran menambah otorisasi owner/admin; controller referensi custom pembeli memverifikasi owner pesanan; route admin reference berada di grup admin.

**File kode & file test terkait.**
- Kode: `app/Support/BerkasPrivat.php`, `app/Support/ReferensiCustom.php`, `app/Http/Controllers/BuktiPembayaranController.php`, `app/Http/Controllers/CustomKarakterReferenceController.php`, `app/Http/Controllers/Admin/CustomKarakterReferenceController.php`, `routes/web.php`.
- Test: `tests/Feature/Pembayaran/BuktiPembayaranAccessTest.php`, `tests/Feature/CustomKarakterReferencePembeliTest.php`, `tests/Feature/Admin/CustomKarakterReferenceTest.php`, `tests/Feature/KeranjangCartTest.php`.

| ID | Target (File::Method) | Kondisi / Jalur Kode | Teknik | Input / State Internal | Expected Result | Status di `tests/` | Prioritas |
|---|---|---|---|---|---|---|---|
| WB-FILE-001 | `BerkasPrivat::isSafePath` | Path valid/invalid (`..`, `\`, absolute, null byte, wrong prefix, bad ext) | Security/Boundary | `bukti-pembayaran/1/a.pdf`, `../x`, `C:\x`, `%00` | Hanya path aman dalam prefix dengan ekstensi diizinkan yang lolos | Sebagian (beberapa kasus via feature tests) | P1 |
| WB-FILE-002 | `BerkasPrivat::mimeType/contentMatchesMime` | Ekstensi jpg tapi isi teks/PDF palsu; PDF valid; PNG valid | Content validation | file rename `.jpg`, valid pdf/png/jpg | File konten tidak cocok ditolak (null/404); konten cocok diterima | Sudah Tercakup (`BuktiPembayaranAccessTest`, `Admin/CustomKarakterReferenceTest`) | P1 |
| WB-FILE-003 | `BuktiPembayaranController::show` | Owner benar, user lain, bukti bukan milik pesanan | Security/Branch | owner, other user, mismatched pembayaran_id | Owner 200; other 403; mismatch 404 | Sudah Tercakup (`BuktiPembayaranAccessTest`) | P1 |
| WB-FILE-004 | `BuktiPembayaranController::showAdmin` | Admin vs non-admin/guest | Security | admin, pembeli, guest | Admin boleh; lainnya 403/redirect | Sudah Tercakup (`BuktiPembayaranAccessTest`) | P1 |
| WB-FILE-005 | `CustomKarakterReferenceController::show` | Owner order, pembeli lain, reference null/unsafe/missing | Security/Path | pemilik pesanan, user lain, path kosong/unsafe/tidak ada | Hanya pemilik dapat akses; invalid path 404 | Sudah Tercakup (`CustomKarakterReferencePembeliTest`) | P1 |
| WB-FILE-006 | `BerkasPrivat::response` | Header anti-sniff/cache private | Security/HTTP | file valid image/pdf | `Content-Type` sesuai, `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff` | Sudah Tercakup (`Admin/CustomKarakterReferenceTest::test_admin_can_view_private_image_reference...`) | P2 |
| WB-FILE-007 | `BerkasPrivat::mimeType` | MIME terdeteksi tapi tidak ada di allowlist | Branch | file `image/gif`/`text/plain` disimpan dengan ext diizinkan | Return null | Belum Ada | P2 |
| WB-FILE-008 | `BerkasPrivat::response` | Path lolos prefix tapi file di luar storage root via symlink | Security/Filesystem | symlink dalam disk local ke file sensitif | Harus ditolak/ditangani aman (perlu verifikasi implementasi disk/symlink) | Belum Ada | P1 |

**Temuan potensial / kode rawan bug.**
- `isSafePath()` menolak backslash dan absolute path (bagus untuk Windows path traversal), tetapi tidak mengecek symlink target. Bergantung konfigurasi storage.
- `BerkasPrivat::response()` memanggil `mimeType()` lalu `disk->response()` yang juga mendeteksi MIME; ada double work kecil tapi aman. Header Content-Type di-set ulang secara eksplisit (bagus).

### 10) Error Handling & Utilitas Sistem

**Ringkasan logika kode.** `bootstrap/app.php` mendaftarkan middleware global/alias, trust proxies, dan mengarahkan exception JSON untuk `api/*` atau `expectsJson()`. Route console mendaftarkan scheduler pembatalan expired tiap menit tanpa overlap. Utilitas penting: `Money` konversi string desimal aman ke cents, `Waktu` mendukung test-now via cache saat testing, `MetodePembayaranService` hanya mengekspos metode dengan config lengkap, dan command expiry memanggil service lalu mencetak output.

**File kode & file test terkait.**
- Kode: `bootstrap/app.php`, `routes/console.php`, `routes/web.php`, `app/Console/Commands/BatalkanPesananKedaluwarsa.php`, `config/pacotta.php`, `app/Services/MetodePembayaranService.php`, `app/Support/Money.php`, `app/Support/Waktu.php`, `app/Support/BatasPembayaran.php`.
- Test: `tests/Feature/ErrorPageTest.php`, `tests/Feature/Pembayaran/SchedulerRegistrationTest.php`, `tests/Feature/ConvertOrderPaymentTimestampsToUtcTest.php`, `tests/Unit/MetodePembayaranServiceTest.php`, `tests/Unit/MoneyTest.php`, `tests/Feature/Pembayaran/BatasPembayaranTest.php`.

| ID | Target (File::Method) | Kondisi / Jalur Kode | Teknik | Input / State Internal | Expected Result | Status di `tests/` | Prioritas |
|---|---|---|---|---|---|---|---|
| WB-SYS-001 | `bootstrap/app.php` exception rendering | 404/500/503 page | Error handling | route missing, forced runtime exception, maintenance mode | Halaman error ramah sesuai status | Sudah Tercakup (`ErrorPageTest`) | P2 |
| WB-SYS-002 | `bootstrap/app.php` `shouldRenderJsonWhen` | Request `api/*` atau `expectsJson` | Branch | endpoint API/JSON validation error | Response JSON, bukan HTML error page | Belum Ada | P2 |
| WB-SYS-003 | `Money::toCents/fromCents` | Desimal valid, ribuan/float/string, negatif, eksponen, >2 desimal, kosong | Boundary/Validation | `"10"`, `"10.5"`, `"10.50"`, `"-1"`, `"1e2"`, `"1.999"` | Nilai valid dikonversi konsisten; invalid ditolak exception | Sudah Tercakup (`MoneyTest`) | P1 |
| WB-SYS-004 | `MetodePembayaranService::daftar/instruksi` | Config lengkap/parsial/kosong/file QRIS hilang/metode unknown | Branch/Config fallback | QRIS path missing, BCA missing name/number, unknown method | Hanya metode siap pakai tampil; unknown/null aman | Sudah Tercakup (`MetodePembayaranServiceTest`) | P1 |
| WB-SYS-005 | `BatalkanPesananKedaluwarsa::handle` + scheduler | Command dijalankan, scheduler terdaftar tanpa overlap | Integration/Config | artisan command, schedule list | Command return SUCCESS dan output jumlah; scheduler everyMinute withoutOverlapping | Sebagian (`SchedulerRegistrationTest`; command behavior belum langsung) | P2 |
| WB-SYS-006 | `Waktu::sekarang` | Testing env dengan/ tanpa cache `e2e.now` | Branch/Time | cache set ISO string, cache kosong, non-testing | Mengembalikan waktu test-now UTC saat testing; now() normal saat bukan | Belum Ada | P2 |
| WB-SYS-007 | `routes/web.php` testing endpoints | Endpoint `/_e2e/*` hanya saat environment testing | Security/Environment guard | app env testing vs local/production | Route tersedia di testing, tidak tersedia di env lain | Belum Ada | P1 |

**Temuan potensial / kode rawan bug.**
- Route testing `/_e2e/time` dan `/_e2e/run-expiry-scheduler` tanpa auth/CSRF saat env testing (by design). Aman bila env benar, tapi perlu guard test regresi.
- `config/pacotta.php` menerima nilai env mentah; beberapa nilai kosong string akan diperlakukan tidak tersedia oleh service (bagus), tetapi nilai `'0'` untuk harga additional item akan dianggap "ada" oleh `trim()`/non-empty string dan bisa berarti gratis — perlu test eksplisit sesuai bisnis.
- `BatasPembayaran::untukPesanan()` memercayai `batas_pembayaran_pada` tersimpan (komentar kode sudah menyebut ini). Jika data lama inkonsisten, sistem tidak menghitung ulang; butuh test data-migration/consistency.

## 3. Rekomendasi Urutan Pengerjaan PHPUnit

Prioritas diurutkan dari risiko bisnis/keamanan tertinggi. Fokus pada test `Belum Ada` / melengkapi `Sebagian`.

### Batch 1 (Sangat Tinggi) - Keamanan file privat & expiry/payment race
- Target file test: `tests/Feature/Pembayaran/BuktiPembayaranAccessTest.php`, `tests/Feature/Admin/CustomKarakterReferenceTest.php`, `tests/Feature/CustomKarakterReferencePembeliTest.php`.
- Tambah kasus: `WB-FILE-001`, `WB-FILE-007`, `WB-FILE-008` (jika symlink feasible), path traversal/backslash/null-byte/absolute path, MIME allowlist mismatch.
- Target file test: `tests/Feature/Pembayaran/PembatalanOtomatisPhase5Test.php` / `ValidasiPembayaranTest.php`.
- Tambah kasus: `WB-PAY-006/007/008` untuk reject-setelah-deadline menghasilkan attempt Tidak Valid + order Dibatalkan (audit), dan boundary upload tepat detik deadline.

### Batch 2 (Tinggi) - Transaksi/atomicity upload & reference replacement
- Target file test: `tests/Feature/Pembayaran/UnggahBuktiPembayaranTest.php`, `tests/Feature/Pembayaran/RekonsiliasiPembayaranTest.php`, `tests/Feature/KeranjangCartTest.php`.
- Tambah kasus: `WB-PAY-004`, `WB-CART-008` dengan fault injection (mock Storage/DB exception) untuk memastikan file orphan tidak tertinggal.
- Jika perlu test unit service: `tests/Unit/PembayaranServiceTest.php` (baru) untuk simulasi exception setelah `store()`.

### Batch 3 (Tinggi) - State transition & authorization matrix
- Target file test: `tests/Feature/Admin/KelolaTokoPricingTest.php`, `tests/Feature/Pembayaran/PengirimanPesananTest.php`, `tests/Feature/Auth/AdminAuthenticationTest.php`.
- Tambah kasus: `WB-ADMREV-005`, `WB-ADMREV-007` (jika concurrency harness tersedia), `WB-SHIP-002` pickup payload kosong, `WB-MENU-007` akses route kelola-menu oleh guest/pembeli.
- Target file test: `tests/Feature/Pembayaran/KonfirmasiPembayaranTest.php` / `UnggahBuktiPembayaranTest.php`.
- Tambah kasus: `WB-PAY-010` efek middleware `PeriksaBatasPembayaran` pada show (admin vs pembeli scope).

### Batch 4 (Sedang) - Validasi boundary/config/utilitas
- Target file test: `tests/Unit/MoneyTest.php`, `tests/Unit/MetodePembayaranServiceTest.php`, `tests/Feature/Pembayaran/OrderRequestCutoffTest.php`.
- Tambah kasus: `WB-SYS-003` nilai besar/leading zero/whitespace, `WB-SYS-004` config kosong string/spasi, `WB-SYS-007` route testing tidak ada di non-testing env.
- Target file test baru: `tests/Unit/KontakTest.php` untuk `WB-SRCH-001`.

### Batch 5 (Sedang) - Search/filter & dead code regression
- Target file test: `tests/Feature/Admin/DaftarPesananPhase4Test.php`, test baru `tests/Feature/Admin/KelolaTokoSearchTest.php`.
- Tambah kasus: `WB-SRCH-002/003/004/005` untuk search kosong, status invalid, wildcard `%`/`_`, dan normalisasi WA.
- Target file test: `tests/Feature/MenuImageTest.php` / test baru `tests/Feature/ProductImageAccessTest.php`.
- Tambah kasus: `WB-MENU-003` file non-image dengan ekstensi valid, path traversal encoded.

### Batch 6 (Rendah/Sedang) - Observability & API error contract
- Target file test: `tests/Feature/ErrorPageTest.php` atau `tests/Feature/ApiExceptionRenderingTest.php` (baru).
- Tambah kasus: `WB-SYS-002` JSON exception shape untuk `api/*` dan `Accept: application/json`.
- Target file test: `tests/Feature/Pembayaran/SchedulerRegistrationTest.php`.
- Tambah kasus: command `pembayaran:batalkan-kedaluwarsa` return code/output (`WB-SYS-005`).

## Catatan Tambahan (Frontend/Non-PHP yang memengaruhi perilaku)

- Analisis ini fokus ke backend/PHPUnit sesuai scope. Ada test E2E Playwright di `tests/e2e/*.spec.ts` untuk flow UI (cart, checkout, payment, admin billing), tetapi dokumen ini tidak mengaudit logika TS/React secara mendalam.
- Route `/pemesanan` dan `/lacak-pesanan` bergantung pada serialisasi controller; perubahan bentuk payload backend dapat memutus frontend meskipun unit backend lolos.
- Endpoint `GET /pembayaran/{pesanan}` memakai middleware `batas-pembayaran` yang dapat membatalkan pesanan saat dibuka (side effect pada request baca). Ini penting untuk UX dan test idempotensi.

## Bukti Cakupan Test yang Sudah Ada (ringkas)

- Autentikasi/profil/reset: `tests/Feature/Auth/*.php`, `tests/Feature/AccountSettingsTest.php`.
- Cart/checkout/custom reference: `tests/Feature/KeranjangCartTest.php`, `tests/Feature/KeranjangCheckoutTest.php`, `tests/Feature/CustomKarakterReferencePembeliTest.php`.
- Pembayaran/expiry/validasi: `tests/Feature/Pembayaran/*.php`.
- Admin order/shipping/daftar pesanan: `tests/Feature/Admin/*.php`, `tests/Feature/Pembayaran/PengirimanPesananTest.php`.
- Katalog/menu/image: `tests/Feature/KatalogRenderTest.php`, `tests/Feature/Menu*.php`, `tests/Feature/MenuImageTest.php`, `tests/Feature/AdditionalItemTest.php`.
- Utilitas: `tests/Unit/MoneyTest.php`, `tests/Unit/MetodePembayaranServiceTest.php`.
