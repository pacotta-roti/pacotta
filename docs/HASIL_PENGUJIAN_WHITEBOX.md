# Hasil Pengujian White-Box (Ringkas)

## Metadata
- Tanggal: 2026-12-19
- Commit HEAD: b3c9cd1
- PHP: PHP 8.5.12 (cli) (NTS Visual C++ 2022 x64, built Oct 20 2026)
- Node: v25.2.0
- Catatan: PHPUnit dijalankan tanpa `--filter` karena cmd Windows bermasalah dengan karakter `|` (sesuai instruksi).

## Hasil 5 Pemeriksaan
- PHPUnit (`php artisan test --log-junit=storage/logs/junit-wb-tmp.xml`): PASS | 313 test, 312 lulus, 0 gagal, 1 skipped, 5 incomplete, 1920 assertions, durasi 37.1s.
- Vitest (`npx vitest run resources/js --reporter=json --outputFile=storage/logs/vitest-wb-tmp.json`): PASS | 80 test, 80 lulus, 0 gagal, 0 pending, 14 file test, 32/32 suite lulus, durasi 0.64s, success=True.
- PHPStan (`composer exec phpstan analyse` / `vendor/bin/phpstan analyse`): PASS | 0 error. (Run awal tanpa `--memory-limit` gagal karena PHPStan worker crash mencapai batas memori 128M; rerun read-only dengan `php -d memory_limit=512M vendor/bin/phpstan analyse --memory-limit=512M` berhasil.)
- Vite+ check (`npm run check` / `vp check`, read-only): FAIL | formatting issues ditemukan pada 23 file (per output tool). Tidak ada auto-fix yang dijalankan. Contoh file terlapor: README.md, docs/*.md/html, playwright.config.ts, resources/js/components/ecommerce/ProductGrid.tsx, resources/js/components/popups/DeleteMenuModal.tsx, resources/js/lib/format.ts, resources/js/pages/admin/kelola-menu.tsx, resources/js/types/product.ts, scripts/e2e/run.mjs, tests/e2e/account-and-reset-flow.spec.ts, tests/e2e/admin-billing-validation.spec.ts, tests/e2e/cart-ui-proof.spec.ts, tests/e2e/complete-order-flow.spec.ts, tests/e2e/deadline-and-edge-cases.spec.ts (dan file lain sesuai output vp check).
- Coverage driver (`php -m` cek Xdebug/PCOV): BELUM DIUJI | ekstensi Xdebug/PCOV tidak terpasang di PHP CLI lingkungan ini; coverage tidak dijalankan.

## Test Gagal / Skipped / Incomplete
- Tests\Unit\BerkasPrivatTest::test_response_menolak_symlink_yang_mengarah_keluar_storage_root | SKIPPED | Pembuatan symlink di Windows memerlukan privilege khusus; WB-FILE-008 diverifikasi manual/di Linux CI. (markTestSkipped)
- Tests\Unit\WaktuTest::test_wb_sys_006_sekarang_menggunakan_cache_e2e_now_saat_testing_dan_fallback_utc | INCOMPLETE | Cabang non-testing Waktu::sekarang() (tanpa cache e2e.now) tidak diverifikasi karena mengubah env runtime dapat bocor ke test lain. (markTestIncomplete; env test = testing)
- Tests\Feature\Auth\PasswordChangeTest::test_wb_auth_012_ganti_password_menghapus_token_reset_dan_mencabut_sesi_lain_bila_driver_database | INCOMPLETE | Revokasi sesi lain saat ganti password tidak diverifikasi: env test bukan SESSION_DRIVER=database. (markTestIncomplete)
- Tests\Feature\Auth\PasswordResetTest::test_reset_password_mencabut_sesi_database_bila_driver_database | INCOMPLETE | WB-AUTH-010: revokasi sesi hanya dapat diverifikasi otomatis saat SESSION_DRIVER=database; driver database terdeteksi/setup tabel sessions test belum disiapkan di test ini. (markTestIncomplete)
- Tests\Feature\MenuImageSecurityTest::test_product_image_menolak_file_dengan_ekstensi_valid_tapi_konten_bukan_gambar | INCOMPLETE | BUG/temuan WB-MENU-003: ProductImageController::show melayani file .png yang kontennya bukan gambar valid (HTTP 200). Ekspektasi aman: tolak 404/validasi MIME-konten. Kode tidak diubah. (markTestIncomplete)
- Tests\Feature\Pembayaran\RekonsiliasiPembayaranTest::test_file_bukti_penyelesaian_dibersihkan_jika_db_gagal_saat_selesaikan | INCOMPLETE | BUG/risiko #1 terkonfirmasi: file bukti penyelesaian tertinggal orphan saat DB gagal di RekonsiliasiPembayaranController::selesaikan(). Kode tidak diubah. (markTestIncomplete)

## Rekap per File / Kelas Test
- Tests\Feature\AccountSettingsTest: pass=8, fail=0, skip/incomplete=0, tests=8, assertions=45, time=0.48859600000000003s
- Tests\Feature\AdditionalItemTest: pass=4, fail=0, skip/incomplete=0, tests=4, assertions=21, time=0.138742s
- Tests\Feature\AdminWhatsappNumberTest: pass=1, fail=0, skip/incomplete=0, tests=1, assertions=10, time=0.038562s
- Tests\Feature\Admin\CustomKarakterReferenceTest: pass=6, fail=0, skip/incomplete=0, tests=6, assertions=33, time=0.487184s
- Tests\Feature\Admin\DaftarPesananPhase4Test: pass=8, fail=0, skip/incomplete=0, tests=8, assertions=183, time=0.536915s
- Tests\Feature\Admin\KelolaTokoPricingTest: pass=11, fail=0, skip/incomplete=0, tests=11, assertions=78, time=0.6810269999999999s
- Tests\Feature\Admin\KelolaTokoReviewSecurityTest: pass=4, fail=0, skip/incomplete=0, tests=4, assertions=26, time=1.531171s
- Tests\Feature\Admin\KelolaTokoSearchTest: pass=1, fail=0, skip/incomplete=0, tests=1, assertions=57, time=0.099969s
- Tests\Feature\Auth\AdminAuthenticationTest: pass=7, fail=0, skip/incomplete=0, tests=7, assertions=22, time=0.6780910000000001s
- Tests\Feature\Auth\AuthPageTest: pass=6, fail=0, skip/incomplete=0, tests=6, assertions=64, time=0.22766999999999998s
- Tests\Feature\Auth\InactiveSessionMiddlewareTest: pass=2, fail=0, skip/incomplete=0, tests=2, assertions=12, time=0.102713s
- Tests\Feature\Auth\LoginReturnUrlTest: pass=7, fail=0, skip/incomplete=0, tests=7, assertions=32, time=0.4006s
- Tests\Feature\Auth\LoginTest: pass=7, fail=0, skip/incomplete=0, tests=7, assertions=33, time=2.1918320000000002s
- Tests\Feature\Auth\PasswordChangeTest: pass=7, fail=0, skip/incomplete=1, tests=8, assertions=25, time=0.33070700000000003s
- Tests\Feature\Auth\PasswordResetTest: pass=10, fail=0, skip/incomplete=1, tests=11, assertions=52, time=0.46750200000000003s
- Tests\Feature\Auth\RegistrationTest: pass=5, fail=0, skip/incomplete=0, tests=5, assertions=24, time=0.182876s
- Tests\Feature\CheckoutRaceConditionTest: pass=2, fail=0, skip/incomplete=0, tests=2, assertions=12, time=1.072676s
- Tests\Feature\ConvertOrderPaymentTimestampsToUtcTest: pass=1, fail=0, skip/incomplete=0, tests=1, assertions=4, time=0.046412s
- Tests\Feature\CustomKarakterReferencePembeliTest: pass=6, fail=0, skip/incomplete=0, tests=6, assertions=39, time=0.7824230000000001s
- Tests\Feature\ErrorPageTest: pass=4, fail=0, skip/incomplete=0, tests=4, assertions=15, time=0.337759s
- Tests\Feature\ExampleTest: pass=1, fail=0, skip/incomplete=0, tests=1, assertions=1, time=0.135082s
- Tests\Feature\KatalogRenderTest: pass=1, fail=0, skip/incomplete=0, tests=1, assertions=10, time=0.127067s
- Tests\Feature\KeranjangCartTest: pass=28, fail=0, skip/incomplete=0, tests=28, assertions=203, time=2.7112s
- Tests\Feature\KeranjangCheckoutTest: pass=25, fail=0, skip/incomplete=0, tests=25, assertions=183, time=1.681018s
- Tests\Feature\KeranjangReferenceSecurityTest: pass=3, fail=0, skip/incomplete=0, tests=3, assertions=19, time=1.275026s
- Tests\Feature\LacakPesananTest: pass=7, fail=0, skip/incomplete=0, tests=7, assertions=96, time=0.35771600000000003s
- Tests\Feature\MenuAdditionalEligibilityTest: pass=3, fail=0, skip/incomplete=0, tests=3, assertions=13, time=0.145533s
- Tests\Feature\MenuAdditionalItemTest: pass=4, fail=0, skip/incomplete=0, tests=4, assertions=22, time=0.222024s
- Tests\Feature\MenuHargaValidationTest: pass=3, fail=0, skip/incomplete=0, tests=3, assertions=16, time=0.148008s
- Tests\Feature\MenuImageSecurityTest: pass=1, fail=0, skip/incomplete=1, tests=2, assertions=2, time=0.08468200000000001s
- Tests\Feature\MenuImageTest: pass=6, fail=0, skip/incomplete=0, tests=6, assertions=35, time=0.292413s
- Tests\Feature\MenuRouteAccessTest: pass=2, fail=0, skip/incomplete=0, tests=2, assertions=22, time=0.150392s
- Tests\Feature\Pembayaran\BatasPembayaranTest: pass=3, fail=0, skip/incomplete=0, tests=3, assertions=6, time=0.10505300000000001s
- Tests\Feature\Pembayaran\BuktiPembayaranAccessTest: pass=8, fail=0, skip/incomplete=0, tests=8, assertions=9, time=0.462509s
- Tests\Feature\Pembayaran\KonfirmasiPembayaranTest: pass=6, fail=0, skip/incomplete=0, tests=6, assertions=15, time=0.278574s
- Tests\Feature\Pembayaran\OrderRequestCutoffTest: pass=3, fail=0, skip/incomplete=0, tests=3, assertions=7, time=0.093994s
- Tests\Feature\Pembayaran\PaymentAttemptSerializationTest: pass=1, fail=0, skip/incomplete=0, tests=1, assertions=23, time=0.062845s
- Tests\Feature\Pembayaran\PembatalanOtomatisPhase5Test: pass=10, fail=0, skip/incomplete=0, tests=10, assertions=39, time=0.849639s
- Tests\Feature\Pembayaran\PembatalanOtomatisTest: pass=9, fail=0, skip/incomplete=0, tests=9, assertions=25, time=1.169833s
- Tests\Feature\Pembayaran\PembatalanPembeliTest: pass=9, fail=0, skip/incomplete=0, tests=9, assertions=26, time=0.7482080000000001s
- Tests\Feature\Pembayaran\PengirimanPesananTest: pass=13, fail=0, skip/incomplete=0, tests=13, assertions=131, time=10.310401000000002s
- Tests\Feature\Pembayaran\RekonsiliasiPembayaranTest: pass=9, fail=0, skip/incomplete=1, tests=10, assertions=31, time=2.415506s
- Tests\Feature\Pembayaran\SchedulerRegistrationTest: pass=2, fail=0, skip/incomplete=0, tests=2, assertions=5, time=0.086286s
- Tests\Feature\Pembayaran\UnggahBuktiPembayaranTest: pass=11, fail=0, skip/incomplete=0, tests=11, assertions=39, time=0.5005489999999999s
- Tests\Feature\Pembayaran\UnggahUlangBuktiTest: pass=5, fail=0, skip/incomplete=0, tests=5, assertions=27, time=0.269669s
- Tests\Feature\Pembayaran\ValidasiPembayaranTest: pass=12, fail=0, skip/incomplete=0, tests=12, assertions=50, time=0.4996499999999999s
- Tests\Feature\TestingRouteExposureTest: pass=1, fail=0, skip/incomplete=0, tests=1, assertions=10, time=0.029057s
- Tests\Unit\BerkasPrivatTest: pass=5, fail=0, skip/incomplete=1, tests=6, assertions=22, time=0.461404s
- Tests\Unit\ExampleTest: pass=1, fail=0, skip/incomplete=0, tests=1, assertions=1, time=0.427837s
- Tests\Unit\KontakTest: pass=1, fail=0, skip/incomplete=0, tests=1, assertions=10, time=0.00149s
- Tests\Unit\MetodePembayaranServiceTest: pass=5, fail=0, skip/incomplete=0, tests=5, assertions=12, time=0.14012000000000002s
- Tests\Unit\MoneyTest: pass=2, fail=0, skip/incomplete=0, tests=2, assertions=21, time=0.002837s
- Tests\Unit\WaktuTest: pass=0, fail=0, skip/incomplete=1, tests=1, assertions=2, time=0.035387s

## Catatan Temuan & Keterbatasan Singkat
- `PAY-18` — bukti lama tetap disimpan sebagai riwayat di `UnggahUlangBuktiTest.php`, bukan bug (sesuai konteks tugas).
- `CART-25` & `CART-26` — `CartController::destroy/destroyAll` belum menghapus file fisik karena `foto_referensi_path` masih dipakai bersama oleh `custom_karakter` di `PesananController` (sesuai konteks tugas).
- `ADM-23` — severity Low, dicatat saja dan kode asli tidak diubah; `AdminOrderReviewRequest` mensyaratkan `alasan_penolakan` hanya saat `action=tolak`, sedangkan `KelolaTokoController::tolak()` (baris 339) langsung membaca `validated['alasan_penolakan']` sehingga berisiko HTTP 500 `Undefined array key "alasan_penolakan"` bila `action` tidak cocok endpoint. Aman pada tampilan web normal karena tombol UI mengirim `action` sesuai endpoint. Ekspektasi lama `additional_selection` sudah usang sejak `bde5a16`.
- Bug nyata Tahap 1 (tercatat oleh test incomplete, kode tidak diubah): `RekonsiliasiPembayaranController::selesaikan()` berisiko meninggalkan file bukti penyelesaian orphan bila DB gagal setelah file disimpan (`tests/Feature/Pembayaran/RekonsiliasiPembayaranTest.php`). `ProductImageController::show()` melayani file `.png` berisi non-image dengan HTTP 200 (`tests/Feature/MenuImageSecurityTest.php`, WB-MENU-003). Hardening terkait: `BerkasPrivat::isSafePath()` masih menerima nama seperti `x.php.png` (lolos regex/ekstensi) sehingga pertahanan bergantung pada validasi konten/MIME di endpoint.
- Batas environment/uji Tahap 1-2: `WB-FILE-008` skip symlink Windows (privilege). `WB-AUTH-010` & `WB-AUTH-012` revokasi sesi DB tidak diverifikasi otomatis (`SESSION_DRIVER` bukan database / setup tabel sessions test belum disiapkan). `WB-SYS-006` cabang non-testing `Waktu::sekarang()` tidak aman diverifikasi di proses test. `WB-CHK-009` & `WB-ADMREV-007` sekuensial di SQLite single-process. `WB-SRCH-005` whitespace `"   "` di-trim lalu menjadi query kosong (`LIKE "%%"`). `WB-CART-009` menu null melempar `LogicException`.
- Cek terbaru (read-only): `CartController::store()` memakai `idempotency_key` (eksplisit atau hash dari menu/jumlah/additional/catatan/selected+hash file referensi). Bila key sudah ada, request di-lockForUpdate lalu `return false` tanpa buat baris baru dan tanpa menambah quantity; request paralel duplikat ditangkap `UniqueConstraintViolationException` lalu `back()` (file referensi baru dihapus). Artinya submit identik/duplikat tidak menggandakan baris; untuk payload identik tanpa custom, perilaku praktisnya deduplikasi (bukan penambahan quantity pada baris existing). `resources/js/pages/katalog.tsx` `handleAddToCart()` kini menampilkan error (`setAddToCartError` + prop `submitError`) saat `addItem` gagal dan tidak redirect diam-diam; key idempotensi dipertahankan untuk retry signature yang sama. `vp check` gagal formatting (23 file). Coverage Xdebug/PCOV tidak tersedia.

## Arsip Nama Test Lulus (PHPUnit, baris polos)
Tests\Feature\AccountSettingsTest::test_guest_tidak_dapat_mengakses_atau_mengubah_biodata
Tests\Feature\AccountSettingsTest::test_pengaturan_akun_merender_halaman_untuk_user_aktif
Tests\Feature\AccountSettingsTest::test_user_dapat_memperbarui_biodata_sendiri_dengan_normalisasi
Tests\Feature\AccountSettingsTest::test_user_dapat_menyimpan_emailnya_sendiri
Tests\Feature\AccountSettingsTest::test_email_user_lain_tidak_boleh_dipakai
Tests\Feature\AccountSettingsTest::test_biodata_divalidasi
Tests\Feature\AccountSettingsTest::test_riwayat_pesanan_tidak_diubah_saat_biodata_diperbarui
Tests\Feature\AccountSettingsTest::test_hapus_akun_tidak_lagi_tersedia
Tests\Feature\AdditionalItemTest::test_seeder_inserts_confirmed_prices_and_descriptions
Tests\Feature\AdditionalItemTest::test_seeder_backfills_empty_description_without_overwriting_existing_one
Tests\Feature\AdditionalItemTest::test_product_serializer_exposes_additional_item_description
Tests\Feature\AdditionalItemTest::test_price_sync_migration_updates_confirmed_prices_and_keeps_existing_description
Tests\Feature\AdminWhatsappNumberTest::test_pemesanan_receives_admin_whatsapp_number_from_configuration_normalized_for_whatsapp
Tests\Feature\Admin\CustomKarakterReferenceTest::test_admin_can_view_private_image_reference_with_private_headers
Tests\Feature\Admin\CustomKarakterReferenceTest::test_admin_can_view_private_pdf_reference
Tests\Feature\Admin\CustomKarakterReferenceTest::test_guest_non_admin_and_inactive_admin_cannot_view_reference
Tests\Feature\Admin\CustomKarakterReferenceTest::test_missing_null_unsafe_or_disallowed_reference_returns_404_for_admin
Tests\Feature\Admin\CustomKarakterReferenceTest::test_berkas_referensi_rusak_tidak_dilayani_sebagai_gambar
Tests\Feature\Admin\CustomKarakterReferenceTest::test_admin_cannot_use_reference_route_to_read_other_private_storage_files
Tests\Feature\Admin\DaftarPesananPhase4Test::test_harus_segera_dikirim_hanya_diproses_hari_ini_wib
Tests\Feature\Admin\DaftarPesananPhase4Test::test_harus_segera_dikirim_boundary_asia_jakarta_hari_ini
Tests\Feature\Admin\DaftarPesananPhase4Test::test_detail_payment_shipping_proof_custom_dan_tracking_diserialisasi_tanpa_data_privat
Tests\Feature\Admin\DaftarPesananPhase4Test::test_pencarian_nomor_whatsapp_dinormalisasi
Tests\Feature\Admin\DaftarPesananPhase4Test::test_pesanan_selesai_dipisah_ke_tabel_baru
Tests\Feature\Admin\DaftarPesananPhase4Test::test_wb_srch_002_apply_order_filters_kombinasi_search_dan_status_valid
Tests\Feature\Admin\DaftarPesananPhase4Test::test_wb_srch_004_status_kosong_vs_tak_dikenal
Tests\Feature\Admin\DaftarPesananPhase4Test::test_wb_srch_005_search_hanya_whitespace_menjadi_string_kosong_setelah_trim
Tests\Feature\Admin\KelolaTokoPricingTest::test_final_total_includes_menu_additional_shipping_and_manual_extra_cost
Tests\Feature\Admin\KelolaTokoPricingTest::test_custom_is_marked_reviewed_with_zero_price
Tests\Feature\Admin\KelolaTokoPricingTest::test_pickup_shipping_is_zero_and_custom_free_order_without_custom_can_be_approved
Tests\Feature\Admin\KelolaTokoPricingTest::test_order_rejection_requires_reason_and_is_atomic
Tests\Feature\Admin\KelolaTokoPricingTest::test_order_cannot_be_approved_twice_or_after_expiry
Tests\Feature\Admin\KelolaTokoPricingTest::test_non_admin_cannot_approve_or_reject
Tests\Feature\Admin\KelolaTokoPricingTest::test_admin_extra_cost_is_added_to_total_and_persisted
Tests\Feature\Admin\KelolaTokoPricingTest::test_existing_additional_snapshots_are_counted_but_not_editable
Tests\Feature\Admin\KelolaTokoPricingTest::test_unchanged_additional_keeps_original_snapshot_and_admin_edit_flag
Tests\Feature\Admin\KelolaTokoPricingTest::test_invalid_biaya_tambahan_is_rejected_atomically
Tests\Feature\Admin\KelolaTokoPricingTest::test_extra_cost_cannot_be_changed_after_diterima
Tests\Feature\Admin\KelolaTokoReviewSecurityTest::test_request_review_menolak_action_tidak_valid_decimal_tidak_valid_dan_pesanan_id_mismatch
Tests\Feature\Admin\KelolaTokoReviewSecurityTest::test_wb_admrev_005_pesanan_id_payload_berbeda_dari_route_param_memicu_validation_exception
Tests\Feature\Admin\KelolaTokoReviewSecurityTest::test_konfirmasi_gagal_atomik_dan_tidak_double_approve_pada_status_non_dibuat
Tests\Feature\Admin\KelolaTokoReviewSecurityTest::test_konfirmasi_rollback_atomik_jika_gagal_menulis_riwayat
Tests\Feature\Admin\KelolaTokoSearchTest::test_wb_admrev_006_dan_wb_srch_003_pencarian_kelola_toko_mencocokkan_nomor_nama_dan_whatsapp_ternormalisasi_hanya_status_dibuat
Tests\Feature\Auth\AdminAuthenticationTest::test_admin_dapat_login_di_portal_admin
Tests\Feature\Auth\AdminAuthenticationTest::test_pembeli_ditolak_di_portal_admin
Tests\Feature\Auth\AdminAuthenticationTest::test_admin_nonaktif_ditolak
Tests\Feature\Auth\AdminAuthenticationTest::test_guest_diarahkan_ke_login_admin
Tests\Feature\Auth\AdminAuthenticationTest::test_pembeli_tidak_dapat_membuka_area_admin
Tests\Feature\Auth\AdminAuthenticationTest::test_admin_dapat_membuka_area_admin
Tests\Feature\Auth\AdminAuthenticationTest::test_admin_dapat_logout
Tests\Feature\Auth\AuthPageTest::test_halaman_login_pembeli_dapat_dibuka
Tests\Feature\Auth\AuthPageTest::test_halaman_registrasi_pembeli_dapat_dibuka
Tests\Feature\Auth\AuthPageTest::test_halaman_lupa_password_pembeli_membawa_portal_pembeli
Tests\Feature\Auth\AuthPageTest::test_halaman_lupa_password_admin_membawa_portal_admin
Tests\Feature\Auth\AuthPageTest::test_halaman_reset_password_pembeli_membawa_token_dan_email
Tests\Feature\Auth\AuthPageTest::test_halaman_reset_password_admin_membawa_portal_admin
Tests\Feature\Auth\InactiveSessionMiddlewareTest::test_sesi_user_aktif_yang_dinonaktifkan_diportal_pembeli_diinvalidate_dan_diarahkan_ke_login
Tests\Feature\Auth\InactiveSessionMiddlewareTest::test_sesi_admin_aktif_yang_dinonaktifkan_diportal_admin_diinvalidate_dan_diarahkan_ke_login_admin
Tests\Feature\Auth\LoginReturnUrlTest::test_guest_returns_to_same_catalog_url_after_login_from_product_card
Tests\Feature\Auth\LoginReturnUrlTest::test_klik_plus_root_catalog_returns_to_root_catalog_after_login
Tests\Feature\Auth\LoginReturnUrlTest::test_protected_keranjang_intended_is_returned_after_login
Tests\Feature\Auth\LoginReturnUrlTest::test_safe_root_relative_and_same_origin_intended_urls_are_allowed
Tests\Feature\Auth\LoginReturnUrlTest::test_external_scheme_relative_backslash_and_invalid_intended_urls_are_rejected
Tests\Feature\Auth\LoginReturnUrlTest::test_login_page_does_not_hijack_admin_intended
Tests\Feature\Auth\LoginReturnUrlTest::test_customer_login_sanitizes_unsafe_session_intended_instead_of_redirecting_external
Tests\Feature\Auth\LoginTest::test_pembeli_dapat_login
Tests\Feature\Auth\LoginTest::test_password_salah_tidak_membuat_sesi
Tests\Feature\Auth\LoginTest::test_akun_nonaktif_tidak_dapat_login
Tests\Feature\Auth\LoginTest::test_akun_terhapus_tidak_dapat_login
Tests\Feature\Auth\LoginTest::test_admin_ditolak_di_portal_pembeli
Tests\Feature\Auth\LoginTest::test_percobaan_login_dibatasi
Tests\Feature\Auth\LoginTest::test_pembeli_dapat_logout
Tests\Feature\Auth\PasswordChangeTest::test_pembeli_dapat_mengganti_password
Tests\Feature\Auth\PasswordChangeTest::test_password_lama_salah_ditolak
Tests\Feature\Auth\PasswordChangeTest::test_password_baru_customer_minimal_delapan_karakter
Tests\Feature\Auth\PasswordChangeTest::test_password_lama_dan_password_baru_customer_wajib_diisi
Tests\Feature\Auth\PasswordChangeTest::test_admin_dapat_mengganti_password
Tests\Feature\Auth\PasswordChangeTest::test_admin_password_change_tetap_membutuhkan_password_confirmation
Tests\Feature\Auth\PasswordChangeTest::test_akun_nonaktif_tidak_dapat_mengganti_password
Tests\Feature\Auth\PasswordResetTest::test_permintaan_reset_pembeli_mengirim_email
Tests\Feature\Auth\PasswordResetTest::test_email_tidak_terdaftar_tetap_mendapat_respons_umum
Tests\Feature\Auth\PasswordResetTest::test_admin_tidak_mendapat_tautan_dari_portal_pembeli
Tests\Feature\Auth\PasswordResetTest::test_permintaan_reset_admin_mengirim_email_admin
Tests\Feature\Auth\PasswordResetTest::test_pembeli_dapat_reset_password_dengan_token_valid
Tests\Feature\Auth\PasswordResetTest::test_token_kedaluwarsa_ditolak
Tests\Feature\Auth\PasswordResetTest::test_token_portal_salah_ditolak
Tests\Feature\Auth\PasswordResetTest::test_token_hanya_dapat_dipakai_sekali
Tests\Feature\Auth\PasswordResetTest::test_admin_dapat_reset_password
Tests\Feature\Auth\PasswordResetTest::test_wb_auth_011_permintaan_reset_keempat_dengan_key_sama_ditolak_throttle
Tests\Feature\Auth\RegistrationTest::test_pembeli_dapat_mendaftar_dengan_data_valid
Tests\Feature\Auth\RegistrationTest::test_role_admin_tidak_dapat_dikirim_dari_form_registrasi
Tests\Feature\Auth\RegistrationTest::test_email_ganda_ditolak
Tests\Feature\Auth\RegistrationTest::test_password_lemah_ditolak
Tests\Feature\Auth\RegistrationTest::test_nomor_whatsapp_tidak_valid_ditolak
Tests\Feature\CheckoutRaceConditionTest::test_checkout_kedua_gagal_aman_jika_item_keranjang_sudah_terpakai
Tests\Feature\CheckoutRaceConditionTest::test_checkout_gagal_atomik_jika_insert_riwayat_gagal_setelah_pesanan_dibuat
Tests\Feature\ConvertOrderPaymentTimestampsToUtcTest::test_migration_converts_known_wib_wall_clock_to_utc_and_is_reversible_without_touching_null_or_dates
Tests\Feature\CustomKarakterReferencePembeliTest::test_pembeli_dapat_melihat_foto_referensi_keranjang_miliknya
Tests\Feature\CustomKarakterReferencePembeliTest::test_referensi_keranjang_hanya_bisa_diakses_pemilik_dan_pembeli_aktif
Tests\Feature\CustomKarakterReferencePembeliTest::test_serialisasi_keranjang_menyertakan_url_foto_referensi
Tests\Feature\CustomKarakterReferencePembeliTest::test_pembeli_dapat_melihat_foto_referensi_pesanan_miliknya
Tests\Feature\CustomKarakterReferencePembeliTest::test_foto_referensi_pesanan_tidak_bisa_diakses_pembeli_lain
Tests\Feature\CustomKarakterReferencePembeliTest::test_path_referensi_kosong_tidak_aman_atau_tidak_ada_menghasilkan_404
Tests\Feature\ErrorPageTest::test_halaman_404_menampilkan_pesan_ramah
Tests\Feature\ErrorPageTest::test_halaman_500_menampilkan_pesan_ramah_dan_tombol_coba_lagi
Tests\Feature\ErrorPageTest::test_halaman_503_menampilkan_pesan_perawatan
Tests\Feature\ErrorPageTest::test_wb_sys_002_api_atau_accept_json_merender_json_bukan_html
Tests\Feature\ExampleTest::test_returns_a_successful_response
Tests\Feature\KatalogRenderTest::test_katalog_renders_with_products_categories_and_no_login_guard_for_catalog
Tests\Feature\KeranjangCartTest::test_guest_cannot_view_or_mutate_cart
Tests\Feature\KeranjangCartTest::test_inactive_user_cannot_view_or_mutate_cart
Tests\Feature\KeranjangCartTest::test_active_user_can_view_only_own_cart_items
Tests\Feature\KeranjangCartTest::test_store_creates_cart_item_for_authenticated_user_with_valid_additional
Tests\Feature\KeranjangCartTest::test_store_applies_defaults_and_ignores_client_supplied_user_price_and_product_fields
Tests\Feature\KeranjangCartTest::test_store_rejects_invalid_quantity_menu_and_additional_data
Tests\Feature\KeranjangCartTest::test_store_rejects_unavailable_deleted_menu_inactive_or_unattached_additional
Tests\Feature\KeranjangCartTest::test_store_rejects_additional_item_attached_to_other_menu
Tests\Feature\KeranjangCartTest::test_catatan_item_dibatasi_seribu_karakter_dan_menolak_karakter_kontrol
Tests\Feature\KeranjangCartTest::test_update_quantity_additional_selected_and_notes
Tests\Feature\KeranjangCartTest::test_update_rejects_invalid_additional_and_negative_quantity_without_partial_changes
Tests\Feature\KeranjangCartTest::test_update_additional_rejects_duplicate_and_leaves_existing_pivot_selected_notes_and_price_unaffected
Tests\Feature\KeranjangCartTest::test_quantity_zero_removes_item_and_pivot_rows
Tests\Feature\KeranjangCartTest::test_set_all_selected_only_changes_current_users_selected_flags
Tests\Feature\KeranjangCartTest::test_remove_is_scoped_to_current_user
Tests\Feature\KeranjangCartTest::test_destroy_all_only_removes_current_users_items
Tests\Feature\KeranjangCartTest::test_identical_store_posts_are_idempotent_but_different_additional_creates_separate_rows
Tests\Feature\KeranjangCartTest::test_explicit_idempotency_key_reuses_the_same_cart_row_without_incrementing_quantity
Tests\Feature\KeranjangCartTest::test_duplicate_custom_design_submit_keeps_one_row_and_one_reference_file
Tests\Feature\KeranjangCartTest::test_custom_design_unchecked_does_not_require_reference_file
Tests\Feature\KeranjangCartTest::test_custom_design_checked_requires_reference_file
Tests\Feature\KeranjangCartTest::test_custom_design_checked_stores_private_reference_and_ignores_client_path
Tests\Feature\KeranjangCartTest::test_custom_design_checked_accepts_jpg_jpeg_png_and_pdf_references
Tests\Feature\KeranjangCartTest::test_custom_design_checked_rejects_unsupported_empty_and_oversized_references
Tests\Feature\KeranjangCartTest::test_uploaded_custom_reference_can_be_viewed_replaced_and_removed
Tests\Feature\KeranjangCartTest::test_custom_reference_is_private_and_owner_scoped
Tests\Feature\KeranjangCartTest::test_custom_design_unchecked_does_not_store_supplied_reference_file
Tests\Feature\KeranjangCartTest::test_wb_cart_009_serialize_item_menu_null_dan_metadata_referensi
Tests\Feature\KeranjangCheckoutTest::test_create_shows_only_selected_db_cart_items_for_current_user
Tests\Feature\KeranjangCheckoutTest::test_store_uses_selected_db_items_and_does_not_require_or_trust_client_items
Tests\Feature\KeranjangCheckoutTest::test_kitchen_note_without_custom_reference_creates_no_custom_karakter
Tests\Feature\KeranjangCheckoutTest::test_store_uses_optional_recipient_name
Tests\Feature\KeranjangCheckoutTest::test_store_recipient_name_falls_back_to_account_name
Tests\Feature\KeranjangCheckoutTest::test_wb_chk_007_kontak_fallback_ke_nomor_wa_akun_ternormalisasi
Tests\Feature\KeranjangCheckoutTest::test_wb_chk_008_custom_karakter_duplikat_atau_item_id_tak_cocok_tidak_membuat_custom_ganda
Tests\Feature\KeranjangCheckoutTest::test_store_includes_selected_additional_items_and_checks_menu_additional_item_and_active_additional
Tests\Feature\KeranjangCheckoutTest::test_store_rejects_inactive_additional_and_rolls_back_everything
Tests\Feature\KeranjangCheckoutTest::test_custom_karakter_without_photo_referensi_is_rejected
Tests\Feature\KeranjangCheckoutTest::test_failed_later_item_rolls_back_order_additional_custom_riwayat_and_cart
Tests\Feature\KeranjangCheckoutTest::test_store_rejects_additional_not_attached_to_menu
Tests\Feature\KeranjangCheckoutTest::test_store_rejects_unavailable_menu_and_does_not_remove_cart
Tests\Feature\KeranjangCheckoutTest::test_store_rejects_soft_deleted_menu_and_does_not_remove_cart
Tests\Feature\KeranjangCheckoutTest::test_store_rejects_empty_selected_cart
Tests\Feature\KeranjangCheckoutTest::test_checkout_price_uses_latest_menu_price_not_price_when_added_to_cart
Tests\Feature\KeranjangCheckoutTest::test_checkout_additional_price_uses_latest_additional_price_not_price_when_added_to_cart
Tests\Feature\KeranjangCheckoutTest::test_order_snapshot_is_not_changed_by_later_menu_or_additional_price_changes
Tests\Feature\KeranjangCheckoutTest::test_custom_karakter_item_id_matches_created_order_item_and_fields_are_preserved
Tests\Feature\KeranjangCheckoutTest::test_checked_custom_design_reference_creates_custom_karakter_without_kitchen_note
Tests\Feature\KeranjangCheckoutTest::test_catatan_custom_dibatasi_seribu_karakter_dan_menolak_karakter_kontrol
Tests\Feature\KeranjangCheckoutTest::test_checkout_rejects_unsafe_or_missing_custom_reference_and_rolls_back
Tests\Feature\KeranjangCheckoutTest::test_success_removes_only_processed_checked_items_and_pivot_rows_preserves_unchecked_and_other_users
Tests\Feature\KeranjangCheckoutTest::test_checkout_requires_auth_and_active
Tests\Feature\KeranjangCheckoutTest::test_existing_admin_checkout_restriction_is_preserved
Tests\Feature\KeranjangReferenceSecurityTest::test_reference_owner_dapat_akses_dan_non_owner_guest_inactive_ditolak
Tests\Feature\KeranjangReferenceSecurityTest::test_reference_path_tidak_aman_dan_file_hilang_menghasilkan_404
Tests\Feature\KeranjangReferenceSecurityTest::test_update_reference_membersihkan_file_baru_dan_mempertahankan_file_lama_jika_db_gagal
Tests\Feature\LacakPesananTest::test_guest_ditolak_dari_lacak_pesanan
Tests\Feature\LacakPesananTest::test_hanya_pesanan_milik_auth_user_yang_dikirim
Tests\Feature\LacakPesananTest::test_item_pesanan_diserialisasi
Tests\Feature\LacakPesananTest::test_payment_attempts_cancel_status_and_payment_methods_diserialisasi
Tests\Feature\LacakPesananTest::test_highlight_nomor_pesanan_dari_query
Tests\Feature\LacakPesananTest::test_highlight_nomor_pesanan_dari_flash_session
Tests\Feature\LacakPesananTest::test_tanpa_pesanan_orders_kosong_dan_highlight_null
Tests\Feature\MenuAdditionalEligibilityTest::test_syncer_maps_every_known_category_and_defaults_unknown_to_all
Tests\Feature\MenuAdditionalEligibilityTest::test_catalog_serializer_only_exposes_synced_eligible_additional_items
Tests\Feature\MenuAdditionalEligibilityTest::test_sync_migration_prunes_and_backfills_menu_pivots_and_cleans_cart_items
Tests\Feature\MenuAdditionalItemTest::test_seeder_syncs_additional_items_with_category_rules
Tests\Feature\MenuAdditionalItemTest::test_store_syncs_additional_items_from_category_and_ignores_additional_ids
Tests\Feature\MenuAdditionalItemTest::test_update_resyncs_additional_items_when_category_changes
Tests\Feature\MenuAdditionalItemTest::test_backfill_migration_adds_only_missing_pivots_for_every_menu_without_removing_existing_rows
Tests\Feature\MenuHargaValidationTest::test_store_menolak_harga_kosong_atau_nol
Tests\Feature\MenuHargaValidationTest::test_update_menolak_harga_kosong_atau_nol
Tests\Feature\MenuHargaValidationTest::test_store_dan_update_menerima_harga_lebih_dari_nol
Tests\Feature\MenuImageSecurityTest::test_product_image_menolak_path_traversal
Tests\Feature\MenuImageTest::test_katalog_uses_image_from_menu_directory
Tests\Feature\MenuImageTest::test_katalog_uses_fallback_when_menu_image_is_missing
Tests\Feature\MenuImageTest::test_product_image_is_served_from_menu_directory
Tests\Feature\MenuImageTest::test_product_image_is_not_served_from_old_directory
Tests\Feature\MenuImageTest::test_image_url_accepts_bare_and_menu_prefixed_filenames
Tests\Feature\MenuImageTest::test_invalid_image_paths_use_fallback
Tests\Feature\MenuRouteAccessTest::test_guest_dan_pembeli_ditolak_dari_seluruh_route_admin_kelola_menu
Tests\Feature\MenuRouteAccessTest::test_wb_menu_006_toggle_tersedia_dan_soft_delete_menu
Tests\Feature\Pembayaran\BatasPembayaranTest::test_batas_adalah_h_minus_satu_pukul_19_wib
Tests\Feature\Pembayaran\BatasPembayaranTest::test_memakai_batas_pembayaran_pada_terpenuhi_bukan_menghitung_ulang_dari_tanggal
Tests\Feature\Pembayaran\BatasPembayaranTest::test_tepat_19_wib_masih_diperbolehkan_dan_sedetik_setelahnya_ditolak
Tests\Feature\Pembayaran\BuktiPembayaranAccessTest::test_pemilik_pesanan_dapat_melihat_bukti
Tests\Feature\Pembayaran\BuktiPembayaranAccessTest::test_pembeli_lain_tidak_dapat_melihat_bukti
Tests\Feature\Pembayaran\BuktiPembayaranAccessTest::test_bukti_yang_bukan_milik_pesanan_menghasilkan_404
Tests\Feature\Pembayaran\BuktiPembayaranAccessTest::test_bukti_yang_tidak_ada_menghasilkan_404
Tests\Feature\Pembayaran\BuktiPembayaranAccessTest::test_bukti_rusak_tidak_dilayani_sebagai_gambar
Tests\Feature\Pembayaran\BuktiPembayaranAccessTest::test_admin_dapat_melihat_bukti
Tests\Feature\Pembayaran\BuktiPembayaranAccessTest::test_pembeli_tidak_dapat_mengakses_route_bukti_admin
Tests\Feature\Pembayaran\BuktiPembayaranAccessTest::test_tamu_tidak_dapat_mengakses_bukti
Tests\Feature\Pembayaran\KonfirmasiPembayaranTest::test_pembeli_dapat_konfirmasi_pesanan_diterima
Tests\Feature\Pembayaran\KonfirmasiPembayaranTest::test_konfirmasi_ditolak_untuk_status_dibuat
Tests\Feature\Pembayaran\KonfirmasiPembayaranTest::test_pembeli_lain_tidak_dapat_konfirmasi
Tests\Feature\Pembayaran\KonfirmasiPembayaranTest::test_konfirmasi_setelah_batas_ditolak_dan_pesanan_dibatalkan
Tests\Feature\Pembayaran\KonfirmasiPembayaranTest::test_show_mengirim_batas_pembayaran_wib_dan_aksi
Tests\Feature\Pembayaran\KonfirmasiPembayaranTest::test_show_ditolak_untuk_bukan_pemilik
Tests\Feature\Pembayaran\OrderRequestCutoffTest::test_order_request_boundary_18_59_59_19_00_00_19_00_01_wib
Tests\Feature\Pembayaran\OrderRequestCutoffTest::test_order_request_membuat_batas_dari_tanggal_pelaksanaan_wib_bukan_timezone_shift
Tests\Feature\Pembayaran\OrderRequestCutoffTest::test_minimal_h1_asia_jakarta
Tests\Feature\Pembayaran\PaymentAttemptSerializationTest::test_admin_menerima_semua_attempt_tanpa_raw_file_bukti_nominal_atau_referensi
Tests\Feature\Pembayaran\PembatalanOtomatisPhase5Test::test_batas_scheduler_18_59_59_19_00_00_19_00_01_wib
Tests\Feature\Pembayaran\PembatalanOtomatisPhase5Test::test_dibuat_dan_diterima_dibatalkan_hanya_saat_expired_dan_no_proof_diterima
Tests\Feature\Pembayaran\PembatalanOtomatisPhase5Test::test_diterima_tidak_dibatalkan_bila_proof_menunggu_tepat_waktu
Tests\Feature\Pembayaran\PembatalanOtomatisPhase5Test::test_diterima_dibatalkan_bila_attempt_terbaru_tidak_valid
Tests\Feature\Pembayaran\PembatalanOtomatisPhase5Test::test_diterima_dibatalkan_bila_attempt_menunggu_terbaru_terlambat
Tests\Feature\Pembayaran\PembatalanOtomatisPhase5Test::test_diterima_tidak_dibatalkan_bila_retry_menunggu_terbaru_tepat_waktu
Tests\Feature\Pembayaran\PembatalanOtomatisPhase5Test::test_status_lain_tidak_dibatalkan_dan_terminal_tidak_diulang
Tests\Feature\Pembayaran\PembatalanOtomatisPhase5Test::test_dua_scheduler_run_paralel_sekuensial_tidak_menambah_history_ganda_dan_append_only
Tests\Feature\Pembayaran\PembatalanOtomatisPhase5Test::test_riwayat_status_tidak_dapat_diubah
Tests\Feature\Pembayaran\PembatalanOtomatisPhase5Test::test_riwayat_status_tidak_dapat_dihapus
Tests\Feature\Pembayaran\PembatalanOtomatisTest::test_perintah_membatalkan_dibuat_diterima_tanpa_proof_tanpa_kedaluwarsa_attempt
Tests\Feature\Pembayaran\PembatalanOtomatisTest::test_bukti_menunggu_tepat_waktu_tidak_dibatalkan
Tests\Feature\Pembayaran\PembatalanOtomatisTest::test_attempt_tidak_valid_setelah_deadline_dibatalkan_tanpa_mengubah_attempt
Tests\Feature\Pembayaran\PembatalanOtomatisTest::test_proof_diunggah_terlambat_tidak_mengaman
Tests\Feature\Pembayaran\PembatalanOtomatisTest::test_pesanan_diproses_tidak_dibatalkan
Tests\Feature\Pembayaran\PembatalanOtomatisTest::test_pesanan_yang_belum_kedaluwarsa_tidak_dibatalkan
Tests\Feature\Pembayaran\PembatalanOtomatisTest::test_pemrosesan_berulang_idempoten
Tests\Feature\Pembayaran\PembatalanOtomatisTest::test_layanan_hanya_memproses_pesanan_milik_pembeli_tertentu
Tests\Feature\Pembayaran\PembatalanOtomatisTest::test_membuka_halaman_pembayaran_membatalkan_pesanan_kedaluwarsa
Tests\Feature\Pembayaran\PembatalanPembeliTest::test_pembeli_dapat_membatalkan_pesanan_dibuat
Tests\Feature\Pembayaran\PembatalanPembeliTest::test_pembeli_dapat_membatalkan_pesanan_diterima_sebelum_konfirmasi
Tests\Feature\Pembayaran\PembatalanPembeliTest::test_konfirmasi_tanpa_proof_tidak_menghalangi_pembatalan
Tests\Feature\Pembayaran\PembatalanPembeliTest::test_pembatalan_tidak_tersedia_setelah_proof_ditolak
Tests\Feature\Pembayaran\PembatalanPembeliTest::test_pembatalan_tidak_tersedia_saat_proof_menunggu
Tests\Feature\Pembayaran\PembatalanPembeliTest::test_pembatalan_tidak_tersedia_setelah_proof_valid
Tests\Feature\Pembayaran\PembatalanPembeliTest::test_pembeli_lain_tidak_dapat_membatalkan
Tests\Feature\Pembayaran\PembatalanPembeliTest::test_pembatalan_setelah_batas_menjadi_pembatalan_sistem
Tests\Feature\Pembayaran\PembatalanPembeliTest::test_alasan_pembatalan_dibatasi_255_karakter
Tests\Feature\Pembayaran\PengirimanPesananTest::test_delivery_diproses_menjadi_dikirim_dengan_tautan_dan_history_atomik
Tests\Feature\Pembayaran\PengirimanPesananTest::test_pick_up_diproses_menjadi_diambil_siap_diambil_dan_tidak_membutuhkan_tautan
Tests\Feature\Pembayaran\PengirimanPesananTest::test_pick_up_mengabaikan_tautan_pengiriman_dari_payload
Tests\Feature\Pembayaran\PengirimanPesananTest::test_dikirim_menjadi_selesai_setelah_handover_dengan_history_atomik
Tests\Feature\Pembayaran\PengirimanPesananTest::test_diambil_menjadi_selesai_setelah_diserahkan_dengan_history_atomik
Tests\Feature\Pembayaran\PengirimanPesananTest::test_tidak_ada_transisi_valid_dari_status_lain
Tests\Feature\Pembayaran\PengirimanPesananTest::test_delivery_membutuhkan_tautan_pengiriman_url_valid
Tests\Feature\Pembayaran\PengirimanPesananTest::test_tautan_pengiriman_panjang_diterima_tanpa_batas_255_karakter
Tests\Feature\Pembayaran\PengirimanPesananTest::test_tautan_pengiriman_melebihi_kapasitas_kolom_ditolak_dengan_pesan
Tests\Feature\Pembayaran\PengirimanPesananTest::test_duplicate_kirim_dan_selesai_tidak_menambah_history_ganda
Tests\Feature\Pembayaran\PengirimanPesananTest::test_gagal_insert_history_membatalkan_update_kirim
Tests\Feature\Pembayaran\PengirimanPesananTest::test_gagal_insert_history_membatalkan_update_selesai
Tests\Feature\Pembayaran\PengirimanPesananTest::test_bukan_admin_tidak_dapat_kirim_atau_selesai
Tests\Feature\Pembayaran\RekonsiliasiPembayaranTest::test_admin_dapat_mencatat_kasus_rekonsiliasi
Tests\Feature\Pembayaran\RekonsiliasiPembayaranTest::test_jenis_masalah_tidak_dikenal_ditolak
Tests\Feature\Pembayaran\RekonsiliasiPembayaranTest::test_bukan_admin_tidak_dapat_mencatat_kasus
Tests\Feature\Pembayaran\RekonsiliasiPembayaranTest::test_admin_dapat_menyelesaikan_kasus_dengan_bukti
Tests\Feature\Pembayaran\RekonsiliasiPembayaranTest::test_penyelesaian_wajib_menyertakan_keputusan
Tests\Feature\Pembayaran\RekonsiliasiPembayaranTest::test_admin_dapat_mengunduh_bukti_penyelesaian
Tests\Feature\Pembayaran\RekonsiliasiPembayaranTest::test_bukan_admin_tidak_dapat_mengunduh_bukti_penyelesaian
Tests\Feature\Pembayaran\RekonsiliasiPembayaranTest::test_bukti_penyelesaian_yang_tidak_ada_menghasilkan_404
Tests\Feature\Pembayaran\RekonsiliasiPembayaranTest::test_sweep_admin_membatalkan_semua_kedaluwarsa_sedangkan_pembeli_hanya_milik_sendiri
Tests\Feature\Pembayaran\SchedulerRegistrationTest::test_pembatalan_kedaluwarsa_scheduled_once_every_minute_without_overlapping
Tests\Feature\Pembayaran\SchedulerRegistrationTest::test_wb_sys_005_command_batalkan_kedaluwarsa_bisa_dijalankan_langsung
Tests\Feature\Pembayaran\UnggahBuktiPembayaranTest::test_pembeli_dapat_mengunggah_bukti
Tests\Feature\Pembayaran\UnggahBuktiPembayaranTest::test_upload_pertama_menyetel_konfirmasi_tanpa_konfirmasi_terpisah
Tests\Feature\Pembayaran\UnggahBuktiPembayaranTest::test_unggah_bukti_ditolak_untuk_status_dibuat
Tests\Feature\Pembayaran\UnggahBuktiPembayaranTest::test_unggahan_ganda_saat_menunggu_ditolak
Tests\Feature\Pembayaran\UnggahBuktiPembayaranTest::test_unggah_bukti_setelah_batas_ditolak_dan_pesanan_dibatalkan
Tests\Feature\Pembayaran\UnggahBuktiPembayaranTest::test_tipe_berkas_tidak_didukung_ditolak
Tests\Feature\Pembayaran\UnggahBuktiPembayaranTest::test_berkas_lebih_dari_lima_mb_ditolak
Tests\Feature\Pembayaran\UnggahBuktiPembayaranTest::test_metode_tanpa_konfigurasi_tidak_dapat_dipilih
Tests\Feature\Pembayaran\UnggahBuktiPembayaranTest::test_pembeli_lain_tidak_dapat_mengunggah_bukti
Tests\Feature\Pembayaran\UnggahBuktiPembayaranTest::test_metode_random_dan_mime_mismatch_ditolak
Tests\Feature\Pembayaran\UnggahBuktiPembayaranTest::test_file_dibersihkan_jika_db_gagal_setelah_file_disimpan
Tests\Feature\Pembayaran\UnggahUlangBuktiTest::test_pembeli_dapat_mengunggah_ulang_setelah_ditolak
Tests\Feature\Pembayaran\UnggahUlangBuktiTest::test_unggah_ulang_ditolak_jika_belum_ada_attempt_tidak_valid
Tests\Feature\Pembayaran\UnggahUlangBuktiTest::test_unggah_ulang_ditolak_setelah_batas_dan_pesanan_dibatalkan
Tests\Feature\Pembayaran\UnggahUlangBuktiTest::test_pembeli_lain_tidak_dapat_mengunggah_ulang
Tests\Feature\Pembayaran\UnggahUlangBuktiTest::test_unggah_ulang_menyimpan_bukti_baru_dan_bukti_lama_tetap_bisa_diakses
Tests\Feature\Pembayaran\ValidasiPembayaranTest::test_admin_dapat_menerima_bukti_valid_dan_order_langsung_diproses_dalam_satu_aksi
Tests\Feature\Pembayaran\ValidasiPembayaranTest::test_attempt_terbaru_menunggu_dapat_diterima_walaupun_admin_terlambat_jika_proof_tepat_waktu
Tests\Feature\Pembayaran\ValidasiPembayaranTest::test_admin_dapat_menolak_bukti_dengan_alasan_dan_order_tetap_diterima_tanpa_order_history
Tests\Feature\Pembayaran\ValidasiPembayaranTest::test_admin_dapat_menolak_bukti_setelah_deadline_dan_order_dibatalkan_tanpa_retry
Tests\Feature\Pembayaran\ValidasiPembayaranTest::test_penolakan_wajib_menyertakan_alasan
Tests\Feature\Pembayaran\ValidasiPembayaranTest::test_bukti_yang_sudah_diputuskan_tidak_dapat_divalidasi_ulang
Tests\Feature\Pembayaran\ValidasiPembayaranTest::test_attempt_bukan_terbaru_tidak_dapat_diputuskan
Tests\Feature\Pembayaran\ValidasiPembayaranTest::test_attempt_tidak_valid_tidak_dapat_diputuskan_ulang
Tests\Feature\Pembayaran\ValidasiPembayaranTest::test_validasi_attempt_menggunakan_order_dari_database_bukan_payload
Tests\Feature\Pembayaran\ValidasiPembayaranTest::test_order_diterima_tanpa_attempt_tidak_dapat_divalidasi
Tests\Feature\Pembayaran\ValidasiPembayaranTest::test_bukan_admin_tidak_dapat_memvalidasi_atau_menolak
Tests\Feature\Pembayaran\ValidasiPembayaranTest::test_validasi_setelah_batas_tanpa_proof_dibatalkan_dan_pesanan_dibatalkan
Tests\Feature\TestingRouteExposureTest::test_route_e2e_hanya_terdaftar_saat_environment_testing
Tests\Unit\BerkasPrivatTest::test_is_safe_path_menerima_path_valid_dalam_prefix
Tests\Unit\BerkasPrivatTest::test_is_safe_path_menolak_path_tidak_aman
Tests\Unit\BerkasPrivatTest::test_response_menolak_path_tidak_aman_dengan_404
Tests\Unit\BerkasPrivatTest::test_response_menolak_konten_mime_tidak_diizinkan
Tests\Unit\BerkasPrivatTest::test_wb_file_007_ekstensi_jpg_tapi_mime_luar_allowlist_mengembalikan_null
Tests\Unit\ExampleTest::test_that_true_is_true
Tests\Unit\KontakTest::test_wb_srch_001_normalisasi_dan_untuk_pencarian_menangani_format_nomor_dan_teks_tanpa_digit
Tests\Unit\MetodePembayaranServiceTest::test_metode_lengkap_dikembalikan_berurutan
Tests\Unit\MetodePembayaranServiceTest::test_metode_tanpa_konfigurasi_tidak_ditampilkan
Tests\Unit\MetodePembayaranServiceTest::test_tanpa_konfigurasi_semua_metode_kosong
Tests\Unit\MetodePembayaranServiceTest::test_qris_dengan_berkas_gambar_hilang_tidak_ditampilkan
Tests\Unit\MetodePembayaranServiceTest::test_metode_tidak_dikenal_mengembalikan_null
Tests\Unit\MoneyTest::test_decimal_money_is_converted_to_cents_without_float_math
Tests\Unit\MoneyTest::test_invalid_money_is_rejected
