SKPL PACOTTA | v1.6 

# **SOFTWARE REQUIREMENTS SPECIFICATION (SRS)** 

## **Proyek Digitalisasi Sistem Pemesanan Kue Pacotta** 

### **Spesifikasi Kebutuhan Perangkat Lunak (SKPL)** 

|**Atribut**|**Keterangan**|
|---|---|
|**dokumen**||
|Versi|1.6 — Draft revisi|
|Tanggal|3 Desember 2026|
|Disusun oleh|System Analyst — Tim Proyek Pacotta|
|Dokumen|SKPL Pacotta v1.5 (Markdown dan PDF); ERD rancangan kelompok; keputusan revisi 3 Desember 2026;|
|acuan|Network Diagram & PERT v1.5 (baseline usulan)|
|Status|Menunggu persetujuan pemilik usaha dan kelompok pada Bab 11|



Acuan desain, pengembangan, pengujian dan serah terima. 

1 / 75 

SKPL PACOTTA | v1.6 

## **DAFTAR ISI** 

1. BAB 1 PENDAHULUAN 

2. BAB 2 DESKRIPSI UMUM SISTEM 

3. BAB 3 KEBUTUHAN FUNGSIONAL 

4. BAB 4 KEBUTUHAN NONFUNGSIONAL 

5. BAB 5 KEBUTUHAN DATA 

6. BAB 6 ATURAN BISNIS 

7. BAB 7 USE CASE 

8. BAB 8 DIAGRAM SISTEM 

9. BAB 9 RANCANGAN DATABASE KONSEPTUAL DAN LOGIS 

10. BAB 10 TRACEABILITY MATRIX 

11. BAB 11 HAL YANG MEMERLUKAN KONFIRMASI 

Catatan versi: v1.6 mempertahankan 11 bab serta ID kebutuhan v1.5. Tambahan: empat additional item tetap, custom karakter (foto dan catatan pembeli), penetapan harga custom melalui review setelah diskusi WhatsApp, portal terpisah, email admin tetap dan reset melalui tautan email. Desain akun digabung dalam USER mengikuti ERD kelompok. Asumsi desain yang belum dikonfirmasi: custom per item kue dan bukan per pesanan; harga tambahan tetap dari master; tidak ada topping terpisah. Detail dan konfirmasi pada Bab 11. Aturan H+1 dan deadline validasi H-1 19.00 WIB tetap. 

2 / 75 

SKPL PACOTTA | v1.6 

# **BAB 1 PENDAHULUAN** 

## **1.1 Tujuan Dokumen** 

Dokumen ini mendeskripsikan kebutuhan perangkat lunak sistem digitalisasi pemesanan kue Pacotta secara terstruktur dan dapat diuji. Dokumen menjadi acuan perancang, pengembang, penguji dan evaluasi penerimaan pemangku kepentingan. 

## **1.2 Ruang Lingkup Sistem** 

- **Pembeli:** registrasi, login, logout, pemulihan kata sandi dan pengelolaan akun; katalog dan foto produk (publik; login wajib saat memesan), empat additional item tetap, custom karakter berupa foto referensi dan catatan, form dengan tanggal dan jam pelaksanaan, perhitungan harga, halaman pesanan pada akun, konfirmasi, QRIS statis, unggah bukti, pembatalan manual sebelum konfirmasi bayar, serta pembatalan otomatis oleh sistem bila batas waktu pembayaran terlewati. 

- **Admin:** login portal admin, ganti dan reset kata sandi lewat email tetap, review, edit pilihan/jumlah additional item saat Dibuat, diskusi WhatsApp dan penetapan harga custom, finalisasi harga dan penerimaan (termasuk penetapan batas waktu pembayaran), komunikasi WhatsApp manual, verifikasi bukti dan dana. 

- Basis data menyimpan menu (termasuk path foto produk), akun USER, pesanan, item, master dan detail tambahan, custom karakter, pembayaran, token reset, rekonsiliasi dan riwayat status pesanan. QRIS statis disajikan sebagai aset konfigurasi aplikasi, bukan data yang dikelola di basis data. Sistem tidak menyediakan notifikasi WhatsApp otomatis atau pencatatan pengiriman pesan. 

- **Di luar lingkup saat ini:** integrasi marketplace, pengelolaan katalog setelah serah terima, laporan penjualan, integrasi API payment gateway, QRIS dinamis, produksi/pengiriman setelah Dibayar, deadline pesanan 24 jam, pembatalan otomatis selain karena batas waktu pembayaran (BR-16 dan BR-18), serta pengingat otomatis batas waktu pembayaran. 

## **1.3 Definisi, Akronim, dan Singkatan** 

|**Istilah**|**Definisi**|
|---|---|
|SRS / SKPL|Software Requirements Specification / Spesifikasi Kebutuhan Perangkat Lunak|
|WBS / PERT /<br>AON|Work Breakdown Structure / Program Evaluation and Review Technique / Activity on Node|
|FR / NFR /<br>BR / UC|Kebutuhan fungsional / nonfungsional / aturan bisnis / use case|
|REQ / UAT /<br>ERD|Kebutuhan awal / User Acceptance Test / Entity Relationship Diagram|
|Additional<br>item|Empat pilihan tetap: lilin, pisau kue, kartu ucapan, paper bag; master harga disiapkan developer,<br>pilihan/jumlah per pesanan.|
|Custom<br>karakter|Hiasan karakter sesuai foto referensi dan catatan pembeli; harga ditentukan admin setelah diskusi<br>WhatsApp saat status Dibuat; bukan additional item.|
|Harga<br>sementara|Total menu dan tambahan tetap, belum termasuk harga custom yang belum ditetapkan; tidak dapat<br>dibayar.|
|Portal|Jalur autentikasi admin dan pembeli terpisah; menggunakan tabel USER dengan is_admin dan<br>pemeriksaan peran pada backend.|
|As-Is / To-Be|Proses lama / proses bisnis yang dirancang|
|QRIS statis|QR pembayaran tetap milik usaha yang tidak memuat nominal; pembeli memasukkan nominal sendiri<br>dan QR yang sama dipakai untuk semua pesanan. Berfungsi sebagai metode pembayaran, bukan<br>entitas data|



3 / 75 

SKPL PACOTTA | v1.6 

|**Istilah**|**Definisi**|
|---|---|
|Finalisasi|Tindakan akhir Setujui: harga dikunci, batas waktu pembayaran ditetapkan dan status menjadi<br>Diterima|
|Akun<br>pembeli|Akun terdaftar (email dan kata sandi) yang wajib dimiliki dan dipakai login oleh pembeli untuk<br>memesan; setiap pesanan terkait satu akun pembeli|
|Tanggal<br>pelaksanaan|Tanggal pesanan harus dipenuhi (pengambilan atau pengiriman) yang diisi pembeli; dasar perhitungan<br>batas waktu pembayaran, bukan tanggal pemesanan|
|Jam<br>pelaksanaan|Jam pengambilan atau pengiriman yang dipilih pembeli dalam WIB; tidak mengubah deadline H-1 pukul<br>19.00 WIB.|
|Batas waktu<br>pembayaran|Pukul 19.00 WIB pada H-1 dari tanggal pelaksanaan, ditetapkan saat Setujui; pembayaran dan<br>verifikasi wajib selesai paling lambat saat ini|
|WIB|Waktu Indonesia Barat, zona waktu Asia/Jakarta (UTC+7), acuan seluruh batas waktu|
|Bukti<br>terunggah|Bukti lolos validasi format dan tercatat; belum berarti dana terverifikasi (status Menunggu Validasi)|
|Pembayaran<br>terverifikasi|Admin memvalidasi dana, nominal dan referensi transaksi paling lambat deadline (status Dibayar);<br>lihat BR-19|
|Pembatalan<br>otomatis|Perubahan status menjadi Dibatalkan oleh sistem tanpa tindakan admin karena batas waktu<br>pembayaran terlewat|



## **1.4 Referensi** 

- SKPL Pacotta v1.5, 30 November 2026, sumber utama revisi. 

- 

- Rancangan ERD kelompok dan penjelasan additional item/custom karakter serta portal admin (3 Desember 2026). 

- SKPL Pacotta v1.0, 25 November 2026, 59 halaman (PDF sumber revisi). 

- 

- SKPL Pacotta v1.1, 26 November 2026 (draft revisi yang menjadi dasar v1.2). 

- 

- Network Diagram Pacotta Tersinkronisasi, aktivitas A–AM, 39 aktivitas. 

- 

- WBS dan WBS Dictionary; REQ-01 s.d. REQ-10 dirujuk dari SKPL sumber, belum diverifikasi terhadap berkas asli. Dokumen As-Is dan To-Be asli belum tersedia untuk verifikasi penuh. 

- Keputusan kelompok pada percakapan revisi: Diterima di akhir review, tidak ada tenggat pesanan 24 jam; QRIS statis; batas waktu pembayaran H-1 pukul 19.00 WIB dengan pembatalan otomatis; katalog dan foto produk publik; pembeli wajib login saat memesan; pembayaran dan validasi wajib selesai sebelum atau tepat pada batas; jam pelaksanaan wajib. Ketentuan toko: paling cepat H+1, pemesanan dan Setujui hanya sebelum batas pembayaran; tanpa minimum sisa waktu pembayaran. 

## **1.5 Gambaran Umum Dokumen** 

Bab 2–11 mencakup deskripsi umum, FR, NFR, data, aturan bisnis, use case, diagram, database, matriks ketertelusuran dan keputusan terbuka. 

4 / 75 

SKPL PACOTTA | v1.6 

# **BAB 2 DESKRIPSI UMUM SISTEM** 

## **2.1 Perspektif Produk** 

Website baru menggantikan alur pemesanan melalui Instagram, Linktree, PDF menu dan WhatsApp. Website berdiri sendiri, menggunakan tautan WhatsApp dan QRIS statis usaha secara manual; tidak mengklaim integrasi API. 

## **2.2 Tujuan dan Fungsi Utama Sistem** 

|**Fungsi**|**Deskripsi**|
|---|---|
|F1|Menampilkan katalog, foto produk dan harga|
|F2|Memilih menu dan empat tambahan; mengunggah foto/catatan custom karakter opsional|
|F3|Menerima, memvalidasi, menyimpan form (termasuk tanggal pelaksanaan)|
|F4|Menghitung harga dan mengunci total ketika disetujui|
|F5|Menampilkan status dan daftar pesanan pada akun pembeli yang sedang login|
|F6|Review admin, koreksi tambahan, diskusi dan tetapkan harga custom sebelum penerimaan|
|F7|Menerima/menolak pesanan|
|F8|Menyediakan tautan WhatsApp dua arah dan teks konfirmasi manual|
|F9|Menampilkan konfirmasi, batas waktu pembayaran dan QRIS statis|
|F10|Unggah bukti, validasi dana, unggah ulang|
|F11|Mengunci pesanan Dibayar dan menangani pembatalan manual serta pembatalan otomatis|
|F12|Melindungi halaman dan aksi admin|
|F13|Registrasi, login, logout, pemulihan kata sandi, pengelolaan akun dan pembatasan akses pembeli|
|F14|Menetapkan batas waktu pembayaran dan mencatat riwayat perubahan status|
|F15|Portal admin terpisah, email admin tetap, ganti dan reset password admin|



## **2.3 Karakteristik Pengguna dan Stakeholder** 

|**Pihak**|**Peran dan kebutuhan**|
|---|---|
|Pembeli|Pengguna umum; wajib memiliki akun dan login untuk memesan (katalog dan foto produk dapat dilihat<br>tanpa login); mengakses pesanan melalui akun.|
|Admin /<br>Pemilik<br>Pacotta|Pengelola usaha dan sponsor; login, review, pembayaran. Hak akses admin mencakup review,<br>penetapan harga custom, validasi, rekonsiliasi, ganti dan reset password. Email ditetapkan developer;<br>tidak ada registrasi admin publik.|
|Tim<br>pengemban<br>g|Membangun dan menguji sistem sesuai SKPL.|
|Dosen /<br>Sponsor<br>akademik|Menilai kelengkapan deliverable akademik.|



5 / 75 

SKPL PACOTTA | v1.6 

## **2.4 Lingkungan Operasional** 

|**Aspek**|**Deskripsi**|
|---|---|
|Platform|Web desktop dan mobile; browser modern.|
|Teknologi|Laravel, Tailwind CSS, HTML, CSS, JavaScript, MySQL; penjadwal tugas berkala (Laravel Task Scheduling/<br>cron, usulan implementasi) untuk pembatalan otomatis.|
|Zona waktu|Asia/Jakarta (WIB) untuk seluruh perhitungan, penyimpanan dan tampilan batas waktu.|
|Konektivitas|Internet diperlukan untuk akses publik dan WhatsApp/QRIS; pengembangan lokal.|
|Hosting|Belum ditetapkan; dibahas sebelum deployment produksi; harus mendukung penjadwal tugas berkala.|
|Layanan<br>eksternal|WhatsApp dan layanan merchant QRIS statis; akses eksternal manual, tanpa API pada baseline usulan.|



## **2.5 Batasan Sistem** 

Katalog dan foto dapat diakses tanpa akun; pengunjung tidak dapat membuat pesanan. Satu tingkat akses admin; akun pembeli hanya untuk pemesanan dan pengaksesan pesanan sendiri (tanpa verifikasi OTP atau kepemilikan email saat registrasi, tanpa fitur riwayat lanjutan seperti pemesanan ulang); tanpa fitur pengelolaan katalog, marketplace, analitik, payment gateway terintegrasi, QRIS dinamis, pembatalan otomatis selain karena batas waktu pembayaran, atau pelacakan produksi. Status Dibayar adalah akhir alur website. 

## **2.6 Asumsi dan Ketergantungan** 

|**ID**|**Asumsi / ketergantungan**|
|---|---|
|A1|PDF menu berisi harga tetap; empat tambahan tetap disiapkan dari data usaha; data serta foto produk dari<br>pemilik usaha dimasukkan sebelum peluncuran.|
|A2|Pembeli dan admin memiliki nomor WhatsApp aktif.|
|A3|Pembeli wajib registrasi dan login (keputusan revisi); identitas login berupa email dan kata sandi.|
|A4|Pesanan boleh lebih dari satu item; aturan jumlah/kapasitas perlu konfirmasi.|
|A5|Alur status mengikuti BR-01; Diterima hanya setelah finalisasi.|
|A6|Hosting publik perlu kesepakatan sebelum deployment.|
|A7|Admin memiliki akses layanan merchant QRIS statis yang mampu memeriksa mutasi dana masuk (mekanisme<br>manual perlu konfirmasi).|
|A8|Satu peran admin; email resmi diminta dari pemilik dan diprovisikan developer. Jumlah akun operasional perlu<br>konfirmasi.|
|A9|QRIS statis usaha tersedia sebagai gambar dan dipasang sebagai aset konfigurasi sebelum peluncuran; pembeli<br>memasukkan nominal sendiri sesuai total final.|
|A1<br>0|Jam server mengikuti zona waktu Asia/Jakarta dan disinkronkan; penjadwal tugas berjalan terus selama sistem<br>aktif.|
|A1<br>1|Tanggal dan jam pelaksanaan (WIB) wajib; paling cepat H+1 dan batas pembayaran harus masih di masa depan.<br>Tanggal/jam tidak dapat diubah setelah pesanan dibuat; perubahan dilakukan dengan menolak pesanan lalu<br>membuat pesanan baru.|



6 / 75 

SKPL PACOTTA | v1.6 

# **BAB 3 KEBUTUHAN FUNGSIONAL** 

Total 38 kebutuhan fungsional. FR-03 dan FR-04 direvisi untuk dua jenis kustomisasi; FR-36–FR-38 adalah tambahan v1.6 (ganti password admin, reset admin, penetapan harga custom). Referensi REQ awal mengikuti dokumen sumber; FR-26 dan FR-27 merupakan turunan kebutuhan yang perlu dikonfirmasi pada baseline WBS. FR-28 s.d. FR-33 merupakan kebutuhan baru turunan keputusan revisi v1.2 (autentikasi pembeli dan batas waktu pembayaran) dan merujuk WBS usulan 4.8 serta 4.4.4. FR-34 pemulihan kata sandi (4.8.5) dan FR-35 rekonsiliasi pembayaran (4.4.5) ditambahkan pada v1.3; lihat 10.6–10.7. 

## **3.1 Modul Menu dan Kustomisasi (WBS 4.1)** 

### **FR-01 Menampilkan Daftar Menu, Foto dan Harga** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-01 — Menampilkan Daftar Menu, Foto dan Harga|
|Referensi<br>WBS|4.1.1, 4.1.2|
|Referensi<br>REQ|REQ-02, REQ-10|
|Aktor|Pengunjung / Pembeli (tanpa atau dengan login)|
|Kondisi<br>awal|Data menu telah tersedia. Halaman utama, katalog dan detail produk dapat dibuka tanpa login.|
|Perilaku<br>sistem|Sistem menampilkan nama, foto produk, deskripsi, kategori, harga dasar dan ketersediaan sesuai data<br>Pacotta. Jika foto belum tersedia, tampilkan gambar pengganti. Pengunjung dapat membuka detail<br>produk; tombol Pesan mengarahkan ke login bila belum memiliki sesi.|
|Hasil /<br>kriteria<br>penerimaa<br>n|Nama, foto dan harga sesuai produk; gambar pengganti tampil bila foto tidak tersedia; menu tidak<br>tersedia tidak dapat dipesan; katalog kosong menampilkan pesan informatif. Katalog/detail dapat dibuka<br>tanpa login; klik Pesan tanpa sesi mengarahkan ke login (FR-33).|



### **FR-02 Memilih Menu** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-02 — Memilih Menu|
|Referensi<br>WBS|4.1.1|
|Referensi<br>REQ|REQ-02|
|Aktor|Pembeli|
|Kondisi<br>awal|Daftar menu tampil; pembeli telah login.|
|Perilaku<br>sistem|Pembeli memilih satu atau lebih menu dan jumlah tiap item. Sistem mencatat pilihan dan menghitung<br>ulang ringkasan. Bila belum login saat menekan Pesan, sistem mengarahkan pembeli ke login atau<br>registrasi, lalu setelah login kembali ke produk yang dipilih. Tidak ada pesanan yang tersimpan sebelum<br>login.|
|Hasil /<br>kriteria<br>penerima<br>an|Jumlah bilangan bulat minimal 1; menu tidak tersedia ditolak oleh server; request tanpa sesi pembeli<br>ditolak.|



7 / 75 

SKPL PACOTTA | v1.6 

### **FR-03 Memilih Additional Item** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-03 — Memilih Additional Item|
|Referensi<br>WBS|4.1.3|
|Referensi<br>REQ|REQ-02 (pemetaan turunan, perlu verifikasi)|
|Aktor|Pembeli|
|Kondisi awal|Menu dipilih; pembeli login.|
|Perilaku<br>sistem|Pilih opsional satu atau lebih dari empat jenis tetap: lilin, pisau kue, kartu ucapan, paper bag. Jumlah<br>bilangan bulat positif per jenis; harga satuan diambil dari master oleh server. Tidak ada input jenis<br>bebas.|
|Hasil / kriteria<br>penerimaan|Tanpa tambahan boleh lanjut; jenis selain empat atau harga dari klien ditolak; pilihan tersimpan per<br>pesanan.|



### **FR-04 Mengirim Referensi Custom Karakter** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-04 — Mengirim Referensi Custom Karakter|
|Referensi<br>WBS|4.1.3|
|Referensi<br>REQ|REQ-02 (pemetaan turunan, perlu verifikasi)|
|Aktor|Pembeli|
|Kondisi<br>awal|Menu dipilih; pembeli login.|
|Perilaku<br>sistem|Jika menginginkan hiasan karakter, pembeli mengunggah satu foto referensi dan catatan opsional untuk<br>item kue yang dipilih. Pembeli tidak mengisi harga. Foto privat; harga belum ditetapkan (NULL). Satu<br>custom per baris item merupakan asumsi desain; untuk desain berbeda buat baris item terpisah.|
|Hasil /<br>kriteria<br>penerima<br>an|Custom opsional; jika dipilih foto wajib dan lolos validasi; catatan tampil pada admin; harga tidak dapat<br>diisi pembeli; tanpa custom boleh lanjut.|



## **3.2 Modul Form Pesanan dan Harga (WBS 4.2)** 

### **FR-05 Mengisi Form Pesanan** 

|**Atrib**|**Detail**|
|---|---|
|**ut**||
|ID /|FR-05 — Mengisi Form Pesanan|
|Nama||
|Refer<br>ensi|4.2.1|
|WBS||
|Refer|REQ-01|
|ensi<br>REQ||
|Aktor|Pembeli|



8 / 75 

SKPL PACOTTA | v1.6 

|**Atrib**<br>**ut**|**Detail**|
|---|---|
|Kondi<br>si<br>awal|Pembeli telah login; minimal satu menu dipilih.|
|Perila<br>ku<br>siste<br>m|Form mencakup nama, nomor WhatsApp aktif (terisi awal dari akun pembeli; nilai yang disimpan pada<br>pesanan berupa salinan saat pemesanan), item dan jumlah, additional item dari empat pilihan dan foto/<br>catatan custom karakter jika ada, metode delivery/pick up, alamat untuk delivery, serta tanggal dan jam<br>pelaksanaan pesanan (pengambilan atau pengiriman, WIB) yang wajib diisi karena menjadi dasar batas waktu<br>pembayaran (BR-16). Sistem hanya menawarkan tanggal minimal H+1 dengan batas pembayaran yang masih<br>di masa depan (BR-17); tanggal besok tidak dapat dipilih mulai pukul 19.00 WIB.|
|Hasil /<br>kriteri<br>a<br>pener<br>imaan|Nama, WhatsApp, minimal satu item, metode, tanggal dan jam pelaksanaan serta alamat jika delivery wajib<br>terisi.|



### **FR-06 Validasi Form Pesanan** 

|**Atribut**|**Detail**|
|---|---|
|ID /<br>Nama|FR-06 — Validasi Form Pesanan|
|Referens<br>i WBS|4.2.1, 4.2.2|
|Referens<br>i REQ|REQ-01|
|Aktor|Sistem|
|Kondisi<br>awal|Pembeli mengirim form.|
|Perilaku<br>sistem|Backend memeriksa sesi pembeli, data wajib, nomor WhatsApp format internasional, jumlah, menu, empat<br>tambahan dan foto custom yang sah, alamat delivery, tanggal dan jam pelaksanaan (minimal H+1 dari<br>tanggal pemesanan; waktu server sebelum deadline H-1 pukul 19.00 WIB; jam valid HH:mm dalam WIB)<br>dan harga dari basis data; pesan kesalahan spesifik.|
|Hasil /<br>kriteria<br>penerim<br>aan|Data tidak sah tidak tersimpan; input valid dipertahankan saat terjadi kesalahan; tanggal pelaksanaan<br>yang tidak memenuhi BR-17 ditolak dengan pesan spesifik. Tanggal besok dapat dipilih sebelum pukul<br>19.00 WIB hari ini; pada atau setelah pukul 19.00 WIB, tanggal paling cepat lusa.|



### **FR-07 Membuat dan Menyimpan Pesanan** 

|**Atribut**|**Detail**|
|---|---|
|ID /<br>Nama|FR-07 — Membuat dan Menyimpan Pesanan|
|Referensi<br>WBS|4.2.2, 4.2.3|
|Referensi<br>REQ|REQ-01, REQ-07|
|Aktor|Pembeli, Sistem|
|Kondisi<br>awal|Form valid; pembeli telah login.|



9 / 75 

SKPL PACOTTA | v1.6 

|**Atribut**|**Detail**|
|---|---|
|Perilaku|Simpan pesanan dan item secara atomik dengan status Dibuat, nomor pesanan unik, dan keterkaitan ke|
|sistem|akun pembeli yang sedang login (pembeli_id FK USER); simpan pilihan tambahan dan custom berharga<br>NULL secara atomik; catat riwayat status awal. Tampilkan nomor pesanan dan tautan ke halaman pesanan<br>pada akun pembeli.|
|Hasil /<br>kriteria<br>penerima|Satu pengiriman logis menghasilkan satu pesanan; pesanan terkait akun pembeli yang login dan hanya<br>dapat dibuka oleh akun tersebut atau admin; akun lain tidak dapat membuka data.|
|an||



### **FR-26 Menghitung Total Harga Otomatis** 

|**Atribut**|**Detail**|
|---|---|
|ID /<br>Nama|FR-26 — Menghitung Total Harga Otomatis|
|Referensi<br>WBS|4.2.2, 4.3.3|
|Referensi<br>REQ|Turunan REQ-01/02/04|
|Aktor|Sistem|
|Kondisi<br>awal|Item menu sah; sebelum finalisasi.|
|Perilaku<br>sistem|Total sementara = jumlah × snapshot harga menu + jumlah × snapshot harga additional item + harga<br>custom yang telah ditetapkan (total per baris item) + ongkir jika berlaku. Custom berharga NULL ditandai<br>belum termasuk; total tidak final. Saat Setujui seluruh custom harus sudah dihargai; kunci total dan rincian<br>secara atomik.|
|Hasil /<br>kriteria<br>penerima<br>an|Contoh ilustratif: 2 × 50.000 + 2 × 5.000 + 25.000 = Rp135.000 sebelum ongkir. Harga custom NULL<br>tidak dianggap gratis; manipulasi harga ditolak; finalisasi gagal jika harga custom belum lengkap.|



## **3.3 Modul Review Admin (WBS 4.3)** 

### **FR-09 Melihat Daftar Pesanan Masuk** 

|**Atribut**|**Detail**|
|---|---|
|ID /<br>Nama|FR-09 — Melihat Daftar Pesanan Masuk|
|Referen<br>si WBS|4.3.1|
|Referen<br>si REQ|REQ-03, REQ-04|
|Aktor|Admin|
|Kondisi<br>awal|Admin terautentikasi.|
|Perilaku<br>sistem|Tampilkan daftar pesanan, nama, tanggal pesanan, tanggal dan jam pelaksanaan, status dan ringkasan;<br>detail mencakup akun pembeli terkait, item, foto/catatan custom, harga custom belum ditetapkan atau<br>final, additional item, total sementara, serta batas pembayaran dan riwayat status bila ada; tandai pesanan<br>Menunggu Validasi yang mendekati deadline untuk prioritas pemeriksaan.|



10 / 75 

SKPL PACOTTA | v1.6 

|**Atribut**|**Detail**|
|---|---|
|Hasil /|Admin dapat membuka pesanan yang tercatat; daftar kosong memiliki pesan informatif; pesanan|
|kriteria<br>penerim<br>aan|mendekati deadline ditandai untuk prioritas validasi.|



### **FR-10 Menerima Pesanan** 

|**Atribut**|**Detail**|
|---|---|
|ID /<br>Nama|FR-10 — Menerima Pesanan|
|Referen<br>si WBS|4.3.2|
|Referen<br>si REQ|REQ-03|
|Aktor|Admin|
|Kondisi<br>awal|Admin login; status Dibuat; kapasitas diperiksa; diskusi harga custom (jika ada) selesai.|
|Perilaku<br>sistem|Admin meninjau pilihan tambahan; menetapkan seluruh harga custom melalui FR-38 setelah diskusi WA.<br>Setujui adalah tindakan akhir: validasi harga dan status, hitung ulang, kunci rincian, simpan waktu finalisasi<br>dan deadline H-1 pukul 19.00 WIB, ubah status Diterima dan catat riwayat dalam satu transaksi. Setujui<br>hanya sebelum deadline; tidak ada minimum sisa waktu. Tautan konfirmasi final tersedia setelah Diterima.|
|Hasil /<br>kriteria<br>peneri<br>maan|Selama review/negosiasi tetap Dibuat. Jika custom belum dihargai, kapasitas belum diperiksa, pesanan<br>dibatalkan atau deadline tercapai, Setujui ditolak. Setelah Diterima harga tidak dapat diedit.|



### **FR-11 Menolak Pesanan** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-11 — Menolak Pesanan|
|Referensi WBS|4.3.2|
|Referensi REQ|REQ-03|
|Aktor|Admin|
|Kondisi awal|Admin login; status Dibuat.|
|Perilaku sistem|Admin mengisi alasan dan mengonfirmasi penolakan; sistem mengubah status menjadi Ditolak,<br>mencatat riwayat status dan menampilkan alasan kepada pembeli.|
|Hasil / kriteria<br>penerimaan|Alasan kosong atau status selain Dibuat ditolak; alasan tersimpan.|



### **FR-12 Mengedit Pilihan Additional Item** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-12 — Mengedit Pilihan Additional Item|
|Referensi<br>WBS|4.3.3|
|Referensi|REQ-04|
|REQ||
|Aktor|Admin|



11 / 75 

SKPL PACOTTA | v1.6 

|**Atribut**|**Detail**|
|---|---|
|Kondisi<br>awal|Admin login; status Dibuat.|
|Perilaku<br>sistem|Admin dapat menambah/menghapus pilihan atau mengoreksi jumlah hanya dari empat jenis tetap,<br>berdasarkan konfirmasi dengan pembeli bila ada perubahan. Harga satuan snapshot berasal dari master,<br>bukan hasil negosiasi custom. Tidak dapat membuat jenis baru atau mengelola master.|
|Hasil /<br>kriteria|Jenis di luar daftar ditolak; total diperbarui, status tetap Dibuat; setelah Diterima seluruh edit ditolak.|
|penerimaa<br>n||



### **FR-38 Menetapkan Harga Custom Karakter** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-38 — Menetapkan Harga Custom Karakter|
|Referensi<br>WBS|4.3.4 (usulan)|
|Referensi<br>REQ|Keputusan revisi v1.6|
|Aktor|Admin|
|Kondisi<br>awal|Pesanan Dibuat; foto/catatan tersedia; diskusi manual WA telah dilakukan.|
|Perilaku<br>sistem|Admin menentukan harga total custom per baris item dan mencatat waktu serta identitas penetap. Nilai<br>awal NULL, nilai 0 hanya jika admin secara eksplisit menetapkan gratis. Harga dapat direvisi sebelum<br>Setujui; sistem menghitung ulang total sementara. Pada Setujui harga menjadi final dan terkunci.|
|Hasil /<br>kriteria<br>penerima<br>an|Pembeli tidak dapat mengisi harga; jika masih NULL Setujui gagal; nilai nonnegatif dan penetap admin<br>wajib; harga dan foto tidak berubah setelah Diterima.|



## **3.4 Modul Pembayaran (WBS 4.4)** 

### **FR-13 Menampilkan Halaman Konfirmasi Pembayaran** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-13 — Menampilkan Halaman Konfirmasi Pembayaran|
|Referensi<br>WBS|4.4.1|
|Referensi<br>REQ|REQ-05, REQ-06|
|Aktor|Pembeli|
|Kondisi<br>awal|Pembeli login dan pemilik pesanan; status Diterima; total final terkunci; batas pembayaran belum<br>terlewat.|
|Perilaku<br>sistem|Tampilkan detail, nominal final, batas waktu pembayaran (tanggal dan jam WIB) dan pilihan Jadi<br>Memesan atau Batalkan sebelum konfirmasi bayar. Ketika pembeli memilih Jadi Memesan, simpan waktu<br>konfirmasi dan tampilkan QRIS statis beserta petunjuk pembayaran (FR-27).|
|Hasil /<br>kriteria<br>penerimaa<br>n|Tidak dapat membayar sebelum status Diterima; jumlah tidak dapat diedit; QRIS statis tidak ditampilkan<br>sebelum konfirmasi; batas waktu yang tampil sama dengan nilai tersimpan; halaman tidak dapat dipakai<br>membayar setelah pesanan Dibatalkan.|



12 / 75 

SKPL PACOTTA | v1.6 

### **FR-14 Mengunggah Bukti Pembayaran** 

|**Atribut**|**Detail**|
|---|---|
|ID /<br>Nama|FR-14 — Mengunggah Bukti Pembayaran|
|Referensi<br>WBS|4.4.1|
|Referensi<br>REQ|REQ-05|
|Aktor|Pembeli|
|Kondisi<br>awal|Pembeli login dan pemilik pesanan; Diterima; telah konfirmasi; waktu server belum melewati batas<br>pembayaran.|
|Perilaku<br>sistem|Terima file bukti sesuai jenis/ukuran yang disepakati; simpan privat, kaitkan dengan pesanan; ubah status<br>Menunggu Validasi secara atomik, dengan pemeriksaan status dan batas waktu dalam transaksi yang<br>sama. Unggahan hanya mencatat bukti; pembayaran belum berhasil sampai admin memvalidasi dana<br>sebelum atau tepat pada batas (BR-19).|
|Hasil /<br>kriteria<br>penerim<br>aan|File valid tersimpan dan status berubah; file salah tidak mengubah status; unggahan ganda saat<br>menunggu ditolak; unggahan setelah batas pembayaran atau pada pesanan Dibatalkan ditolak.|



### **FR-15 Memvalidasi Bukti Pembayaran** 

|**Atrib**<br>**ut**|**Detail**|
|---|---|
|ID /<br>Nama|FR-15 — Memvalidasi Bukti Pembayaran|
|Refer<br>ensi<br>WBS|4.4.2|
|Refer<br>ensi<br>REQ|REQ-05|
|Aktor|Admin|
|Kondi<br>si<br>awal|Login; status Menunggu Validasi; terdapat bukti aktif; waktu server paling lambat batas pembayaran.|
|Perila<br>ku<br>siste<br>m|Admin memeriksa bukti dan dana yang benar-benar masuk di penyedia QRIS, mencocokkan nominal dengan<br>total final (QRIS statis tidak mengunci nominal), identitas transaksi dan memastikan referensi belum dipakai<br>untuk pesanan lain. Valid: simpan nominal, referensi unik, waktu validasi, status Dibayar dan riwayat status.<br>Tidak valid: alasan wajib, status Bukti Tidak Valid. Validasi hanya boleh selesai (perubahan status atomik)<br>paling lambat batas pembayaran; transaksi yang melewati batas atau sudah Dibatalkan ditolak. Dana<br>terlambat atau dana yang sudah masuk sebelum pembatalan ditangani melalui FR-35.|
|Hasil /<br>kriteri<br>a<br>pener<br>imaan|Bukti screenshot saja tidak cukup; nominal berbeda/duplikat tidak dapat dinyatakan valid; hanya satu<br>pembayaran valid per pesanan; validasi setelah deadline ditolak.|



### **FR-16 Mengunci Pesanan Setelah Pembayaran Valid** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-16 — Mengunci Pesanan Setelah Pembayaran Valid|



13 / 75 

SKPL PACOTTA | v1.6 

|**Atribut**|**Detail**|
|---|---|
|Referensi WBS|4.4.2|
|Referensi REQ|REQ-05|
|Aktor|Sistem|
|Kondisi awal|Pembayaran valid.|
|Perilaku sistem|Simpan status Dibayar dan penguncian akhir secara atomik; tolak edit, pembatalan (oleh pembeli<br>maupun sistem) dan unggah tambahan.|
|Hasil / kriteria<br>penerimaan|Tidak ada perubahan isi maupun nominal setelah Dibayar, termasuk lewat request langsung.|



### **FR-17 Mengunggah Ulang Bukti Pembayaran Tidak Valid** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-17 — Mengunggah Ulang Bukti Pembayaran Tidak Valid|
|Referensi<br>WBS|4.4.3|
|Referensi<br>REQ|REQ-06|
|Aktor|Pembeli|
|Kondisi<br>awal|Pembeli login dan pemilik pesanan; status Bukti Tidak Valid; waktu server belum melewati batas<br>pembayaran.|
|Perilaku<br>sistem|Tampilkan alasan dan izinkan unggah bukti baru pada pesanan yang sama; simpan riwayat bukti lama;<br>kembali Menunggu Validasi. Unggah ulang hanya sampai batas pembayaran; setelah batas, pesanan<br>dibatalkan otomatis (BR-18), termasuk jika bukti belum valid. Pembeli dapat menghubungi admin untuk<br>rekonsiliasi.|
|Hasil /<br>kriteria<br>penerima<br>an|ID pesanan tetap; percobaan lama tetap tersimpan; hanya satu bukti aktif menunggu pemeriksaan;<br>unggah ulang setelah batas ditolak.|



### **FR-18 Pembeli Membatalkan Pesanan** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-18 — Pembeli Membatalkan Pesanan|
|Referensi<br>WBS|4.4.1, 4.5.1|
|Referensi<br>REQ|REQ-05|
|Aktor|Pembeli|
|Kondisi<br>awal|Pembeli login dan pemilik pesanan; status Dibuat atau Diterima sebelum konfirmasi bayar.|
|Perilaku<br>sistem|Tampilkan konfirmasi pembatalan; ubah status Dibatalkan bila syarat masih valid; catat pembatalan oleh<br>Pembeli beserta riwayat status. Setelah konfirmasi/QRIS statis diperlihatkan, pembatalan mandiri tidak<br>tersedia; arahkan ke admin untuk rekonsiliasi (usulan kebijakan Bab 11).|
|Hasil /<br>kriteria<br>penerimaa<br>n|Pesanan Dibatalkan tidak dapat direview, dibayar atau diterima lagi; request tidak sah ditolak;<br>pembatalan otomatis hanya mengikuti batas waktu pembayaran (FR-32), bukan tenggat 24 jam.|



14 / 75 

SKPL PACOTTA | v1.6 

### **FR-27 Menampilkan QRIS Statis dan Petunjuk Pembayaran** 

|**Atribut**|**Detail**|
|---|---|
|ID /<br>Nama|FR-27 — Menampilkan QRIS Statis dan Petunjuk Pembayaran|
|Referen<br>si WBS|4.4.1 (usulan perluasan)|
|Referen<br>si REQ|Turunan REQ-05|
|Aktor|Pembeli, Sistem|
|Kondisi<br>awal|Pembeli login dan pemilik pesanan; status Diterima; total terkunci; pembeli telah memilih Jadi Memesan;<br>batas pembayaran belum terlewat.|
|Perilaku<br>sistem|Sistem menampilkan gambar QRIS statis usaha (aset konfigurasi aplikasi, bukan data pesanan), nominal<br>final yang harus dimasukkan pembeli, batas pembayaran, petunjuk mencantumkan nomor pesanan bila<br>aplikasi pembayaran mendukung, dan petunjuk mengunggah bukti segera setelah membayar. Tidak ada<br>QRIS per pesanan, tidak ada masa berlaku QR dan tidak ada integrasi API pada baseline ini.|
|Hasil /<br>kriteria<br>penerim<br>aan|QRIS statis tampil hanya setelah konfirmasi dan hanya pada pesanan milik akun yang login; nominal final<br>yang ditampilkan sama dengan total terkunci; tidak ada entitas atau tabel khusus QRIS pada basis data.|



### **FR-32 Pembatalan Otomatis karena Melewati Batas Waktu Pembayaran** 

|**Atrib**<br>**ut**|**Detail**|
|---|---|
|ID /<br>Nama|FR-32 — Pembatalan Otomatis karena Melewati Batas Waktu Pembayaran|
|Refere<br>nsi<br>WBS|4.4.4 (usulan)|
|Refere<br>nsi<br>REQ|Turunan keputusan revisi v1.2|
|Aktor|Sistem|
|Kondis<br>i awal|Pesanan berstatus Diterima, Menunggu Validasi atau Bukti Tidak Valid; batas pembayaran telah ditetapkan;<br>waktu server melewati batas dan belum Dibayar.|
|Perila<br>ku<br>siste<br>m|Penjadwal sistem berjalan berkala dan pemeriksaan saat pesanan diakses menjalankan aturan yang sama.<br>Dalam satu transaksi dengan penguncian baris, bila status masih Diterima, Menunggu Validasi atau Bukti<br>Tidak Valid dan batas telah terlewat, sistem mengubah status menjadi Dibatalkan, mencatat waktu<br>pembatalan, pelaku Sistem dan alasan, serta menambahkan riwayat status. Pesanan Dibayar tepat waktu<br>tidak dibatalkan; bukti Menunggu yang belum diputuskan ditandai Kedaluwarsa (bukan valid), dan dana<br>masuk ditangani FR-35. Tidak diperlukan tindakan admin.|
|Hasil /<br>kriteri<br>a<br>peneri<br>maan|Pesanan Diterima, Menunggu Validasi atau Bukti Tidak Valid setelah H-1 pukul 19.00 WIB menjadi Dibatalkan<br>otomatis dan tercatat pada riwayat; pesanan Dibayar tepat waktu tidak dibatalkan; pemrosesan berulang<br>tidak menghasilkan riwayat ganda; unggahan setelah pembatalan ditolak.|



### **FR-35 Rekonsiliasi Pembayaran Manual** 

|**Atribut**|**Detail**|
|---|---|
|ID /|FR-35 — Rekonsiliasi Pembayaran Manual|
|Nama||



15 / 75 

SKPL PACOTTA | v1.6 

|**Atribut**|**Detail**|
|---|---|
|Referen<br>si WBS|4.4.5|
|Referen<br>si REQ|Turunan keputusan v1.3|
|Aktor|Pembeli, Admin|
|Kondisi<br>awal|Pembeli melapor pembayaran terlambat, dana masuk tetapi pesanan dibatalkan, kurang/lebih bayar atau<br>pembayaran ganda.|
|Perilaku<br>sistem|Tautan bantuan FR-24 membawa nomor pesanan; admin memeriksa mutasi merchant dan mencatat kasus,<br>nominal dana, referensi transaksi, keputusan, tindakan refund/koreksi manual, waktu dan bukti<br>penyelesaian. Kekurangan/kelebihan tidak dianggap valid sebelum diselesaikan sesuai kebijakan dan<br>sebelum batas. Setelah batas, pesanan tetap Dibatalkan; pengembalian dana dilakukan di luar website.|
|Hasil /<br>kriteria<br>penerim<br>aan|Kasus dapat dicatat dan ditelusuri; dana yang sama tidak divalidasi dua kali; refund tercatat tanpa<br>mengaktifkan kembali pesanan; pembeli melihat arahan bantuan. Kebijakan nominal/waktu refund harus<br>disahkan pemilik usaha.|



## **3.5 Modul Status dan Konfirmasi (WBS 4.5)** 

### **FR-19 Menampilkan Status Pesanan kepada Pembeli** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-19 — Menampilkan Status Pesanan kepada Pembeli|
|Referensi<br>WBS|4.5.2|
|Referensi<br>REQ|REQ-07|
|Aktor|Pembeli|
|Kondisi<br>awal|Pembeli login dan pemilik pesanan.|
|Perilaku<br>sistem|Tampilkan daftar pesanan milik akun serta status terkini, detail, total, batas pembayaran (bila ada),<br>alasan penolakan/bukti tidak valid/pembatalan (termasuk pembatalan otomatis) dan tindakan yang<br>sesuai status; dapat dibuka kembali kapan saja setelah login.|
|Hasil /<br>kriteria<br>penerimaa<br>n|Akun lain atau pengguna tanpa login tidak dapat membuka data pesanan (respons tidak membocorkan<br>keberadaan pesanan); status sesuai basis data.|



### **FR-20 Logika Perpindahan Status Pesanan** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-20 — Logika Perpindahan Status Pesanan|
|Referensi<br>WBS|4.5.1|
|Referensi<br>REQ|REQ-07|
|Aktor|Sistem|
|Kondisi<br>awal|Pesanan telah tercatat.|



16 / 75 

SKPL PACOTTA | v1.6 

|**Atribut**|**Detail**|
|---|---|
|Perilaku|Backend menegakkan transisi BR-01, otorisasi (pembeli pemilik, admin atau sistem) dan kondisi|
|sistem|tambahan, termasuk penguncian harga dan batas pembayaran; setiap perubahan status dicatat pada<br>riwayat status; status final tidak dapat berubah melalui alur normal.|
|Hasil /<br>kriteria<br>penerimaa<br>n|Semua transisi sah berjalan dan tercatat; transisi ilegal dan benturan request ditolak.|



### **FR-21 Konfirmasi Pesanan Diterima oleh Admin** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-21 — Konfirmasi Pesanan Diterima oleh Admin|
|Referensi<br>WBS|4.5.3|
|Referensi<br>REQ|REQ-08|
|Aktor|Admin, Sistem|
|Kondisi<br>awal|Status Diterima setelah finalisasi.|
|Perilaku<br>sistem|Sistem menyediakan ringkasan nomor pesanan, nominal final, batas waktu pembayaran, kewajiban<br>validasi sebelum batas dan tautan ke halaman pesanan (memerlukan login pembeli) sebagai teks pesan;<br>admin meninjau dan mengirim secara manual di WhatsApp.|
|Hasil /<br>kriteria<br>penerimaa<br>n|Teks konfirmasi sesuai pesanan, memuat batas waktu pembayaran dan kewajiban validasi sebelum<br>batas; tautan tidak memuat kredensial atau token rahasia; tidak ada klaim sistem mengetahui pesan<br>terkirim/terbaca tanpa API.|



## **3.6 Modul Autentikasi Admin (WBS 4.6)** 

### **FR-08 Login Admin** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-08 — Login Admin|
|Referensi<br>WBS|4.6.1, 4.6.2|
|Referensi<br>REQ|REQ-09|
|Aktor|Admin|
|Kondisi<br>awal|Portal admin tersedia; akun telah diprovisikan developer.|
|Perilaku<br>sistem|Masuk dengan email tetap dan password melalui portal admin (contoh /admin/login). Backend<br>memeriksa akun aktif dan is_admin=true; regenerasi sesi; arahkan dashboard admin. Tidak ada<br>registrasi atau perubahan email admin melalui aplikasi.|
|Hasil /<br>kriteria<br>penerimaan|Akun pembeli ditolak meski kredensial benar; admin tidak bisa masuk portal pembeli; login gagal<br>mendapat pesan umum; email admin tidak bisa diedit.|



17 / 75 

SKPL PACOTTA | v1.6 

### **FR-22 Pembatasan Akses Halaman Admin** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-22 — Pembatasan Akses Halaman Admin|
|Referensi WBS|4.6.2|
|Referensi REQ|REQ-09|
|Aktor|Sistem|
|Kondisi awal|Akses route admin.|
|Perilaku sistem|Middleware dan otorisasi backend memeriksa sesi admin dan is_admin=true pada seluruh halaman<br>dan aksi admin; portal pembeli tidak menerima sesi admin.|
|Hasil / kriteria<br>penerimaan|Tanpa login, akses halaman dialihkan dan request aksi ditolak; sesi kedaluwarsa ditangani sesuai<br>NFR.|



### **FR-23 Logout Admin** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-23 — Logout Admin|
|Referensi WBS|4.6.2|
|Referensi REQ|REQ-09|
|Aktor|Admin|
|Kondisi awal|Sesi aktif.|
|Perilaku sistem|Akhiri sesi, regenerasi token CSRF, arahkan ke halaman login.|
|Hasil / kriteria penerimaan|Aksi admin selanjutnya memerlukan login kembali.|



### **FR-36 Mengubah Kata Sandi Admin** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-36 — Mengubah Kata Sandi Admin|
|Referensi WBS|4.6.3 (usulan)|
|Referensi REQ|Keputusan revisi v1.6|
|Aktor|Admin|
|Kondisi awal|Sesi admin aktif.|
|Perilaku sistem|Masukkan password lama, baru dan konfirmasi. Validasi password lama dan kebijakan password;<br>simpan hash baru, invalidasi token reset dan cabut sesi lain. Email tidak dapat diubah.|
|Hasil / kriteria<br>penerimaan|Password lama salah ditolak; password baru valid dapat dipakai; email tetap; pembeli tidak dapat<br>menjalankan aksi admin.|



### **FR-37 Pemulihan Kata Sandi Admin** 

|**Atribut**|**Detail**|
|---|---|
|ID /|FR-37 — Pemulihan Kata Sandi Admin|
|Nama||
|Referensi<br>WBS|4.6.4 (usulan)|
|Referensi<br>REQ|Keputusan revisi v1.6|



18 / 75 

SKPL PACOTTA | v1.6 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Admin|
|Kondisi<br>awal|Admin lupa password; portal admin publik untuk login/reset.|
|Perilaku<br>sistem|Masukkan email admin tetap; sistem mengirim tautan reset hanya ke email yang terdaftar dengan role<br>admin dan akun aktif. Token acak ter-hash, sekali pakai, kedaluwarsa (usulan 60 menit), role terikat;<br>setelah reset simpan hash dan cabut sesi lama. Respons umum dan rate limit; tidak menggunakan OTP<br>atau perubahan email.|
|Hasil /<br>kriteria<br>penerima<br>an|Token valid khusus admin dapat reset; token pembeli, email lain, token kadaluarsa atau terpakai ditolak;<br>password lama tidak berlaku; login kembali ke portal admin.|



## **3.7 Modul Komunikasi WhatsApp (WBS 4.5.3, 4.7)** 

### **FR-24 Tautan WhatsApp ke Admin** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-24 — Tautan WhatsApp ke Admin|
|Referensi<br>WBS|4.7|
|Referensi<br>REQ|REQ-04|
|Aktor|Pembeli|
|Kondisi<br>awal|Pembeli login dan pemilik pesanan.|
|Perilaku<br>sistem|Saat Dibuat, tautan tersedia untuk diskusi custom dan klarifikasi pesanan; sertakan nomor pesanan tanpa<br>token rahasia. Pada Diterima/Menunggu Validasi/Bukti Tidak Valid tautan untuk bantuan; pada Dibayar/<br>Dibatalkan label Bantuan Pembayaran. WhatsApp manual; diskusi tidak mengubah harga secara otomatis.|
|Hasil /<br>kriteria<br>penerima<br>an|Tautan diskusi tersedia sebelum persetujuan; tidak tampil pada Ditolak; nomor benar; status final tidak<br>dibuka kembali.|



### **FR-25 Tautan WhatsApp ke Pembeli** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-25 — Tautan WhatsApp ke Pembeli|
|Referensi<br>WBS|4.5.3, 4.7|
|Referensi REQ|REQ-08|
|Aktor|Admin|
|Kondisi awal|Admin login; status Dibuat atau Diterima.|
|Perilaku<br>sistem|Saat Dibuat, buka wa.me ke nomor snapshot pembeli untuk diskusi foto/catatan dan harga custom;<br>saat Diterima, gunakan pesan konfirmasi FR-21 berisi total final dan deadline. Admin mengirim<br>manual.|
|Hasil / kriteria<br>penerimaan|Nomor dan encoding benar; tautan diskusi ada saat Dibuat; teks penerimaan hanya tersedia setelah<br>Diterima; sistem tidak mengklaim pesan terkirim.|



19 / 75 

SKPL PACOTTA | v1.6 

## **3.8 Modul Autentikasi dan Akun Pembeli (WBS 4.8, usulan)** 

### **FR-28 Registrasi Akun Pembeli** 

|**Atribu**<br>**t**|**Detail**|
|---|---|
|ID /<br>Nama|FR-28 — Registrasi Akun Pembeli|
|Referen<br>si WBS|4.8.1 (usulan)|
|Referen<br>si REQ|Turunan keputusan revisi v1.2|
|Aktor|Pembeli|
|Kondisi<br>awal|Pembeli belum memiliki akun; halaman registrasi tersedia.|
|Perilak<br>u<br>sistem|Pembeli mengisi nama lengkap, email, nomor WhatsApp (format internasional), kata sandi dan konfirmasi<br>kata sandi. Backend memvalidasi kelengkapan, format email/WhatsApp, normalisasi nomor dengan kode<br>negara, keunikan email dan panjang minimal kata sandi (usulan 8 karakter), menyimpan hash kata sandi,<br>membuat akun dengan is_admin=false (server menetapkan, tidak menerima role dari klien) dan<br>mengarahkan pembeli ke halaman login.|
|Hasil /<br>kriteria<br>peneri<br>maan|Akun tersimpan hanya bila data valid; email ganda ditolak; nomor salah format ditolak; tidak ada verifikasi<br>kepemilikan email; kata sandi tidak tersimpan sebagai plaintext; data valid dipertahankan saat terjadi<br>kesalahan.|



### **FR-29 Login Pembeli** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-29 — Login Pembeli|
|Referensi<br>WBS|4.8.2 (usulan)|
|Referensi<br>REQ|Turunan keputusan revisi v1.2|
|Aktor|Pembeli|
|Kondisi<br>awal|Pembeli memiliki akun aktif; halaman login tersedia.|
|Perilaku<br>sistem|Verifikasi email, status akun aktif, is_admin=false dan kata sandi melalui portal pembeli (contoh /login);<br>kredensial salah menghasilkan pesan umum; percobaan dibatasi (NFR-18); setelah berhasil, buat sesi<br>aman dengan regenerasi sesi dan arahkan ke halaman tujuan semula atau daftar menu.|
|Hasil /<br>kriteria<br>penerimaa<br>n|Login valid membuat sesi pembeli; login tidak valid tidak membuat sesi; sesi pembeli tidak memberi<br>akses ke halaman admin; akun admin ditolak pada portal pembeli.|



### **FR-30 Logout Pembeli** 

|**Atribut**|**Detail**|
|---|---|
|ID / Nama|FR-30 — Logout Pembeli|
|Referensi WBS|4.8.2 (usulan)|
|Referensi REQ|Turunan keputusan revisi v1.2|



20 / 75 

SKPL PACOTTA | v1.6 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Kondisi awal|Sesi pembeli aktif.|
|Perilaku sistem|Akhiri sesi pembeli, regenerasi token CSRF, arahkan ke halaman login.|
|Hasil / kriteria<br>penerimaan|Katalog tetap dapat dilihat setelah logout; fitur pemesanan dan halaman pesanan<br>memerlukan login kembali.|



### **FR-31 Mengelola Akun Pembeli** 

|**Atribu**<br>**t**|**Detail**|
|---|---|
|ID /<br>Nama|FR-31 — Mengelola Akun Pembeli|
|Refere<br>nsi<br>WBS|4.8.3 (usulan)|
|Refere<br>nsi<br>REQ|Turunan keputusan revisi v1.2|
|Aktor|Pembeli|
|Kondis<br>i awal|Pembeli telah login.|
|Perilak<br>u<br>sistem|Pembeli dapat melihat dan mengubah nama lengkap dan nomor WhatsApp serta mengganti kata sandi<br>dengan memasukkan kata sandi lama. Perubahan profil tidak mengubah salinan nama dan kontak pada<br>pesanan yang telah dibuat. Pemulihan kata sandi mengikuti FR-34. Penonaktifan akun melalui permintaan<br>bantuan admin; admin memeriksa identitas pemohon, menandai akun nonaktif dan mencabut sesi tanpa<br>menghapus riwayat pesanan (BR-23). Permintaan aktif kembali ditangani manual sesuai kebijakan usaha.|
|Hasil /<br>kriteri<br>a<br>peneri<br>maan|Data profil valid tersimpan; kata sandi baru tersimpan sebagai hash; kata sandi lama yang salah ditolak;<br>pesanan lama tidak berubah; akun nonaktif tidak dapat login.|



### **FR-33 Pembatasan Akses Fitur Pembeli** 

|**Atribu**<br>**t**|**Detail**|
|---|---|
|ID /<br>Nama|FR-33 — Pembatasan Akses Fitur Pembeli|
|Refere<br>nsi<br>WBS|4.8.4 (usulan)|
|Refere|Turunan keputusan revisi v1.2|
|nsi||
|REQ||
|Aktor|Sistem|
|Kondisi<br>awal|Permintaan ke fitur pemesanan, pembayaran atau akun pembeli. Halaman utama, katalog, detail dan foto<br>produk, login, registrasi dan reset kata sandi tetap publik.|



21 / 75 

SKPL PACOTTA | v1.6 

|**Atribu**<br>**t**|**Detail**|
|---|---|
|Perilak<br>u<br>sistem|Middleware dan otorisasi backend memeriksa sesi pembeli pada seluruh fitur pemesanan, pembayaran dan<br>akun serta memastikan pesanan yang diakses milik akun yang login. Katalog dan foto produk tidak<br>memerlukan sesi. Pengguna tanpa sesi dialihkan ke login dan, setelah berhasil, kembali ke tujuan semula.<br>Sesi/guard pembeli terpisah dari sesi/guard admin pada tabel USER yang sama; akun nonaktif ditolak pada<br>setiap akses terlindungi, tetapi katalog publik tetap tersedia.|
|Hasil /<br>kriteria<br>peneri<br>maan|Tanpa login, akses dialihkan dan request aksi ditolak; mengganti ID pesanan pada URL tidak membuka<br>pesanan akun lain; sesi pembeli tidak dapat mengakses route admin; katalog dan detail produk (FR-01)<br>dapat dibuka tanpa login; klik Pesan tanpa sesi diarahkan ke login.|



### **FR-34 Pemulihan Kata Sandi Pembeli** 

|**Atribu**<br>**t**|**Detail**|
|---|---|
|ID /<br>Nama|FR-34 — Pemulihan Kata Sandi Pembeli|
|Refere<br>nsi<br>WBS|4.8.5|
|Refere<br>nsi<br>REQ|Turunan keputusan v1.3|
|Aktor|Pembeli, Sistem|
|Kondisi<br>awal|Pembeli lupa kata sandi; halaman reset publik.|
|Perilak<br>u<br>sistem|Gunakan portal pembeli dan RESET_PASSWORD_TOKEN terikat akun is_admin=false. Pembeli memasukkan<br>email; sistem menampilkan respons umum tanpa membocorkan akun. Jika akun aktif, kirim tautan reset<br>sekali pakai melalui email; simpan hash token dengan kedaluwarsa (usulan 60 menit); batasi permintaan.<br>Setelah token valid, pembeli memasukkan kata sandi baru dan konfirmasi; hash kata sandi, hapus token dan<br>cabut sesi lama. Tidak ada verifikasi email saat registrasi.|
|Hasil /<br>kriteria<br>peneri<br>maan|Token salah, kedaluwarsa atau sudah dipakai ditolak; tautan valid berhasil mereset; login lama gagal; akun<br>dan pesanan tetap terkait; email gagal dikirim tidak mengubah password.|



22 / 75 

SKPL PACOTTA | v1.6 

# **BAB 4 KEBUTUHAN NONFUNGSIONAL** 

Target angka berikut merupakan usulan kriteria uji untuk baseline v1.3, bukan hasil pengukuran. Tim dan pemilik harus menyetujui nilai sebelum UAT. 

|**ID**|**Aspek /**<br>**kebutuhan**|**Kriteria uji**|
|---|---|---|
|NF<br>R-<br>01|Keamanan —<br>Autentikasi<br>admin dan<br>pembeli|Akses seluruh route admin tanpa login admin ditolak/redirect; akses fitur pemesanan dan<br>halaman pesanan tanpa login pembeli ditolak/redirect; katalog, detail dan foto produk publik.|
|NF<br>R-<br>02|Keamanan —<br>Proteksi<br>password|Password admin dan pembeli tidak boleh plaintext; gunakan hashing Laravel Argon2id/bcrypt;<br>uji DB.|
|NF<br>R-<br>03|Keamanan —<br>Otorisasi dan<br>CSRF|Request aksi admin dan pembeli tanpa sesi/CSRF sah ditolak; cek manipulasi URL; sesi pembeli<br>tidak dapat mengakses route admin dan sesi admin tidak dapat mengakses aksi pembeli.|
|NF<br>R-<br>04|Keamanan —<br>Privasi data<br>pembeli|Hanya admin terautentikasi dan akun pembeli pemilik pesanan melihat data pesanan terkait;<br>uji penggantian ID pesanan pada URL (akses akun lain ditolak); HTTPS pada produksi.|
|NF<br>R-<br>05|Keamanan —<br>Keamanan<br>unggahan|Usulan JPG/PNG/PDF maksimal 5 MB untuk bukti; periksa MIME/isi; file privat, akses terotorisasi;<br>foto custom JPG/PNG/WebP maksimal 5 MB (usulan), hanya pemilik/admin dapat melihat; QRIS<br>statis disajikan sebagai aset konfigurasi, bukan unggahan pengguna.|
|NF<br>R-<br>06|Usability —<br>Responsif|Usulan uji 360, 768, 1280, 1920 px; tidak ada overflow horizontal pada layar utama.|
|NF<br>R-<br>07|Usability —<br>Navigasi|Usulan minimal 4 dari 5 peserta UAT mampu registrasi, login dan mengirim pesanan tanpa<br>arahan tambahan.|
|NF<br>R-<br>08|Usability —<br>Pesan<br>kesalahan|Setiap field wajib tidak valid memperoleh pesan spesifik; data sah tidak hilang.|
|NF<br>R-<br>09|Usability —<br>Konfirmasi<br>tindakan|Kirim, Setujui, Tolak, batal dan validasi meminta konfirmasi pada UI; server tetap memeriksa<br>state.|
|NF<br>R-<br>10|Performance<br>— Waktu<br>respons|Usulan p95 halaman utama/menu ≤3 detik pada lingkungan uji disepakati, 10 pengguna<br>bersamaan, jaringan stabil.|
|NF<br>R-<br>11|Performance<br>— Unggahan|Usulan 5 MB berhasil diunggah pada jaringan uji; kesalahan tidak merusak pesanan lain.|
|NF<br>R-<br>12|Reliability —<br>Konsistensi<br>data|Simulasi request ganda dan transaksi gagal: tidak ada pesanan parsial, transisi ilegal, dua<br>pembayaran valid atau pembatalan otomatis pada pesanan Dibayar tepat waktu; seluruh<br>status belum valid dibatalkan setelah batas.|
|NF<br>R-<br>13|Reliability —<br>Penanganan<br>kesalahan|Kegagalan DB/file menampilkan pesan umum, log internal tanpa token/rahasia; status tidak<br>berubah parsial.|
|NF<br>R-<br>14|Compatibility<br>— Browser|Uji Chrome, Firefox, Edge dan Safari versi stabil yang tersedia pada saat UAT.|



23 / 75 

SKPL PACOTTA | v1.6 

|**ID**|**Aspek /**<br>**kebutuhan**|**Kriteria uji**|
|---|---|---|
|NF<br>R-<br>15|Compatibility<br>— Perangkat|Uji Android dan iOS pada browser yang tersedia; fungsi utama berjalan.|
|NF<br>R-<br>16|Maintainability<br>—<br>Dokumentasi|README berisi langkah setup, migration, seed empat tambahan, provisioning email admin<br>tanpa password hardcode, env contoh, konfigurasi email, zona waktu dan penjadwal (cron),<br>serta cara menjalankan pengujian.|
|NF<br>R-<br>17|Maintainability<br>— Pemisahan<br>modul|Controller/service/model/middleware terpisah; aturan harga dan status tidak diduplikasi.|
|NF<br>R-<br>18|Keamanan —<br>Sesi dan<br>pembatasan<br>login|Usulan idle 30 menit dan throttle 5 percobaan/menit untuk login admin dan pembeli; uji sesi<br>habis dan rate limit.|
|NF<br>R-<br>19|Reliability —<br>Backup dan<br>pemulihan|Usulan backup harian produksi, uji pemulihan sebelum serah terima; retensi disepakati.|
|NF<br>R-<br>20|Reliability —<br>Pembatalan<br>otomatis|Usulan penjadwal berjalan setiap 1 menit dan pesanan yang melewati batas dibatalkan paling<br>lambat 5 menit setelahnya; pemeriksaan batas juga dilakukan saat pesanan diakses; proses<br>idempoten; uji 18.59.59, 19.00.00 dan 19.00.01 WIB, unggahan/validasi bersamaan dengan<br>penjadwal; aksi setelah batas langsung ditolak.|
|NF<br>R-<br>21|Reliability —<br>Zona waktu<br>dan<br>konsistensi<br>waktu|Seluruh perhitungan, penyimpanan dan tampilan batas waktu memakai Asia/Jakarta (WIB,<br>UTC+7, tanpa daylight saving); uji pergantian hari, bulan, tahun dan tahun kabisat serta server<br>dengan zona waktu sistem UTC.|
|NF<br>R-<br>22|Auditability —<br>Riwayat status|Setiap perubahan status tercatat (status lama, status baru, pelaku, waktu); riwayat tidak dapat<br>diubah atau dihapus melalui aplikasi; uji untuk pembatalan oleh pembeli, pembatalan otomatis<br>dan perubahan oleh admin.|
|NF<br>R-<br>23|Keamanan —<br>Pemulihan<br>akses|Token reset acak, hash tersimpan, sekali pakai, kedaluwarsa (usulan 60 menit); respons umum<br>dan rate limit; sesi lama dicabut setelah reset.|



24 / 75 

SKPL PACOTTA | v1.6 

# **BAB 5 KEBUTUHAN DATA** 

## **5.1 Jenis Data yang Dikelola** 

|**Entitas**|**Fungsi**|
|---|---|
|USER|Akun admin dan pembeli; email unik, is_admin dan status aktif.|
|MENU|Katalog publik dengan foto dan harga.|
|PESANAN|Header, pemilik, jadwal, total, deadline, status dan finalisasi.|
|ITEM_PESANAN|Baris kue, jumlah, snapshot nama/harga.|
|ADDITIONAL_ITEM|Master empat pilihan tetap.|
|PESANAN_ADDITIONAL_ITEM|Pilihan tambahan per pesanan, jumlah dan snapshot harga.|
|CUSTOM_KARAKTER|Foto/catatan pembeli serta harga dan identitas admin penetap; per item (asumsi).|
|PEMBAYARAN|Percobaan unggah bukti dan pemeriksaan dana.|
|RIWAYAT_STATUS_PESANAN|Audit perubahan status.|
|RESET_PASSWORD_TOKEN|Token reset untuk dua portal.|
|REKONSILIASI_PEMBAYARAN|Kasus dana terlambat, kurang/lebih atau ganda.|



## **5.2 Deskripsi Data per Modul** 

|**Modul**|**Data dan sumber**|
|---|---|
|Katalog|MENU dan ADDITIONAL_ITEM; empat jenis dari keputusan toko, harga/foto disiapkan developer dari data<br>pemilik.|
|Pemesan<br>an|PESANAN, ITEM_PESANAN, PESANAN_ADDITIONAL_ITEM, CUSTOM_KARAKTER; pilihan, foto privat, catatan,<br>tanggal/jam dan snapshot harga.|
|Review|USER admin; harga custom, waktu penetapan, finalisasi dan deadline. Diskusi WA manual, tidak disimpan<br>sebagai chat.|
|Pembaya<br>ran|PEMBAYARAN dan REKONSILIASI_PEMBAYARAN; bukti privat dan mutasi dana manual. QRIS statis aset<br>konfigurasi.|
|Status|PESANAN dan RIWAYAT_STATUS_PESANAN; audit perubahan termasuk sistem.|
|Autentika<br>si|USER dan RESET_PASSWORD_TOKEN; email admin tetap, role dan sesi portal terpisah.|



## **5.3 Hubungan Antarentitas** 

Satu akun pembeli memiliki banyak pesanan; satu pesanan minimal satu item menu dan nol atau lebih pilihan tambahan, pembayaran dan rekonsiliasi. Satu baris item memiliki nol atau satu custom karakter; admin penetap opsional hingga harga ditentukan. Setiap pesanan memiliki riwayat status. Kardinalitas lengkap pada Bab 9.3. 

25 / 75 

SKPL PACOTTA | v1.6 

# **BAB 6 ATURAN BISNIS** 

## **6.1 Daftar Aturan Bisnis** 

BR-01–BR-11 mempertahankan ID lama dengan penyesuaian isi; BR-12–BR-15 menambahkan aturan harga, pembatalan, akses, dan rekonsiliasi (BR-13, BR-14 dan BR-15 disesuaikan pada v1.2); BR-16–BR-20 ditambahkan pada v1.2. v1.3 memperketat deadline validasi, menambah BR-21–BR-23 untuk pemulihan akses, rekonsiliasi dan retensi akun. 

|**ID / nama**|**Aturan**|**FR terkait**|
|---|---|---|
|BR-01 —<br>Alur Status<br>Pesanan|Dibuat → Diterima / Ditolak / Dibatalkan. Diterima → Menunggu Validasi / Dibatalkan.<br>Menunggu Validasi → Dibayar / Bukti Tidak Valid / Dibatalkan. Bukti Tidak Valid →<br>Menunggu Validasi / Dibatalkan. Dibatalkan oleh sistem setelah deadline jika status<br>Diterima, Menunggu Validasi atau Bukti Tidak Valid; Dibayar hanya jika verifikasi dana<br>selesai paling lambat deadline. Dibayar, Ditolak dan Dibatalkan final.|FR-07,<br>FR-10,<br>FR-11,<br>FR-14,<br>FR-15,<br>FR-17,<br>FR-18,<br>FR-20,<br>FR-32|
|BR-02 —<br>Penolakan<br>Wajib<br>Disertai<br>Catatan|Alasan penolakan wajib diisi sebelum status Ditolak.|FR-11|
|BR-03 —<br>Empat<br>Additional<br>Item Tetap|Hanya lilin, pisau kue, kartu ucapan dan paper bag; opsional per pesanan, jumlah positif,<br>harga server dari master. Tidak ada tambahan bebas atau CRUD master.|FR-03,<br>FR-06,<br>FR-12|
|BR-04 —<br>Edit dan<br>Penetapan<br>Harga<br>Sebelum<br>Diterima|Review, edit pilihan/jumlah tambahan dan penetapan harga custom dilakukan ketika<br>Dibuat. Setujui terakhir; semua rincian/harga terkunci setelah Diterima.|FR-10,<br>FR-12,<br>FR-26,<br>FR-38|
|BR-05 —<br>Penguncian<br>Pesanan<br>Setelah<br>Pembayara<br>n|Status Dibayar mengunci seluruh aksi pesanan; harga/rincian sudah dikunci sebelumnya<br>saat Diterima.|FR-15,<br>FR-16,<br>FR-26|
|BR-06 —<br>Opsi<br>Pembayara<br>n Setelah<br>Diterima|Konfirmasi dan QRIS statis tersedia hanya setelah penerimaan final dan konfirmasi<br>pembeli.|FR-13,<br>FR-14,<br>FR-27|
|BR-07 —<br>Unggah<br>Ulang<br>Tanpa<br>Pesanan<br>Baru|Setelah bukti dinyatakan tidak valid, unggah baru dicatat pada pesanan yang sama.<br>Riwayat bukti tidak ditimpa.|FR-17|
|BR-08 —<br>Tautan<br>WhatsApp<br>ke Admin|Saat Dibuat tersedia untuk diskusi custom sebelum penetapan harga. Diterima, Menunggu<br>Validasi, Bukti Tidak Valid, Dibayar dan Dibatalkan tersedia untuk bantuan sesuai status;<br>tidak membuka ulang pembayaran.|FR-24,<br>FR-35,<br>FR-38|



26 / 75 

SKPL PACOTTA | v1.6 

|**ID / nama**|**Aturan**|**FR terkait**|
|---|---|---|
|BR-09 —<br>Autentikasi<br>Admin|Seluruh fungsi admin dilindungi sesi/guard dan is_admin=true; email tetap, portal admin<br>terpisah.|FR-08,<br>FR-22,<br>FR-23,<br>FR-36,<br>FR-37|
|BR-10 —<br>Validasi<br>Dana<br>Manual|Admin mencocokkan dana masuk, nominal terhadap total final dan referensi transaksi<br>pada layanan merchant; karena QRIS statis tidak memuat nominal dan dipakai bersama<br>oleh semua pesanan, bukti tidak valid wajib disertai alasan.|FR-15,<br>FR-17|
|BR-11 —<br>Komunikasi<br>WhatsApp<br>Manual|Saat Dibuat admin dapat berdiskusi dengan pembeli; konfirmasi penerimaan hanya<br>setelah Diterima. Sistem tidak mengirim atau melacak pesan otomatis.|FR-21,<br>FR-24,<br>FR-25,<br>FR-38|
|BR-12 —<br>Harga Final<br>Otomatis|Harga menu dan tambahan menggunakan snapshot; harga custom ditentukan admin. Jika<br>ada custom belum dihargai total belum final. Setujui mengunci total secara atomik;<br>nominal QRIS sama dengan total final.|FR-10,<br>FR-12,<br>FR-26,<br>FR-27,<br>FR-38|
|BR-13 —<br>Pembatalan<br>dan<br>Pembayara<br>n QRIS<br>Statis|Tidak ada deadline 24 jam. Pembatalan mandiri hanya sebelum konfirmasi bayar; sesudah<br>itu admin menangani permintaan melalui rekonsiliasi di luar alur normal (usulan untuk<br>disetujui). QRIS statis tidak memiliki masa berlaku per pesanan sehingga tidak ada QR<br>kedaluwarsa atau QR pengganti; satu-satunya batas waktu pembayaran adalah BR-16.|FR-18,<br>FR-20,<br>FR-27,<br>FR-32|
|BR-14 —<br>Akses<br>Pesanan<br>oleh<br>Pembeli<br>Terautentik<br>asi|Halaman utama, katalog, detail dan foto produk publik. Login wajib sebelum mulai<br>memesan, mengatur item, membayar atau mengakses akun. Login, registrasi dan reset<br>password publik; pesanan hanya dapat dibuka pemilik akun atau admin. Nomor pesanan<br>bukan kredensial.|FR-01,<br>FR-07,<br>FR-19,<br>FR-24,<br>FR-33,<br>FR-34|
|BR-15 —<br>Pencegaha<br>n<br>Pembayara<br>n Ganda|Satu pesanan hanya boleh memiliki satu pembayaran valid; referensi transaksi valid unik.<br>Karena QRIS statis dipakai semua pesanan, admin memastikan dana yang dicocokkan<br>belum dipakai untuk pesanan lain. Pembayaran ganda atau terlambat (termasuk dana<br>masuk setelah pembatalan otomatis) ditangani manual, tidak menghidupkan status final<br>otomatis.|FR-15,<br>FR-17,<br>FR-27,<br>FR-35|
|BR-16 —<br>Batas<br>Waktu<br>Pembayara<br>n|Pembayaran dan validasi dana oleh admin wajib selesai paling lambat H-1 pukul 19.00.00<br>WIB dari tanggal pelaksanaan, tidak dipengaruhi jam pelaksanaan. Deadline tersimpan<br>saat Setujui; tampil pada website dan WhatsApp. Setelah batas, konfirmasi, unggah,<br>unggah ulang dan validasi ditolak.|FR-10,<br>FR-13,<br>FR-14,<br>FR-15,<br>FR-17,<br>FR-21,<br>FR-27,<br>FR-32|
|BR-17 —<br>Tanggal<br>Pelaksanaa<br>n dan<br>Kondisi<br>Khusus|Tanggal dan jam pelaksanaan wajib; tidak dapat diubah setelah pesanan dibuat. Minimal<br>H+1 dari tanggal pemesanan. Pesanan untuk besok hanya dapat dibuat sebelum pukul<br>19.00 WIB hari ini; pada atau setelah pukul 19.00 WIB tanggal paling cepat lusa. Admin<br>memeriksa kapasitas produksi dan ketersediaan waktu. Setujui hanya sebelum batas<br>pembayaran; jika batas telah tercapai atau terlewati, admin menolak dengan alasan. Tidak<br>ada minimum sisa waktu pembayaran. Dibuat belum mempunyai deadline dan tidak<br>dibatalkan otomatis.|FR-05,<br>FR-06,<br>FR-10|
|BR-18 —<br>Pembatalan<br>Otomatis|Jika waktu server > deadline, seluruh pesanan Diterima, Menunggu Validasi atau Bukti<br>Tidak Valid dibatalkan otomatis; catat pelaku Sistem, alasan dan riwayat. Pesanan Dibayar<br>tepat waktu tidak dibatalkan. Penjadwal dan akses/aksi menggunakan aturan atomik yang<br>sama; tidak menghidupkan status final.|FR-14,<br>FR-15,<br>FR-17,<br>FR-20,<br>FR-32|



27 / 75 

SKPL PACOTTA | v1.6 

|**ID / nama**|**Aturan**|**FR terkait**|
|---|---|---|
|BR-19 —<br>Definisi<br>Bukti<br>Terunggah<br>dan<br>Pembayara<br>n<br>Terverifikasi|Bukti terunggah hanya berarti Menunggu Validasi. Pembayaran berhasil jika admin<br>memeriksa dana masuk, nominal dan referensi unik serta menyimpan status Dibayar<br>paling lambat deadline. Semua yang belum valid setelah batas dibatalkan, termasuk<br>keterlambatan admin; dana masuk ditangani FR-35.|FR-14,<br>FR-15,<br>FR-32,<br>FR-35|
|BR-20 —<br>Akun<br>Pembeli|Email unik secara global pada USER; password hash; nama dan WhatsApp wajib untuk<br>pembeli. Snapshot nama/kontak pada pesanan. Registrasi selalu is_admin=false; portal<br>dan sesi terpisah dari admin.|FR-28,<br>FR-29,<br>FR-30,<br>FR-31,<br>FR-33|
|BR-21 —<br>Pemulihan<br>Akun|Admin dan pembeli reset melalui tautan email token ter-hash, sekali pakai, kedaluwarsa,<br>terikat akun dan peran; bukan OTP. Tidak mensyaratkan verifikasi email registrasi.|FR-34,<br>FR-37|
|BR-22 —<br>Rekonsiliasi<br>manual|Dana terlambat, kurang/lebih bayar atau ganda diperiksa admin; refund/koreksi di luar<br>website dan dicatat. Pesanan final tidak diaktifkan ulang.|FR-15,<br>FR-24,<br>FR-35|
|BR-23 —<br>Retensi<br>akun|Akun dapat dinonaktifkan atas permintaan melalui admin setelah identitas pemohon<br>diperiksa; blokir login dan cabut sesi; pesanan/pembayaran/riwayat tidak dihapus secara<br>cascade. Retensi mengikuti kebijakan usaha.|FR-29,<br>FR-31,<br>FR-33|
|BR-24 —<br>Email<br>Admin<br>Tetap|Developer membuat akun admin menggunakan email resmi dari pemilik; tidak ada<br>registrasi publik atau perubahan email lewat aplikasi. Password dapat diganti/reset.|FR-08,<br>FR-36,<br>FR-37|
|BR-25 —<br>Portal<br>Terpisah|Portal admin dan pembeli menggunakan kredensial email/password dengan pemeriksaan<br>role server-side. Registrasi pembeli tidak dapat memilih role. Link reset hanya berlaku<br>pada portal/peran terkait.|FR-08,<br>FR-22,<br>FR-28,<br>FR-29,<br>FR-33,<br>FR-34,<br>FR-37|
|BR-26 —<br>Custom<br>Karakter|Opsional; pembeli hanya memberikan foto dan catatan. Admin menentukan harga setelah<br>diskusi WhatsApp sebelum Setujui; harga NULL belum ditetapkan; nilai nol eksplisit<br>diperbolehkan; harga final terkunci.|FR-04,<br>FR-10,<br>FR-24,<br>FR-25,<br>FR-26,<br>FR-38|



## **6.2 Transisi Status dan Guard** 

|**Dari**|**Ke**|**Syarat / aktor**|
|---|---|---|
|Belum ada|Dibuat|Pembeli login; form dan tanggal/jam sah.|
|Dibuat|Diterima|Admin cek kapasitas, edit opsional, hitung harga, Setujui akhir review;<br>waktu server masih sebelum batas pembayaran.|
|Dibuat|Ditolak|Admin mengisi alasan.|
|Dibuat|Dibatalkan|Pembeli pemilik membatalkan.|
|Diterima|Dibatalkan|Pembeli sebelum konfirmasi bayar.|
|Diterima|Menunggu<br>Validasi|Bukti tercatat setelah konfirmasi dan waktu server ≤ deadline.|



28 / 75 

SKPL PACOTTA | v1.6 

|**Dari**|**Ke**|**Syarat / aktor**|
|---|---|---|
|Menunggu Validasi|Dibayar|Admin memastikan dana, nominal dan referensi unik; perubahan status<br>selesai ≤ deadline.|
|Menunggu Validasi|Bukti Tidak<br>Valid|Admin mengisi alasan ≤ deadline.|
|Bukti Tidak Valid|Menunggu<br>Validasi|Unggah ulang pada pesanan yang sama ≤ deadline.|
|Diterima / Menunggu<br>Validasi / Bukti Tidak Valid|Dibatalkan|Sistem: waktu server > deadline dan belum Dibayar.|



Dibayar, Ditolak, Dibatalkan adalah final. Konfirmasi bayar tidak menambah status. Setiap transisi dicatat, dijalankan atomik dan memeriksa ulang status serta waktu server setelah memperoleh penguncian baris. Tepat pukul 19.00.00 WIB masih diperbolehkan; sesudahnya ditolak. Pembayaran eksternal setelah pembatalan hanya direkonsiliasi, tidak mengubah status akhir. 

## **6.3 Formula Harga** 

Total = Σ (jumlah menu × harga menu snapshot) + Σ (jumlah additional item × harga satuan snapshot) + Σ (harga custom per baris item) + ongkir jika berlaku. Jika ada custom berharga NULL, tampilkan total sementara dan keterangan bahwa harga custom menunggu admin; tidak boleh membayar atau menyetujui sebelum seluruh harga ditetapkan. Harga 0 harus ditetapkan eksplisit oleh admin. Contoh ilustratif: 2 kue × Rp50.000 + 2 lilin × Rp5.000 + custom Rp25.000 = Rp135.000 sebelum ongkir. Angka contoh bukan daftar harga toko. Harga berasal dari server; pembeli tidak dapat menetapkan harga. Saat Setujui, snapshot dan harga final terkunci. 

## **6.4 Perhitungan Batas Waktu Pembayaran dan Kondisi Khusus** 

Deadline = (tanggal pelaksanaan − 1 hari) pukul 19.00.00 WIB. Jam pelaksanaan tidak mengubah deadline. Pembayaran **dan verifikasi admin** harus selesai sebelum atau tepat pada batas. Contoh: pick up 10 Desember 2026 pukul 14.00 WIB → deadline 9 Desember 2026 pukul 19.00 WIB. Contoh H+1: pemesanan 1 Desember pukul 18.30 untuk 2 Desember diperbolehkan jika kapasitas tersedia; seluruh pembayaran dan validasi harus selesai hari itu paling lambat pukul 19.00 WIB. Mulai pukul 19.00 WIB, pesanan baru untuk 2 Desember tidak dapat dibuat; pilih 3 Desember atau sesudahnya. 

|**Kondisi**|**Penanganan**|
|---|---|
|Tanggal/jam kosong atau tidak valid; tanggal<br>sebelum H+1 atau batas pembayaran sudah<br>tercapai/terlewati|Tolak form. Untuk besok, pemesanan hanya boleh sebelum pukul<br>19.00 WIB hari ini; sesudah itu pilih lusa atau tanggal berikutnya.|
|Kapasitas/tanggal/jam tidak tersedia|Admin menolak dengan alasan; tidak ada fitur kapasitas otomatis.|
|Setujui mendekati atau mencapai batas|Setujui boleh selama waktu server masih sebelum batas dan<br>kapasitas tersedia. Pada atau setelah batas, Setujui ditolak; admin<br>menolak dengan alasan.|
|Dibuat belum direview|Belum memiliki deadline; tidak dibatalkan otomatis; admin wajib<br>meninjau.|
|Pembeli sudah bayar tetapi bukti belum<br>terunggah|Tetap Diterima; bila melewati batas, Dibatalkan. Rekonsiliasi dana<br>manual.|
|Bukti terunggah tetapi belum diperiksa|Menunggu Validasi; bila melewati batas, Dibatalkan.|
|Bukti tidak valid sebelum batas|Boleh unggah ulang sampai batas; bila lewat, Dibatalkan.|
|Validasi admin berhasil paling lambat 19.00.00<br>WIB|Dibayar; tidak dibatalkan.|



29 / 75 

SKPL PACOTTA | v1.6 

|**Kondisi**|**Penanganan**|
|---|---|
|Validasi admin atau unggahan setelah 19.00.00<br>WIB|Ditolak; sistem membatalkan status belum Dibayar.|
|Pembayaran QRIS statis setelah dibatalkan|QR eksternal masih dapat dipakai; tidak menghidupkan pesanan.<br>Admin memeriksa dan mencatat rekonsiliasi/refund (FR-35).|
|Pembatalan, unggahan dan validasi bersamaan|Row lock dan pemeriksaan waktu/status; tepat satu transisi sah;<br>tidak ada status Dibayar setelah batas.|
|Zona waktu perangkat berbeda|Gunakan waktu server WIB; tampilkan label WIB.|



## **6.5 Definisi Pembayaran dan Status Pesanan** 

|**Kondisi**|**Status**|**Setelah deadline**|
|---|---|---|
|Belum bayar atau belum unggah|Diterima|Dibatalkan otomatis|
|Bukti terunggah, belum diverifikasi|Menunggu Validasi|Dibatalkan otomatis|
|Bukti ditolak|Bukti Tidak Valid|Dibatalkan otomatis|
|Dana/nominal/referensi valid dan status tercatat tepat waktu|Dibayar|Tetap Dibayar|



Admin bertanggung jawab memeriksa bukti sebelum batas. Bila dana telah masuk namun admin terlambat memvalidasi, pesanan tetap dibatalkan dan dana harus diselesaikan melalui rekonsiliasi. Penjadwal boleh terlambat berjalan sesuai NFR-20, tetapi seluruh aksi pembayaran langsung ditolak setelah batas. 

30 / 75 

SKPL PACOTTA | v1.6 

# **BAB 7 USE CASE** 

## **7.1 Identifikasi Aktor** 

|**Akto**<br>**r**|**Peran**|
|---|---|
|Pemb|Melihat katalog dan foto tanpa login; mendaftar, login, mengelola akun, membuat pesanan, memantau,|
|eli|mengonfirmasi, membayar dan mengunggah bukti.|
|Admi<br>n|Login, review, edit, menerima/menolak, WhatsApp, validasi.|



Sistem internal (termasuk penjadwal pembatalan otomatis) bukan aktor eksternal UML. WhatsApp dan merchant QRIS statis dipakai secara manual, tidak dimodelkan sebagai integrasi API. 

## **7.2 Use Case Diagram** 

Diagram Bab 8 memisahkan portal pembeli dan admin. Login adalah prasyarat aksi terlindungi, bukan include yang dipanggil setiap aksi. Custom opsional; harga ditentukan sebelum penerimaan. Sistem internal dan scheduler bukan aktor eksternal. 

## **7.3 Deskripsi Use Case** 

Total 33 use case; identitas UC-01–UC-20 dipertahankan. UC-21–UC-23 berasal dari v1.1 (UC-23 diubah menjadi QRIS statis pada v1.2) dan UC-24–UC-28 ditambahkan pada v1.2; UC-29 dan UC-30 pada v1.3; UC-31–UC-33 pada v1.6. 

### **UC-01 Melihat Menu, Foto dan Harga** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi FR|FR-01|
|Precondition|Website tersedia; login tidak diperlukan untuk melihat katalog.|
|Main flow|Buka katalog; sistem menampilkan foto, nama, harga dan detail produk; pengunjung dapat melihat-<br>lihat tanpa login.|
|Alternative<br>flow|Katalog kosong: tampil informasi; foto belum tersedia: gambar pengganti; klik Pesan tanpa sesi:<br>arahkan ke UC-25.|
|Postcondition|Menu, foto dan harga terlihat; belum ada pesanan dibuat.|



### **UC-02 Memilih Menu dan Additional Item** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi FR|FR-02, FR-03, FR-26|
|Precondition|Katalog tampil; pembeli login.|
|Main flow|Pilih menu, jumlah, dan opsional tambahan dari empat jenis tetap; hitung subtotal.|
|Alternative flow|Belum login: UC-25; tambahan kosong boleh dilewati; jenis di luar daftar ditolak.|
|Postcondition|Pilihan tercatat.|



31 / 75 

SKPL PACOTTA | v1.6 

### **UC-03 Mengirim Referensi Custom Karakter** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi FR|FR-04|
|Precondition|Menu dipilih; pembeli login.|
|Main flow|Pilih custom opsional; unggah foto referensi dan catatan jika ada; harga belum diisi.|
|Alternative flow|Tanpa custom: lanjut; foto salah format: tolak.|
|Postcondition|Referensi tersimpan privat ketika pesanan dibuat; harga NULL.|



### **UC-04 Mengisi Form Pesanan** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi FR|FR-05, FR-06, FR-33|
|Precondition|Item dipilih; pembeli login.|
|Main flow|Isi nama, WhatsApp (terisi dari akun), metode, tanggal dan jam pelaksanaan, alamat jika delivery,<br>additional item opsional; validasi.|
|Alternative<br>flow|Data salah atau tanggal pelaksanaan tidak memenuhi BR-17: perbaiki tanpa kehilangan input valid.|
|Postconditio<br>n|Form valid.|



### **UC-05 Mengirim Pesanan** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi<br>FR|FR-07, FR-26|
|Preconditi<br>on|Form valid; pembeli login.|
|Main flow|Kirim; backend menghitung total sementara, simpan pesanan terkait akun pembeli dan catat riwayat<br>status; tampilkan nomor pesanan dan tautan halaman pesanan.|
|Alternativ<br>e flow|Gagal transaksi: tidak ada pesanan parsial.|
|Postcondit<br>ion|Dibuat; pesanan terlihat pada akun pembeli.|



### **UC-06 Memantau Status Pesanan** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi FR|FR-19, FR-20, FR-33|
|Precondition|Pembeli login dan pemilik pesanan.|
|Main flow|Buka daftar atau halaman pesanan; sistem menampilkan status, batas pembayaran dan aksi yang sah.|



32 / 75 

SKPL PACOTTA | v1.6 

|**Atribut**|**Detail**|
|---|---|
|Alternative<br>l|Pesanan bukan milik akun atau tidak ada: akses ditolak tanpa membocorkan data; Ditolak/Bukti Tidak|
|flow|Valid/Dibatalkan: tampil alasan.|
|Postconditio<br>n|Status aktual tampil.|



### **UC-07 Konfirmasi Pesanan Diterima via WhatsApp** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Admin|
|Referensi<br>FR|FR-21, FR-25|
|Preconditio<br>n|Login; Diterima.|
|Main flow|Tinjau teks ringkasan (nomor pesanan, nominal final, batas pembayaran, tautan halaman pesanan),<br>buka tautan pembeli, kirim pesan sendiri.|
|Alternative<br>flow|WhatsApp gagal dibuka: admin dapat menyalin teks/nomor; sistem tidak mencatat pesan terkirim.|
|Postconditi<br>on|Pesan siap dikirim manual.|



### **UC-08 Melihat dan Mengonfirmasi Pesanan** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi FR|FR-13, FR-18, FR-27|
|Precondition|Pembeli login dan pemilik pesanan; Diterima; batas pembayaran belum terlewat.|
|Main flow|Lihat harga final dan batas pembayaran; pilih Jadi Memesan; simpan waktu konfirmasi; tampilkan QRIS<br>statis (UC-23).|
|Alternative<br>flow|Pilih batal sebelum konfirmasi: UC-21; batas pembayaran terlewat: pesanan dibatalkan otomatis<br>(UC-28).|
|Postcondition|Konfirmasi bayar tersimpan; QRIS statis tampil.|



### **UC-09 Mengunggah Bukti Pembayaran** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi<br>FR|FR-14|
|Preconditio<br>n|Pembeli login dan pemilik pesanan; Diterima; sudah konfirmasi; batas pembayaran belum terlewat.|
|Main flow|Bayar lewat QRIS statis dengan nominal sesuai total final; unggah bukti; server validasi file, status dan<br>batas waktu, lalu simpan; ubah status.|
|Alternative<br>flow|File tidak sah: tampil error; jika sudah menunggu: tolak unggahan ganda; setelah batas atau setelah<br>Dibatalkan: tolak.|
|Postconditi<br>on|Menunggu Validasi; dibatalkan jika belum Dibayar saat deadline terlewat.|



33 / 75 

SKPL PACOTTA | v1.6 

### **UC-10 Mengunggah Ulang Bukti Tidak Valid** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi FR|FR-17|
|Precondition|Pembeli login dan pemilik pesanan; Bukti Tidak Valid; belum melewati deadline.|
|Main flow|Baca alasan; unggah bukti baru sebelum atau tepat deadline; simpan sebagai percobaan baru.|
|Alternative<br>flow|Nominal atau pembayaran bermasalah: hubungi admin; file salah: perbaiki; lewat deadline: dibatalkan<br>dan bantuan tersedia.|
|Postconditio<br>n|Menunggu Validasi; ID pesanan tetap.|



### **UC-11 Login Admin** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Admin|
|Referensi FR|FR-08, FR-22|
|Precondition|Tidak ada sesi valid.|
|Main flow|Isi email tetap dan password melalui portal admin; sistem verifikasi is_admin=true; buat sesi; masuk<br>dashboard.|
|Alternative<br>flow|Kredensial salah: pesan umum; akses tidak diberikan.|
|Postcondition|Sesi valid.|



### **UC-12 Logout Admin** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Admin|
|Referensi FR|FR-23|
|Precondition|Sesi valid.|
|Main flow|Pilih logout; server mengakhiri sesi.|
|Alternative flow|Sesi sudah habis: arahkan login.|
|Postcondition|Sesi tidak valid lagi.|



### **UC-13 Melihat Daftar Pesanan Masuk** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Admin|
|Referensi FR|FR-09, FR-22|
|Precondition|Login.|
|Main flow|Buka daftar dan detail; lihat status, item, catatan, tanggal dan jam pelaksanaan, batas pembayaran<br>dan total.|
|Alternative<br>flow|Tanpa sesi: ditolak; kosong: pesan informatif.|
|Postcondition|Detail tampil.|



34 / 75 

SKPL PACOTTA | v1.6 

### **UC-14 Menerima Pesanan** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Admin|
|Referens<br>i FR|FR-10, FR-26, FR-38|
|Precondi<br>tion|Login; Dibuat.|
|Main<br>flow|Review kapasitas, edit tambahan bila perlu, diskusikan custom via WA, tetapkan harga custom, hitung<br>total; klik Setujui sebelum deadline; kunci harga dan ubah Diterima atomik; konfirmasi WA tersedia.|
|Alternati<br>ve flow|Jika harga custom belum ada, deadline tercapai atau status berubah, tolak Setujui. Jika tidak sanggup<br>penuhi, UC-15.|
|Postcond<br>ition|Diterima; harga final dan deadline tersimpan.|



### **UC-15 Menolak Pesanan** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Admin|
|Referensi FR|FR-11|
|Precondition|Login; Dibuat.|
|Main flow|Pilih Tolak; isi alasan; konfirmasi; set Ditolak.|
|Alternative flow|Alasan kosong/status berubah: tolak aksi.|
|Postcondition|Ditolak dan alasan terlihat.|



### **UC-16 Mengedit Pilihan Additional Item** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Admin|
|Referensi FR|FR-12, FR-26|
|Precondition|Login; Dibuat.|
|Main flow|Koreksi pilihan/jumlah hanya dari empat jenis tetap, hitung ulang; simpan.|
|Alternative flow|Jika tidak perlu lewati; jenis lain dan status bukan Dibuat ditolak.|
|Postcondition|Dibuat; total sementara berubah.|



### **UC-17 Memvalidasi Bukti Pembayaran** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Admin|
|Referensi|FR-15, FR-16|
|FR||
|Preconditio|Login; Menunggu Validasi; waktu server ≤ deadline.|
|n<br>Main flow|Periksa dana masuk, nominal terhadap total final dan referensi; jika cocok dan waktu server ≤ deadline,<br>simpan validasi atomik dan kunci status Dibayar.|



35 / 75 

SKPL PACOTTA | v1.6 

|**Atribut**|**Detail**|
|---|---|
|Alternative<br>flow|Tidak cocok: UC-18; transaksi ganda: tolak validasi; lewat deadline: batalkan otomatis dan arahkan<br>rekonsiliasi.|
|Postconditi<br>on|Dibayar bila valid.|



### **UC-18 Menandai Bukti Tidak Valid** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Admin|
|Referensi FR|FR-15, FR-17|
|Precondition|Login; Menunggu Validasi; waktu server ≤ deadline.|
|Main flow|Isi alasan; tandai bukti tidak valid; ubah status.|
|Alternative flow|Alasan kosong: tolak.|
|Postcondition|Bukti Tidak Valid, unggah ulang tersedia hanya hingga deadline.|



### **UC-19 Membuka Tautan WhatsApp ke Admin** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi FR|FR-24|
|Precondition|Login; pemilik pesanan; status Dibuat atau status bantuan yang sah.|
|Main flow|Buka WhatsApp admin dengan nomor pesanan; saat Dibuat diskusi harga custom; setelah penerimaan<br>bantuan sesuai status.|
|Alternative<br>flow|Aplikasi tidak tersedia: nomor dapat disalin.|
|Postconditio<br>n|Percakapan dibuka secara manual.|



### **UC-20 Tautan WhatsApp ke Pembeli** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Admin|
|Referensi FR|FR-25|
|Precondition|Login; Dibuat atau Diterima.|
|Main flow|Saat Dibuat buka diskusi custom; saat Diterima gunakan teks konfirmasi final.|
|Alternative flow|Nomor tidak valid: pesan error.|
|Postcondition|Percakapan siap; tidak mengklaim pesan terkirim.|



### **UC-21 Membatalkan Pesanan** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi FR|FR-18, FR-20|
|Precondition|Pembeli login dan pemilik pesanan; Dibuat atau Diterima sebelum konfirmasi.|



36 / 75 

SKPL PACOTTA | v1.6 

|**Atribut**|**Detail**|
|---|---|
|Main flow|Pilih Batalkan; konfirmasi; server cek status terakhir, ubah menjadi Dibatalkan (oleh Pembeli) dan<br>catat riwayat.|
|Alternative|Sudah konfirmasi/QR tampil: arahkan ke admin; status final: tolak.|
|flow||
|Postcondition|Dibatalkan; tidak bisa lanjut.|



### **UC-22 Menghitung Total Pesanan** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli, Admin|
|Referensi FR|FR-26|
|Precondition|Item tersedia; belum final.|
|Main flow|Saat perubahan pilihan/edit, server hitung ulang; tampilkan rincian; saat Setujui kunci nominal.|
|Alternative flow|Jumlah/harga tidak valid: tolak; setelah finalisasi tidak dapat dihitung ulang dengan harga baru.|
|Postcondition|Total akurat dan terkunci saat Diterima.|



### **UC-23 Melihat QRIS Statis dan Membayar** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi<br>FR|FR-27|
|Precondit<br>ion|Pembeli login dan pemilik pesanan; Diterima; pembeli memilih Jadi Memesan; batas pembayaran belum<br>terlewat.|
|Main flow|Sistem menampilkan QRIS statis, nominal final, batas waktu dan petunjuk; pembeli membayar melalui<br>aplikasi pembayaran eksternal dengan memasukkan nominal sesuai total final.|
|Alternativ<br>e flow|Pembeli menutup halaman: dapat membuka kembali selama Diterima dan sebelum batas; batas terlewat:<br>dibatalkan otomatis (UC-28).|
|Postcondi<br>tion|Pembayaran dilakukan di luar sistem; bukti dapat diunggah (UC-09).|



### **UC-24 Registrasi Akun Pembeli** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi FR|FR-28|
|Precondition|Pembeli belum memiliki akun.|
|Main flow|Isi nama lengkap, email, WhatsApp, kata sandi; sistem validasi dan menyimpan akun; arahkan ke<br>login.|
|Alternative<br>flow|Data tidak valid atau email sudah terdaftar: tampil pesan, input valid dipertahankan.|
|Postcondition|Akun pembeli tersimpan.|



37 / 75 

SKPL PACOTTA | v1.6 

### **UC-25 Login Pembeli** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi FR|FR-29, FR-33|
|Precondition|Akun ada; tidak ada sesi pembeli valid.|
|Main flow|Isi email dan kata sandi; sistem verifikasi; buat sesi; arahkan ke tujuan semula atau daftar menu.|
|Alternative flow|Kredensial salah: pesan umum; terlalu banyak percobaan: dibatasi sementara.|
|Postcondition|Sesi pembeli valid.|



### **UC-26 Logout Pembeli** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi FR|FR-30|
|Precondition|Sesi pembeli valid.|
|Main flow|Pilih logout; server mengakhiri sesi.|
|Alternative flow|Sesi sudah habis: arahkan ke login.|
|Postcondition|Sesi pembeli tidak valid lagi.|



### **UC-27 Mengelola Akun Pembeli** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi FR|FR-31|
|Precondition|Pembeli login.|
|Main flow|Ubah nama lengkap atau nomor WhatsApp, atau ganti kata sandi dengan kata sandi lama; sistem<br>validasi dan menyimpan.|
|Alternative<br>flow|Data tidak valid atau kata sandi lama salah: tolak perubahan.|
|Postcondition|Profil atau kata sandi diperbarui; pesanan lama tidak berubah.|



### **UC-28 Pembatalan Otomatis karena Melewati Batas Waktu Pembayaran** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Sistem (penjadwal internal, bukan aktor eksternal UML); pembeli dan admin melihat hasilnya|
|Referens<br>i FR|FR-32, FR-20|
|Precondi<br>tion|Status Diterima, Menunggu Validasi atau Bukti Tidak Valid; batas pembayaran terlewat; belum Dibayar.|
|Main<br>flow|Penjadwal mencari kandidat; dalam transaksi memeriksa ulang status dan batas; ubah status menjadi<br>Dibatalkan (oleh Sistem) dengan alasan; tandai bukti Menunggu sebagai Kedaluwarsa; catat riwayat status.|
|Alternati<br>ve flow|Sudah Dibayar tepat waktu atau status final lain: dilewati; transaksi gagal: status tidak berubah parsial dan<br>dicoba pada siklus berikutnya.|



38 / 75 

SKPL PACOTTA | v1.6 

|**Atribut**|**Detail**|
|---|---|
|Postcon<br>dition|Dibatalkan; tidak dapat dibayar, direview atau diterima lagi.|



### **UC-29 Memulihkan Kata Sandi** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Pembeli|
|Referensi<br>FR|FR-34|
|Preconditio<br>n|Pembeli belum login atau lupa kata sandi.|
|Main flow|Minta tautan reset melalui email; buka tautan; isi kata sandi dan konfirmasi; sistem validasi token,<br>simpan hash dan cabut sesi lama; login kembali.|
|Alternative<br>flow|Email tidak dikenal: respons umum; token salah/kedaluwarsa/dipakai: tolak; permintaan berulang<br>dibatasi.|
|Postconditi<br>on|Kata sandi diperbarui tanpa perubahan data pesanan.|



### **UC-30 Rekonsiliasi Pembayaran** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Admin, Pembeli|
|Referensi<br>FR|FR-24, FR-35|
|Preconditio<br>n|Laporan dana terlambat, nominal salah atau pembayaran ganda.|
|Main flow|Pembeli menghubungi admin melalui WhatsApp; admin cocokkan dana masuk, catat kasus, keputusan<br>serta bukti penyelesaian manual.|
|Alternative<br>flow|Dana tidak ditemukan: catat hasil; jika perlu refund, ikuti kebijakan usaha; tidak mengubah status final.|
|Postconditio<br>n|Kasus terdokumentasi, status pesanan tidak diaktifkan kembali.|



### **UC-31 Mengubah Kata Sandi Admin** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Admin|
|Referensi FR|FR-36|
|Precondition|Login admin.|
|Main flow|Masukkan password lama, baru, konfirmasi; validasi dan simpan hash.|
|Alternative flow|Password lama salah: tolak.|
|Postcondition|Password berubah, email tetap.|



39 / 75 

SKPL PACOTTA | v1.6 

### **UC-32 Memulihkan Kata Sandi Admin** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Admin|
|Referensi FR|FR-37|
|Precondition|Lupa password; portal admin.|
|Main flow|Masukkan email tetap, buka link email, isi password baru; validasi token dan role, cabut sesi lama.|
|Alternative flow|Token salah/expired/peran berbeda: tolak.|
|Postcondition|Password berubah; login admin kembali.|



### **UC-33 Menetapkan Harga Custom Karakter** 

|**Atribut**|**Detail**|
|---|---|
|Aktor|Admin|
|Referensi FR|FR-38, FR-24, FR-25, FR-26|
|Precondition|Dibuat; diskusi WA selesai.|
|Main flow|Periksa foto/catatan, tetapkan harga total custom per baris item, catat admin dan waktu, hitung total;<br>Setujui mengunci harga.|
|Alternative<br>flow|Harga belum diisi: Setujui ditolak; harga negatif/status bukan Dibuat ditolak.|
|Postconditio<br>n|Harga custom tercatat; sebelum Setujui status tetap Dibuat.|



40 / 75 

SKPL PACOTTA | v1.6 

# **BAB 8 DIAGRAM SISTEM** 

## **8.1 Use Case Diagram — Pembeli** 

Katalog publik; login sebelum Pesan. Additional item dan custom karakter opsional. 



<!-- Start of picture text -->
Sistem Pacotta — Pembeli<br>UC-01<br>Melihat Menu, Foto dan Harga<br>UC-02<br>Memilih Menu dan Additional Item<br>UC-03<br>Mengirim Referensi Custom Karakter<br>UC-04<br>Mengisi Form Pesanan<br>UC-05<br>Mengirim Pesanan<br>UC-06<br>Memantau Status Pesanan<br>UC-08<br>Melihat dan Mengonfirmasi Pesanan<br>UC-09<br>Mengunggah Bukti Pembayaran<br>UC-10<br>Mengunggah Ulang Bukti Tidak Valid<br>Pembeli<br>UC-19<br>Membuka Tautan WhatsApp ke Admin<br>UC-21<br>Membatalkan Pesanan<br>UC-22<br>Menghitung Total Pesanan<br>UC-23<br>Melihat QRIS Statis dan Membayar<br>UC-24<br>Registrasi Akun Pembeli<br>UC-25<br>Login Pembeli<br>UC-26<br>Logout Pembeli<br>UC-27<br>Mengelola Akun Pembeli<br>UC-29<br>Memulihkan Kata Sandi<br><!-- End of picture text -->

41 / 75 

SKPL PACOTTA | v1.6 

## **8.1 Use Case Diagram — Admin** 

Asosiasi aktor dan fungsi; login adalah prasyarat tindakan terlindungi. UC-28 adalah penjadwal internal, bukan aktor eksternal. UC-30 melibatkan pembeli melalui laporan bantuan. 



<!-- Start of picture text -->
Sistem Pacotta — Admin<br>UC-07<br>Konfirmasi Pesanan Diterima via WhatsApp<br>UC-11<br>Login Admin<br>UC-12<br>Logout Admin<br>UC-13<br>Melihat Daftar Pesanan Masuk<br>UC-14<br>Menerima Pesanan<br>UC-15<br>Menolak Pesanan<br>UC-16<br>Mengedit Pilihan Additional Item<br>UC-17<br>Admin<br>Memvalidasi Bukti Pembayaran<br>UC-18<br>Menandai Bukti Tidak Valid<br>UC-20<br>Tautan WhatsApp ke Pembeli<br>UC-22<br>Menghitung Total Pesanan<br>UC-30<br>Rekonsiliasi Pembayaran<br>UC-31<br>Mengubah Kata Sandi Admin<br>UC-32<br>Memulihkan Kata Sandi Admin<br>UC-33<br>Menetapkan Harga Custom Karakter<br><!-- End of picture text -->

42 / 75 

SKPL PACOTTA | v1.6 

## **8.2a Activity Diagram — Pemesanan dan review** 

Setujui merupakan akhir review; harga custom belum diisi tidak dianggap Rp0. Penolakan mencatat alasan. 



<!-- Start of picture text -->
Mulai<br>Katalog publik: lihat foto dan harga<br>Pesan?<br>Ya Tidak<br>Login pembeli / registrasi jika perlu Selesai / lihat katalog<br>Tidak<br>Login berhasil?<br>Ya<br>Pilih kue, jumlah; 4 tambahan opsional<br>Custom: foto dan catatan (opsional)<br>Isi delivery/pick up, tanggal & jam<br>Tidak<br>Form valid & sebelum cutoff?<br>Ya<br>Simpan data; total sementara<br>Status Dibuat<br>Batal oleh pembeli?<br>Tidak Ya<br>Review kapasitas; koreksi tambahan jika perlu Dibatalkan<br>Ada custom?<br>Ya<br>DiskusiAdminWhatsAppmenetapkansebelumhargapersetujuancustom Tidak<br>Harga belum lengkap; masih ada waktu<br>Layak diterima dan harga lengkap<br>serta waktu < deadline?<br>Ya Tidak layak / batas habis<br>Setujui: kunciStatusharga,Diterimasimpan deadline Ditolak + alasan<br>Konfirmasi WhatsApp final<br>Lanjut pembayaran<br><!-- End of picture text -->

43 / 75 

SKPL PACOTTA | v1.6 

## **8.2b Activity Diagram — Pembayaran dan pembatalan** 

Penjadwal membatalkan Diterima, Menunggu Validasi dan Bukti Tidak Valid ketika lewat batas. Dibayar tepat waktu tidak dibatalkan; dana terlambat ditangani manual. 



<!-- Start of picture text -->
Diterima<br>Jadi memesan?<br>Ya Tidak / batal<br>Tampilkan QRIS statis + total final + deadline Dibatalkan oleh pembeli<br>Bayar di luar website; unggah bukti<br>Bukti tercatat ≤deadline?<br>Ya<br>Menunggu Validasi<br>Waktu server ≤deadline?<br>Ya<br>Admin periksa dana, nominal dan referensi Tidak, setelah batas<br>Valid dan ≤deadline? Tidak<br>Ya Tidak<br>Dibayar; kunci pesanan Deadline terlewat?<br>Tidak Ya<br>Bukti Tidak Valid + alasan Dibatalkan otomatis; bantuan rekonsiliasi<br>Unggah ulang bukti<br><!-- End of picture text -->

44 / 75 

SKPL PACOTTA | v1.6 

## **8.2c Activity Diagram — Portal dan pemulihan akses** 

Admin tidak dapat registrasi atau mengganti email. Pembeli hanya dapat registrasi dengan role pembeli. 



<!-- Start of picture text -->
Buka portal<br>Portal admin?<br>Tidak Ya<br>Email + password pembeli Email tetap + password<br>Role is_admin=false Role is_admin=true<br>Lupa password?<br>Ya Tidak<br>Minta link reset di portal terkait Kredensial, aktif dan role sesuai?<br>Ya<br>Email akun terdaftar; token hash terikat portal Sesi aman; dashboard sesuai portal<br>Tidak<br>Token valid, belum dipakai, role cocok?<br>Ya Tidak<br>Simpan hash baru; cabut sesi lama Tolak; pesan umum<br><!-- End of picture text -->

45 / 75 

SKPL PACOTTA | v1.6 

## **8.3a Sequence Diagram — Pengajuan dan review** 

Skenario sukses. Jika pesanan dibatalkan, harga belum lengkap atau batas tercapai, Setujui gagal. Penolakan hanya pada Dibuat dan mencatat alasan. 



<!-- Start of picture text -->
Pembeli Website Database Admin WhatsApp<br>Katalog publik; klik Pesan dan<br>login<br>Verifikasi pembeli dan<br>kepemilikan sesi<br>Menu, tambahan, foto/catatan,<br>jadwal<br>Validasi & simpan Dibuat;<br>custom harga NULL<br>Login admin; review pesanan dan kapasitas<br>Tampilkan foto, catatan, total sementara<br>Diskusi harga custom (jika<br>ada)<br>Konfirmasi diskusi manual<br>Tetapkan harga custom, koreksi tambahan<br>Simpan harga dan identitas<br>admin (Dibuat)<br>Setujui (alternatif: Tolak + alasan)<br>Kunci total + deadline;<br>Diterima atomik<br>Kirim konfirmasi final manual<br><!-- End of picture text -->

46 / 75 

SKPL PACOTTA | v1.6 

## **8.3b Sequence Diagram — Pembayaran** 

Alternatif: bukti tidak valid → alasan → unggah ulang sampai deadline; jika batas lewat sebelum validasi, scheduler membatalkan. Rekonsiliasi manual tidak mengaktifkan kembali pesanan. 



<!-- Start of picture text -->
Pembeli Website Database Admin Merchant QRIS<br>Jadi memesan; lihat QRIS<br>statis dan deadline<br>Bayar nominal final di luar website<br>Unggah bukti sebelum/tepat<br>batas<br>Simpan bukti; Menunggu<br>Validasi atomik<br>Cek dana masuk, nominal dan<br>referensi<br>Validasi (sebelum/tepat batas)<br>Kunci baris; valid dan unik →<br>Dibayar<br>Tampilkan status Dibayar<br><!-- End of picture text -->

47 / 75 

SKPL PACOTTA | v1.6 

## **8.3c Sequence Diagram — Pembatalan dan rekonsiliasi** 

Guard yang sama dijalankan ketika aksi pembayaran/validasi diakses. Jika Dibayar tepat waktu, scheduler melewati pesanan. 



<!-- Start of picture text -->
Scheduler Website Database Admin Pembeli<br>Periksa waktu server ><br>deadline<br>Lock pesanan; status belum<br>Dibayar?<br>Dibatalkan; catat waktu,<br>alasan, riwayat<br>Lihat status; buka bantuan pembayaran<br>Laporkan dana via WhatsApp<br>manual<br>Catat hasil pemeriksaan/refund manual<br>Simpan kasus; status final<br>tidak berubah<br><!-- End of picture text -->

48 / 75 

SKPL PACOTTA | v1.6 

## **8.3d Sequence Diagram — Reset password dua portal** 

Respons umum jika email tidak dikenal; token invalid/expired/role berbeda ditolak. Ganti password saat login memerlukan password lama; email admin tetap. 



<!-- Start of picture text -->
Pengguna Portal Database Email<br>Lupa password: isi email di portal<br>sesuai role<br>Cari akun aktif dan role cocok;<br>simpan hash token<br>Kirim link reset hanya ke email terdaftar<br>Buka link reset portal yang tepat<br>Password baru + konfirmasi + token<br>Validasi token/role/expiry; hash<br>baru; hapus token<br>Cabut sesi lama; login kembali<br><!-- End of picture text -->

49 / 75 

SKPL PACOTTA | v1.6 

## **8.4 Entity Relationship Diagram (ERD)** 

ERD logis 11 entitas. Tipe, PK/FK/UQ diturunkan langsung dari Bab 9.2; kardinalitas dan constraint lengkap pada Bab 9.3–9.5. PDF ERD terpisah dapat diperbesar. 



<!-- Start of picture text -->
PACOTTA v1.6 — ERD LOGIS | 11 ENTITAS<br>PK / FK / UQ • Angka di ujung relasi = kardinalitas<br>USER<br>Atribut Tipe Kunci<br>id_user BIGINT PK<br>email VARCHAR(150) UQ<br>password_hash VARCHAR(255)<br>nama VARCHAR(100)<br>no_whatsapp VARCHAR(20)<br>0..1 is_admin BOOLEAN 1<br>1 aktif BOOLEAN<br>0..1 created_at DATETIME 0..1<br>updated_at DATETIME<br>1 0..1 0..1<br>pembeli_id admin_finalisasi_id id_user<br>PESANAN<br>Atribut Tipe Kunci<br>0..N pesanan_id BIGINT PK<br>pembeli_id BIGINT FK<br>nomor_pesanan VARCHAR(40) UQ<br>nama_pembeli VARCHAR(100)<br>kontak_pembeli VARCHAR(20)<br>metode_pengambilan ENUM<br>alamat_pengiriman TEXT<br>MENU<br>jam_pelaksanaan TIME<br>Atribut Tipe Kunci ADDITIONAL_ITEM RESET_PASSWORD_TOKEN<br>tanggal_pelaksanaan DATE<br>menu_id BIGINT PK Atribut Tipe Kunci catatan_custom TEXT 0..1 Atribut Tipe Kunci<br>nama_menu VARCHAR(100) additional_id BIGINT PK id_user BIGINT PK, FK<br>biaya_pengiriman DECIMAL(14,2)<br>deskripsi TEXT kode ENUM UQ admin_id admin_id pembeli_id admin_id token_hash VARCHAR(255)<br>total_harga DECIMAL(14,2)<br>harga_dasar DECIMAL(14,2) nama_item VARCHAR(100) dibuat_pada DATETIME<br>status ENUM<br>gambar_menu VARCHAR(255) harga_default DECIMAL(14,2) kedaluwarsa_pada DATETIME<br>catatan_penolakan TEXT<br>kategori VARCHAR(50) aktif BOOLEAN portal ENUM<br>dibuat_pada DATETIME<br>tersedia BOOLEAN 1 diperbarui_pada DATETIME<br>1 difinalisasi_pada DATETIME<br>batas_pembayaran_pada DATETIME<br>konfirmasi_bayar_pada DATETIME<br>dibatalkan_pada DATETIME<br>dibatalkan_oleh ENUM<br>alasan_pembatalan VARCHAR(255)<br>0..N dibayar_pada DATETIME 1<br>1 admin_finalisasi_id BIGINT FK<br>1<br>admin_id<br>REKONSILIASI_PEMBAYARAN<br>PEMBAYARAN<br>Atribut Tipe Kunci<br>Atribut Tipe Kunci RIWAYAT_STATUS_PESANAN<br>0..N1..N item_idpesanan_id AtributITEM_PESANAN BIGINTBIGINT Tipe Kunci PKFK 0..N0..N pesanan_additional_idpesanan_idadditional_id PESANAN_ADDITIONAL_ITEMAtribut BIGINTBIGINTBIGINT Tipe Kunci PKFKFK 0..N0..N rekonsiliasi_idpesanan_idadmin_idjenis_masalahnominal_dana BIGINTBIGINTBIGINTENUMDECIMAL(14,2) PKFKFK 0..N pembayaran_idpesanan_idmetode_bayarfile_bukti BIGINTBIGINTVARCHAR(50)VARCHAR(255) PKFK 1..N riwayat_idpesanan_idstatus_lama Atribut BIGINTBIGINTENUM Tipe Kunci PKFK<br>menu_id BIGINT FK status_validasi ENUM status_baru ENUM<br>nama_item_snapshot VARCHAR(100) referensi_transaksi VARCHAR(150)<br>jumlah INTEGER jumlah INTEGER status_kasus ENUM nominal_pembayaran DECIMAL(14,2) 0..N diubah_oleh ENUM<br>catatan_item TEXT harga_satuan_snapshot DECIMAL(14,2) keputusan TEXT referensi_transaksi VARCHAR(150) UQ 0..N pembeli_id BIGINT FK<br>harga_satuan DECIMAL(14,2) diunggah_pada DATETIME admin_id BIGINT FK<br>diedit_oleh_admin BOOLEAN nominal_refund DECIMAL(14,2)<br>nama_menu_snapshot VARCHAR(100) divalidasi_pada DATETIME keterangan VARCHAR(255)<br>diedit_pada DATETIME bukti_penyelesaian VARCHAR(255)<br>1 dibuat_pada DATETIME 0..N catatan_validasi TEXT diubah_pada DATETIME<br>admin_id BIGINT FK<br>diselesaikan_pada DATETIME<br>CUSTOM_KARAKTER<br>Atribut Tipe Kunci<br>0..1 custom_id BIGINT PK<br>item_id BIGINT FK, UQ<br>foto_referensi_path VARCHAR(255)<br>catatan TEXT<br>0..N harga_final DECIMAL(14,2)<br>admin_id BIGINT FK<br>ditetapkan_pada DATETIME<br><!-- End of picture text -->

50 / 75 

SKPL PACOTTA | v1.6 

# **BAB 9 RANCANGAN DATABASE KONSEPTUAL DAN LOGIS** 

## **9.1 Identifikasi Entitas** 

|**Entitas**|**Fungsi**|
|---|---|
|USER|Akun admin dan pembeli; email unik, is_admin dan status aktif.|
|MENU|Katalog publik dengan foto dan harga.|
|PESANAN|Header, pemilik, jadwal, total, deadline, status dan finalisasi.|
|ITEM_PESANAN|Baris kue, jumlah, snapshot nama/harga.|
|ADDITIONAL_ITEM|Master empat pilihan tetap.|
|PESANAN_ADDITIONAL_ITEM|Pilihan tambahan per pesanan, jumlah dan snapshot harga.|
|CUSTOM_KARAKTER|Foto/catatan pembeli serta harga dan identitas admin penetap; per item (asumsi).|
|PEMBAYARAN|Percobaan unggah bukti dan pemeriksaan dana.|
|RIWAYAT_STATUS_PESANAN|Audit perubahan status.|
|RESET_PASSWORD_TOKEN|Token reset untuk dua portal.|
|REKONSILIASI_PEMBAYARAN|Kasus dana terlambat, kurang/lebih atau ganda.|



## **9.2 Atribut, Primary Key dan Foreign Key** 

PK = primary key; FK = foreign key; AI = auto increment; NN = NOT NULL. Semua FK USER menunjuk USER.id_user. Tipe uang DECIMAL. Waktu mengikuti WIB; DATE dan TIME pelaksanaan tetap terpisah. 

### **Entitas: USER** 

|**Atribut**|**Tipe**|**Constraint**|**Deskripsi**|
|---|---|---|---|
|id_user|BIGINT|PK, AI|Identitas akun|
|email|VARCHAR(150)|NN, UNIQUE|Email login unik; email admin tetap|
|password_hash|VARCHAR(255)|NN|Hash kata sandi|
|nama|VARCHAR(100)|NN|Nama akun|
|no_whatsapp|VARCHAR(20)|NULL|Wajib untuk pembeli; format internasional|
|is_admin|BOOLEAN|NN, default false|True admin; false pembeli; tidak dapat ditentukan pembeli|
|aktif|BOOLEAN|NN, default true|Status akun|
|created_at|DATETIME|NN|Waktu dibuat|
|updated_at|DATETIME|NN|Waktu diperbarui|



### **Entitas: MENU** 

|**Atribut**|**Tipe**|**Constraint**|**Deskripsi**|
|---|---|---|---|
|menu_id|BIGINT|PK, AI|Identitas menu|
|nama_menu|VARCHAR(100)|NN|Nama menu|
|deskripsi|TEXT|NULL|Deskripsi|



51 / 75 

SKPL PACOTTA | v1.6 

|**Atribut**|**Tipe**|**Constraint**|**Deskripsi**|
|---|---|---|---|
|harga_dasar|DECIMAL(14,2)|NN, >=0|Harga dasar|
|gambar_menu|VARCHAR(255)|NULL|Path foto produk publik dari aset katalog; fallback bila kosong|
|kategori|VARCHAR(50)|NULL|Kategori|
|tersedia|BOOLEAN|NN, default true|Ketersediaan|



### **Entitas: PESANAN** 

|**Atribut**|**Tipe**|**Constrai**<br>**nt**|**Deskripsi**|
|---|---|---|---|
|pesanan_id|BIGINT|PK, AI|Identitas internal|
|pembeli_id|BIGINT|NN, FK<br>USER|USER dengan is_admin=false, pemilik pesanan|
|nomor_pesa<br>nan|VARCH<br>AR(40)|NN,<br>UNIQUE|Kode pesanan untuk pembeli|
|nama_pem<br>beli|VARCH<br>AR(100<br>)|NN|Salinan nama pembeli saat pemesanan|
|kontak_pem<br>beli|VARCH<br>AR(20)|NN|Salinan nomor WhatsApp format internasional saat pemesanan|
|metode_pe<br>ngambilan|ENUM|NN|delivery, pick_up|
|alamat_pen<br>giriman|TEXT|NULL|Wajib untuk delivery|
|jam_pelaks<br>anaan|TIME|NN|Jam pengambilan/pengiriman WIB; tidak mengubah deadline|
|tanggal_pel<br>aksanaan|DATE|NN|Tanggal pengambilan/pengiriman; dasar batas pembayaran; tanggal dan jam<br>tidak diubah setelah pesanan dibuat; minimal H+1; batas pembayaran masih di<br>masa depan saat dibuat|
|catatan_cus<br>tom|TEXT|NULL|Catatan umum pesanan (opsional, bukan referensi custom karakter)|
|biaya_pengi<br>riman|DECIM<br>AL(14,<br>2)|NN,<br>>=0,<br>default 0|Ongkir jika berlaku; aturan perlu konfirmasi|
|total_harga|DECIM<br>AL(14,<br>2)|NN, >=0|Total sementara/final; custom NULL belum termasuk|
|status|ENUM|NN,<br>default<br>Dibuat|Tujuh status BR-01 (Dibuat, Diterima, Ditolak, Dibatalkan, Menunggu Validasi,<br>Bukti Tidak Valid, Dibayar)|
|catatan_pe<br>nolakan|TEXT|NULL|Wajib jika Ditolak|
|dibuat_pad<br>a|DATETI<br>ME|NN|Waktu dibuat|
|diperbarui_<br>pada|DATETI<br>ME|NN|Waktu perubahan terakhir|
|difinalisasi_<br>pada|DATETI<br>ME|NULL|Saat harga dikunci dan Diterima|



52 / 75 

SKPL PACOTTA | v1.6 

|**Atribut**|**Tipe**|**Constrai**<br>**nt**|**Deskripsi**|
|---|---|---|---|
|batas_pemb<br>ayaran_pad<br>a|DATETI<br>ME|NULL|Batas pembayaran WIB: H-1 pukul 19.00 dari tanggal_pelaksanaan; diisi saat<br>Setujui|
|konfirmasi_<br>bayar_pada|DATETI<br>ME|NULL|Saat pembeli memilih Jadi Memesan|
|dibatalkan_<br>pada|DATETI<br>ME|NULL|Waktu pembatalan (oleh pembeli atau sistem)|
|dibatalkan_<br>oleh|ENUM|NULL|Pembeli, Sistem; wajib saat status Dibatalkan|
|alasan_pem<br>batalan|VARCH<br>AR(255<br>)|NULL|Wajib untuk pembatalan otomatis (melewati batas waktu pembayaran)|
|dibayar_pad<br>a|DATETI<br>ME|NULL|Waktu dinyatakan valid, wajib ≤ batas pembayaran|
|admin_finali<br>sasi_id|BIGINT|NULL, FK<br>USER|Admin yang menyetujui; wajib saat finalisasi|



### **Entitas: ITEM_PESANAN** 

|**Atribut**|**Tipe**|**Constraint**|**Deskripsi**|
|---|---|---|---|
|item_id|BIGINT|PK, AI|Identitas item|
|pesanan_id|BIGINT|NN, FK PESANAN|Pesanan induk|
|menu_id|BIGINT|NN, FK MENU|Menu yang dipilih|
|jumlah|INTEGER|NN, >=1|Jumlah unit|
|catatan_item|TEXT|NULL|Catatan khusus|
|harga_satuan|DECIMAL(14,2)|NN, >=0|Snapshot harga menu per unit|
|nama_menu_snapshot|VARCHAR(100)|NN|Nama menu saat pemesanan|



### **Entitas: ADDITIONAL_ITEM** 

|**Atribut**|**Tipe**|**Constraint**|**Deskripsi**|
|---|---|---|---|
|additional_id|BIGINT|PK, AI|Identitas jenis tambahan|
|kode|ENUM|NN, UNIQUE|LILIN, PISAU_KUE, KARTU_UCAPAN, PAPER_BAG; empat baris<br>master|
|nama_item|VARCHAR(100)|NN|Nama tampilan|
|harga_defaul<br>t|DECIMAL(14,2<br>)|NN, >=0|Harga satuan tetap dari pemilik; seed developer|
|aktif|BOOLEAN|NN, default<br>true|Ketersediaan, tidak ada CRUD admin pada baseline|



### **Entitas: PESANAN_ADDITIONAL_ITEM** 

|**Atribut**|**Tipe**|**Constraint**|**Deskripsi**|
|---|---|---|---|
|pesanan_additional_id|BIGINT|PK, AI|Identitas pilihan tambahan|
|pesanan_id|BIGINT|NN, FK PESANAN|Pesanan induk|



53 / 75 

SKPL PACOTTA | v1.6 

|**Atribut**|**Tipe**|**Constraint**|**Deskripsi**|
|---|---|---|---|
|additional_id|BIGINT|NN, FK<br>ADDITIONAL_ITEM|Jenis tambahan tetap|
|nama_item_snapshot|VARCHAR(100<br>)|NN|Nama saat dipilih|
|jumlah|INTEGER|NN, >=1|Jumlah satuan|
|harga_satuan_snapsho<br>t|DECIMAL(14,2<br>)|NN, >=0|Harga dari master saat dipilih; bukan harga<br>custom|
|diedit_oleh_admin|BOOLEAN|NN, default false|Penanda koreksi admin|
|diedit_pada|DATETIME|NULL|Waktu koreksi|



### **Entitas: CUSTOM_KARAKTER** 

|**Atribut**|**Tipe**|**Constraint**|**Deskripsi**|
|---|---|---|---|
|custom_id|BIGINT|PK, AI|Identitas custom|
|item_id|BIGINT|NN, UNIQUE, FK<br>ITEM_PESANAN|Baris item kue; maksimal satu custom per baris (asumsi)|
|foto_referensi_<br>path|VARCHAR(2<br>55)|NN|Foto privat yang diunggah pembeli|
|catatan|TEXT|NULL|Catatan pembeli|
|harga_final|DECIMAL(14<br>,2)|NULL, >=0|Harga total custom per baris; NULL belum ditetapkan; 0<br>eksplisit gratis|
|admin_id|BIGINT|NULL, FK USER|Admin penetap harga; wajib jika harga terisi|
|ditetapkan_pad<br>a|DATETIME|NULL|Waktu penetapan terakhir; wajib jika harga terisi|



### **Entitas: PEMBAYARAN** 

|**Atribut**|**Tipe**|**Constraint**|**Deskripsi**|
|---|---|---|---|
|pembayaran_id|BIGINT|PK, AI|Identitas percobaan|
|pesanan_id|BIGINT|NN, FK PESANAN|Pesanan terkait|
|metode_bayar|VARCHAR(5<br>0)|NN, default QRIS<br>Statis|Metode pembayaran; QRIS statis hanya berupa nilai metode,<br>bukan entitas|
|file_bukti|VARCHAR(2<br>55)|NN|Lokasi privat bukti|
|status_validasi|ENUM|NN|Menunggu, Valid, Tidak Valid, Kedaluwarsa|
|nominal_pembay<br>aran|DECIMAL(1<br>4,2)|NULL|Nominal dana masuk terverifikasi; harus sama dengan total<br>final saat Valid|
|referensi_transak<br>si|VARCHAR(1<br>50)|NULL, UNIQUE|Referensi dana masuk valid; wajib saat Valid|
|diunggah_pada|DATETIME|NN|Waktu unggah; unggahan diterima hanya bila paling lambat<br>batas pembayaran|
|divalidasi_pada|DATETIME|NULL|Waktu keputusan admin; Valid wajib ≤ deadline|
|catatan_validasi|TEXT|NULL|Wajib saat Tidak Valid|
|admin_id|BIGINT|NULL, FK USER|Admin pemeriksa|



54 / 75 

SKPL PACOTTA | v1.6 

### **Entitas: RIWAYAT_STATUS_PESANAN** 

|**Atribut**|**Tipe**|**Constraint**|**Deskripsi**|
|---|---|---|---|
|riwayat_id|BIGINT|PK, AI|Identitas catatan riwayat|
|pesanan_id|BIGINT|NN, FK PESANAN|Pesanan terkait|
|status_lama|ENUM|NULL|Status sebelum perubahan; kosong saat pesanan dibuat|
|status_baru|ENUM|NN|Status sesudah perubahan|
|diubah_oleh|ENUM|NN|Pembeli, Admin, Sistem|
|pembeli_id|BIGINT|NULL, FK USER|Wajib bila diubah_oleh Pembeli|
|admin_id|BIGINT|NULL, FK USER|Wajib bila diubah_oleh Admin|
|keterangan|VARCHAR(255)|NULL|Alasan atau konteks, misalnya melewati batas waktu pembayaran|
|diubah_pada|DATETIME|NN|Waktu perubahan (WIB)|



### **Entitas: RESET_PASSWORD_TOKEN** 

|**Atribut**|**Tipe**|**Constraint**|**Deskripsi**|
|---|---|---|---|
|id_user|BIGINT|PK, FK USER|Satu token aktif per akun|
|token_hash|VARCHAR(255)|NN|Hash token acak|
|dibuat_pada|DATETIME|NN|Waktu diterbitkan|
|kedaluwarsa_pada|DATETIME|NN|Batas penggunaan; token dihapus setelah dipakai|
|portal|ENUM|NN|admin atau pembeli, sesuai role USER|



### **Entitas: REKONSILIASI_PEMBAYARAN** 

|**Atribut**|**Tipe**|**Constraint**|**Deskripsi**|
|---|---|---|---|
|rekonsiliasi_id|BIGINT|PK, AI|ID kasus|
|pesanan_id|BIGINT|NN, FK<br>PESANAN|Pesanan terkait|
|admin_id|BIGINT|NN, FK USER|Pemeriksa|
|jenis_masalah|ENUM|NN|Terlambat, kurang, lebih, ganda, dana masuk sebelum<br>pembatalan|
|nominal_dana|DECIMAL(14,2<br>)|NULL|Dana teridentifikasi|
|referensi_transaks<br>i|VARCHAR(150<br>)|NULL|Referensi merchant untuk penelusuran|
|status_kasus|ENUM|NN|Terbuka, selesai|
|keputusan|TEXT|NULL|Hasil pemeriksaan dan tindakan manual|
|nominal_refund|DECIMAL(14,2<br>)|NULL|Nominal pengembalian aktual|
|bukti_penyelesaia<br>n|VARCHAR(255<br>)|NULL|Lokasi privat bukti/rekaman penyelesaian|
|dibuat_pada|DATETIME|NN|Waktu kasus dicatat|
|diselesaikan_pada|DATETIME|NULL|Waktu penyelesaian|



55 / 75 

SKPL PACOTTA | v1.6 

## **9.3 Relasi dan Kardinalitas** 

|**Induk**|**Anak**|**FK pada anak**|**Induk per anak**|**Anak per induk**|
|---|---|---|---|---|
|USER|PESANAN|pembeli_id|1|0..N|
|USER|PESANAN|admin_finalisasi_id|0..1|0..N|
|MENU|ITEM_PESANAN|menu_id|1|0..N|
|PESANAN|ITEM_PESANAN|pesanan_id|1|1..N|
|ITEM_PESANAN|CUSTOM_KARAKTER|item_id|1|0..1|
|USER|CUSTOM_KARAKTER|admin_id|0..1|0..N|
|PESANAN|PESANAN_ADDITIONAL_ITEM|pesanan_id|1|0..N|
|ADDITIONAL_ITEM|PESANAN_ADDITIONAL_ITEM|additional_id|1|0..N|
|PESANAN|PEMBAYARAN|pesanan_id|1|0..N|
|USER|PEMBAYARAN|admin_id|0..1|0..N|
|PESANAN|RIWAYAT_STATUS_PESANAN|pesanan_id|1|1..N|
|USER|RIWAYAT_STATUS_PESANAN|pembeli_id|0..1|0..N|
|USER|RIWAYAT_STATUS_PESANAN|admin_id|0..1|0..N|
|USER|RESET_PASSWORD_TOKEN|id_user|1|0..1|
|PESANAN|REKONSILIASI_PEMBAYARAN|pesanan_id|1|0..N|
|USER|REKONSILIASI_PEMBAYARAN|admin_id|1|0..N|



## **9.4 Data Dictionary** 

Tabel Bab 9.2 merupakan kamus data lengkap: setiap atribut memiliki nama, tipe, nullability, constraint, dan deskripsi. Tidak dibuat daftar duplikat terpisah agar tidak berbeda dengan ERD. 

## **9.5 Penjelasan Struktur Data dan Constraint** 

- USER.email unik secara global; role tidak dapat diubah lewat registrasi/profil. Guard admin dan pembeli berbeda. FK pembeli_id wajib merujuk USER.is_admin=false; FK admin_id/ admin_finalisasi_id wajib merujuk USER.is_admin=true, ditegakkan oleh service/policy dan uji integritas. 

- Empat master ADDITIONAL_ITEM disiapkan melalui seed; UNIQUE(pesanan_id, additional_id) pada PESANAN_ADDITIONAL_ITEM. Jenis master tidak dapat ditambah lewat website. Snapshot nama/ harga menjaga riwayat transaksi; subtotal diturunkan dari jumlah × harga sehingga tidak disimpan ganda. 

- CUSTOM_KARAKTER hanya foto dan catatan yang diinput pembeli. Harga, admin_id dan ditetapkan_pada adalah metadata input admin. Jika harga NULL, kedua metadata NULL; jika harga terisi, keduanya wajib. UNIQUE(item_id) membatasi satu desain per baris; desain berbeda menggunakan item terpisah. Tidak menyimpan pesanan_id redundan pada custom karena diperoleh dari item. 

- PESANAN.total_harga sementara belum memasukkan custom yang NULL; finalisasi memeriksa seluruh custom, kapasitas, status Dibuat dan deadline secara atomik. Snapshot menu, tambahan dan harga custom tidak berubah setelah Diterima. 

- PEMBAYARAN: referensi transaksi valid unik; maksimal satu pembayaran Valid dan satu Menunggu per pesanan, dijaga transaksi/row lock dan constraint unik kondisional (misalnya generated column MySQL). Admin pemeriksa wajib saat validasi; alasan wajib jika tidak valid. Setelah deadline pembayaran aktif dapat diberi Kedaluwarsa; pesanan Dibatalkan tetap final. 

56 / 75 

SKPL PACOTTA | v1.6 

- RIWAYAT_STATUS_PESANAN: diubah_oleh=Pembeli memerlukan pembeli_id; Admin memerlukan admin_id; Sistem keduanya NULL. Riwayat awal status_lama NULL; append-only. Tidak menghapus pesanan/riwayat melalui cascade dari akun atau menu. 

- RESET_PASSWORD_TOKEN: token hash, hanya satu aktif per user, role portal sesuai akun, hapus setelah penggunaan/reset; token baru menggantikan lama; sesi lama dicabut. Tidak ada OTP atau verifikasi email registrasi. 

- Index disarankan pada PESANAN(pembeli_id, status), PESANAN(status, batas_pembayaran_pada), PEMBAYARAN(pesanan_id, status_validasi) dan RIWAYAT_STATUS_PESANAN(pesanan_id, diubah_pada). 

- Foto katalog publik; foto referensi custom dan bukti pembayaran privat. Pengelolaan katalog oleh admin tetap di luar scope. 

57 / 75 

SKPL PACOTTA | v1.6 

# **BAB 10 TRACEABILITY MATRIX** 

## **10.1 Kebutuhan Fungsional ↔ WBS dan Aktivitas** 

|**FR**|**Kebutuhan**|**WBS**|**AON**<br>**(usulan)**|**Uji**|
|---|---|---|---|---|
|FR-0<br>1|Menampilkan Daftar Menu, Foto dan Harga|4.1.1, 4.1.2|O, P|TC-<br>FR-01|
|FR-0<br>2|Memilih Menu|4.1.1|O|TC-<br>FR-02|
|FR-0<br>3|Memilih Additional Item|4.1.3|O, Q, P|TC-<br>FR-03|
|FR-0<br>4|Mengirim Referensi Custom Karakter|4.1.3|Q|TC-<br>FR-04|
|FR-0<br>5|Mengisi Form Pesanan|4.2.1|R|TC-<br>FR-05|
|FR-0<br>6|Validasi Form Pesanan|4.2.1, 4.2.2|R, T|TC-<br>FR-06|
|FR-0<br>7|Membuat dan Menyimpan Pesanan|4.2.2, 4.2.3|T, S|TC-<br>FR-07|
|FR-0<br>8|Login Admin|4.6.1, 4.6.2|U, V, AN|TC-<br>FR-08|
|FR-0<br>9|Melihat Daftar Pesanan Masuk|4.3.1|W|TC-<br>FR-09|
|FR-1<br>0|Menerima Pesanan|4.3.2|X, Y, AV|TC-<br>FR-10|
|FR-1<br>1|Menolak Pesanan|4.3.2|X|TC-<br>FR-11|
|FR-1<br>2|Mengedit Pilihan Additional Item|4.3.3|Y|TC-<br>FR-12|
|FR-1<br>3|Menampilkan Halaman Konfirmasi Pembayaran|4.4.1|Z|TC-<br>FR-13|
|FR-1<br>4|Mengunggah Bukti Pembayaran|4.4.1|Z|TC-<br>FR-14|
|FR-1<br>5|Memvalidasi Bukti Pembayaran|4.4.2|AA|TC-<br>FR-15|
|FR-1<br>6|Mengunci Pesanan Setelah Pembayaran Valid|4.4.2|AA|TC-<br>FR-16|
|FR-1<br>7|Mengunggah Ulang Bukti Pembayaran Tidak Valid|4.4.3|AB|TC-<br>FR-17|
|FR-1<br>8|Pembeli Membatalkan Pesanan|4.4.1, 4.5.1|Z, AC|TC-<br>FR-18|
|FR-1<br>9|Menampilkan Status Pesanan kepada Pembeli|4.5.2|AD|TC-<br>FR-19|
|FR-2<br>0|Logika Perpindahan Status Pesanan|4.5.1|AC|TC-<br>FR-20|



58 / 75 

SKPL PACOTTA | v1.6 

|**FR**|**Kebutuhan**|**WBS**|**AON**<br>**(usulan)**|**Uji**|
|---|---|---|---|---|
|FR-2<br>1|Konfirmasi Pesanan Diterima oleh Admin|4.5.3|AE|TC-<br>FR-21|
|FR-2<br>2|Pembatasan Akses Halaman Admin|4.6.2|V|TC-<br>FR-22|
|FR-2<br>3|Logout Admin|4.6.2|V|TC-<br>FR-23|
|FR-2<br>4|Tautan WhatsApp ke Admin|4.7|AF|TC-<br>FR-24|
|FR-2<br>5|Tautan WhatsApp ke Pembeli|4.5.3, 4.7|AE, AF|TC-<br>FR-25|
|FR-2<br>6|Menghitung Total Harga Otomatis|4.2.2, 4.3.3|T, Y, AV|TC-<br>FR-26|
|FR-2<br>7|Menampilkan QRIS Statis dan Petunjuk Pembayaran|4.4.1 (usulan<br>perluasan)|Z|TC-<br>FR-27|
|FR-2<br>8|Registrasi Akun Pembeli|4.8.1 (usulan)|AN|TC-<br>FR-28|
|FR-2<br>9|Login Pembeli|4.8.2 (usulan)|AO|TC-<br>FR-29|
|FR-3<br>0|Logout Pembeli|4.8.2 (usulan)|AO|TC-<br>FR-30|
|FR-3<br>1|Mengelola Akun Pembeli|4.8.3 (usulan)|AP|TC-<br>FR-31|
|FR-3<br>2|Pembatalan Otomatis karena Melewati Batas Waktu<br>Pembayaran|4.4.4 (usulan)|AS|TC-<br>FR-32|
|FR-3<br>3|Pembatasan Akses Fitur Pembeli|4.8.4 (usulan)|AQ|TC-<br>FR-33|
|FR-3<br>4|Pemulihan Kata Sandi Pembeli|4.8.5|AR|TC-<br>FR-34|
|FR-3<br>5|Rekonsiliasi Pembayaran Manual|4.4.5|AT|TC-<br>FR-35|
|FR-3<br>6|Mengubah Kata Sandi Admin|4.6.3 (usulan)|V, AU|TC-<br>FR-36|
|FR-3<br>7|Pemulihan Kata Sandi Admin|4.6.4 (usulan)|AU|TC-<br>FR-37|
|FR-3<br>8|Menetapkan Harga Custom Karakter|4.3.4 (usulan)|AV|TC-<br>FR-38|



## **10.2 Aturan Bisnis ↔ Kebutuhan Fungsional** 

|**BR**|**Aturan**|**FR**|
|---|---|---|
|BR-0|Alur Status Pesanan|FR-07, FR-10, FR-11, FR-14, FR-15, FR-17, FR-18, FR-20,|
|1||FR-32|
|BR-0<br>2|Penolakan Wajib Disertai Catatan|FR-11|
|BR-0<br>3|Empat Additional Item Tetap|FR-03, FR-06, FR-12|



59 / 75 

SKPL PACOTTA | v1.6 

|**BR**|**Aturan**|**FR**|
|---|---|---|
|BR-0<br>4|Edit dan Penetapan Harga Sebelum Diterima|FR-10, FR-12, FR-26, FR-38|
|BR-0<br>5|Penguncian Pesanan Setelah Pembayaran|FR-15, FR-16, FR-26|
|BR-0<br>6|Opsi Pembayaran Setelah Diterima|FR-13, FR-14, FR-27|
|BR-0<br>7|Unggah Ulang Tanpa Pesanan Baru|FR-17|
|BR-0<br>8|Tautan WhatsApp ke Admin|FR-24, FR-35, FR-38|
|BR-0<br>9|Autentikasi Admin|FR-08, FR-22, FR-23, FR-36, FR-37|
|BR-1<br>0|Validasi Dana Manual|FR-15, FR-17|
|BR-1<br>1|Komunikasi WhatsApp Manual|FR-21, FR-24, FR-25, FR-38|
|BR-1<br>2|Harga Final Otomatis|FR-10, FR-12, FR-26, FR-27, FR-38|
|BR-1<br>3|Pembatalan dan Pembayaran QRIS Statis|FR-18, FR-20, FR-27, FR-32|
|BR-1<br>4|Akses Pesanan oleh Pembeli Terautentikasi|FR-01, FR-07, FR-19, FR-24, FR-33, FR-34|
|BR-1<br>5|Pencegahan Pembayaran Ganda|FR-15, FR-17, FR-27, FR-35|
|BR-1<br>6|Batas Waktu Pembayaran|FR-10, FR-13, FR-14, FR-15, FR-17, FR-21, FR-27, FR-32|
|BR-1<br>7|Tanggal Pelaksanaan dan Kondisi Khusus|FR-05, FR-06, FR-10|
|BR-1<br>8|Pembatalan Otomatis|FR-14, FR-15, FR-17, FR-20, FR-32|
|BR-1<br>9|Definisi Bukti Terunggah dan Pembayaran<br>Terverifikasi|FR-14, FR-15, FR-32, FR-35|
|BR-2<br>0|Akun Pembeli|FR-28, FR-29, FR-30, FR-31, FR-33|
|BR-2<br>1|Pemulihan Akun|FR-34, FR-37|
|BR-2<br>2|Rekonsiliasi manual|FR-15, FR-24, FR-35|
|BR-2<br>3|Retensi akun|FR-29, FR-31, FR-33|
|BR-2<br>4|Email Admin Tetap|FR-08, FR-36, FR-37|
|BR-2<br>5|Portal Terpisah|FR-08, FR-22, FR-28, FR-29, FR-33, FR-34, FR-37|
|BR-2<br>6|Custom Karakter|FR-04, FR-10, FR-24, FR-25, FR-26, FR-38|



60 / 75 

SKPL PACOTTA | v1.6 

## **10.3 Use Case ↔ Kebutuhan Fungsional** 

|**UC**|**Nama**|**FR terkait**|
|---|---|---|
|UC-01|Melihat Menu, Foto dan Harga|FR-01|
|UC-02|Memilih Menu dan Additional Item|FR-02, FR-03, FR-26|
|UC-03|Mengirim Referensi Custom Karakter|FR-04|
|UC-04|Mengisi Form Pesanan|FR-05, FR-06, FR-33|
|UC-05|Mengirim Pesanan|FR-07, FR-26|
|UC-06|Memantau Status Pesanan|FR-19, FR-20, FR-33|
|UC-07|Konfirmasi Pesanan Diterima via WhatsApp|FR-21, FR-25|
|UC-08|Melihat dan Mengonfirmasi Pesanan|FR-13, FR-18, FR-27|
|UC-09|Mengunggah Bukti Pembayaran|FR-14|
|UC-10|Mengunggah Ulang Bukti Tidak Valid|FR-17|
|UC-11|Login Admin|FR-08, FR-22|
|UC-12|Logout Admin|FR-23|
|UC-13|Melihat Daftar Pesanan Masuk|FR-09, FR-22|
|UC-14|Menerima Pesanan|FR-10, FR-26, FR-38|
|UC-15|Menolak Pesanan|FR-11|
|UC-16|Mengedit Pilihan Additional Item|FR-12, FR-26|
|UC-17|Memvalidasi Bukti Pembayaran|FR-15, FR-16|
|UC-18|Menandai Bukti Tidak Valid|FR-15, FR-17|
|UC-19|Membuka Tautan WhatsApp ke Admin|FR-24|
|UC-20|Tautan WhatsApp ke Pembeli|FR-25|
|UC-21|Membatalkan Pesanan|FR-18, FR-20|
|UC-22|Menghitung Total Pesanan|FR-26|
|UC-23|Melihat QRIS Statis dan Membayar|FR-27|
|UC-24|Registrasi Akun Pembeli|FR-28|
|UC-25|Login Pembeli|FR-29, FR-33|
|UC-26|Logout Pembeli|FR-30|
|UC-27|Mengelola Akun Pembeli|FR-31|
|UC-28|Pembatalan Otomatis karena Melewati Batas Waktu Pembayaran|FR-32, FR-20|
|UC-29|Memulihkan Kata Sandi|FR-34|
|UC-30|Rekonsiliasi Pembayaran|FR-24, FR-35|
|UC-31|Mengubah Kata Sandi Admin|FR-36|
|UC-32|Memulihkan Kata Sandi Admin|FR-37|
|UC-33|Menetapkan Harga Custom Karakter|FR-38, FR-24, FR-25, FR-26|



61 / 75 

SKPL PACOTTA | v1.6 

## **10.4 REQ awal ↔ FR** 

Pemetaan berikut mengikuti referensi REQ dalam SKPL sumber; teks REQ-01–REQ-10 asli belum tersedia sehingga validasi cakupan penuh belum dapat dinyatakan selesai. FR-26, FR-27 dan FR-32 merupakan usulan turunan. FR-28–FR-31 dan FR-33 turunan keputusan revisi v1.2 dan tidak berasal dari REQ asli; FR-36–38 berasal dari revisi v1.6. 

|**REQ**|**FR**|
|---|---|
|REQ-01|FR-05, FR-06, FR-07, FR-26|
|REQ-02|FR-01, FR-02, FR-03, FR-04, FR-26|
|REQ-03|FR-09, FR-10, FR-11|
|REQ-04|FR-09, FR-12, FR-24, FR-26|
|REQ-05|FR-13, FR-14, FR-15, FR-16, FR-18, FR-27, FR-32|
|REQ-06|FR-13, FR-17|
|REQ-07|FR-07, FR-19, FR-20|
|REQ-08|FR-21, FR-25|
|REQ-09|FR-08, FR-22, FR-23|
|REQ-10|FR-01|
|Keputusan revisi v1.2 (tanpa REQ<br>asal)|FR-28, FR-29, FR-30, FR-31, FR-33|
|Keputusan revisi v1.3 (tanpa REQ<br>asal)|FR-34, FR-35; perubahan FR-01, FR-05, FR-06, FR-10, FR-14, FR-15, FR-17, FR-24,<br>FR-32, FR-33|
|Keputusan revisi v1.6 (tanpa REQ<br>asal)|FR-36, FR-37, FR-38; revisi FR-03/04/08/10/12/24/25/26/28/29/33/34|



## **10.5 Skenario Uji FR dan NFR** 

|**ID**<br>**uji**|**Ac**<br>**ua**<br>**n**|**Hasil yang diharapkan**|
|---|---|---|
|TC-<br>FR-0<br>1|FR-<br>01|Nama, foto dan harga sesuai produk; gambar pengganti tampil bila foto tidak tersedia; menu tidak<br>tersedia tidak dapat dipesan; katalog kosong menampilkan pesan informatif. Katalog/detail dapat dibuka<br>tanpa login; klik Pesan tanpa sesi mengarahkan ke login (FR-33).|
|TC-<br>FR-0<br>2|FR-<br>02|Jumlah bilangan bulat minimal 1; menu tidak tersedia ditolak oleh server; request tanpa sesi pembeli<br>ditolak.|
|TC-<br>FR-0<br>3|FR-<br>03|Tanpa tambahan boleh lanjut; jenis selain empat atau harga dari klien ditolak; pilihan tersimpan per<br>pesanan.|
|TC-<br>FR-0<br>4|FR-<br>04|Custom opsional; jika dipilih foto wajib dan lolos validasi; catatan tampil pada admin; harga tidak dapat<br>diisi pembeli; tanpa custom boleh lanjut.|
|TC-<br>FR-0<br>5|FR-<br>05|Nama, WhatsApp, minimal satu item, metode, tanggal dan jam pelaksanaan serta alamat jika delivery<br>wajib terisi.|
|TC-<br>FR-0<br>6|FR-<br>06|Data tidak sah tidak tersimpan; input valid dipertahankan saat terjadi kesalahan; tanggal pelaksanaan<br>yang tidak memenuhi BR-17 ditolak dengan pesan spesifik. Tanggal besok dapat dipilih sebelum pukul<br>19.00 WIB hari ini; pada atau setelah pukul 19.00 WIB, tanggal paling cepat lusa.|



62 / 75 

SKPL PACOTTA | v1.6 

|**ID**<br>**uji**|**Ac**<br>**ua**<br>**n**|**Hasil yang diharapkan**|
|---|---|---|
|TC-<br>FR-0<br>7|FR-<br>07|Satu pengiriman logis menghasilkan satu pesanan; pesanan terkait akun pembeli yang login dan hanya<br>dapat dibuka oleh akun tersebut atau admin; akun lain tidak dapat membuka data.|
|TC-<br>FR-0<br>8|FR-<br>08|Akun pembeli ditolak meski kredensial benar; admin tidak bisa masuk portal pembeli; login gagal<br>mendapat pesan umum; email admin tidak bisa diedit.|
|TC-<br>FR-0<br>9|FR-<br>09|Admin dapat membuka pesanan yang tercatat; daftar kosong memiliki pesan informatif; pesanan<br>mendekati deadline ditandai untuk prioritas validasi.|
|TC-<br>FR-1<br>0|FR-<br>10|Selama review/negosiasi tetap Dibuat. Jika custom belum dihargai, kapasitas belum diperiksa, pesanan<br>dibatalkan atau deadline tercapai, Setujui ditolak. Setelah Diterima harga tidak dapat diedit.|
|TC-<br>FR-1<br>1|FR-<br>11|Alasan kosong atau status selain Dibuat ditolak; alasan tersimpan.|
|TC-<br>FR-1<br>2|FR-<br>12|Jenis di luar daftar ditolak; total diperbarui, status tetap Dibuat; setelah Diterima seluruh edit ditolak.|
|TC-<br>FR-1<br>3|FR-<br>13|Tidak dapat membayar sebelum status Diterima; jumlah tidak dapat diedit; QRIS statis tidak ditampilkan<br>sebelum konfirmasi; batas waktu yang tampil sama dengan nilai tersimpan; halaman tidak dapat dipakai<br>membayar setelah pesanan Dibatalkan.|
|TC-<br>FR-1<br>4|FR-<br>14|File valid tersimpan dan status berubah; file salah tidak mengubah status; unggahan ganda saat<br>menunggu ditolak; unggahan setelah batas pembayaran atau pada pesanan Dibatalkan ditolak.|
|TC-<br>FR-1<br>5|FR-<br>15|Bukti screenshot saja tidak cukup; nominal berbeda/duplikat tidak dapat dinyatakan valid; hanya satu<br>pembayaran valid per pesanan; validasi setelah deadline ditolak.|
|TC-<br>FR-1<br>6|FR-<br>16|Tidak ada perubahan isi maupun nominal setelah Dibayar, termasuk lewat request langsung.|
|TC-<br>FR-1<br>7|FR-<br>17|ID pesanan tetap; percobaan lama tetap tersimpan; hanya satu bukti aktif menunggu pemeriksaan;<br>unggah ulang setelah batas ditolak.|
|TC-<br>FR-1<br>8|FR-<br>18|Pesanan Dibatalkan tidak dapat direview, dibayar atau diterima lagi; request tidak sah ditolak;<br>pembatalan otomatis hanya mengikuti batas waktu pembayaran (FR-32), bukan tenggat 24 jam.|
|TC-<br>FR-1<br>9|FR-<br>19|Akun lain atau pengguna tanpa login tidak dapat membuka data pesanan (respons tidak membocorkan<br>keberadaan pesanan); status sesuai basis data.|
|TC-<br>FR-2<br>0|FR-<br>20|Semua transisi sah berjalan dan tercatat; transisi ilegal dan benturan request ditolak.|
|TC-<br>FR-2<br>1|FR-<br>21|Teks konfirmasi sesuai pesanan, memuat batas waktu pembayaran dan kewajiban validasi sebelum batas;<br>tautan tidak memuat kredensial atau token rahasia; tidak ada klaim sistem mengetahui pesan terkirim/<br>terbaca tanpa API.|
|TC-<br>FR-2<br>2|FR-<br>22|Tanpa login, akses halaman dialihkan dan request aksi ditolak; sesi kedaluwarsa ditangani sesuai NFR.|



63 / 75 

SKPL PACOTTA | v1.6 

|**ID**<br>**uji**|**Ac**<br>**ua**<br>**n**|**Hasil yang diharapkan**|
|---|---|---|
|TC-<br>FR-2<br>3|FR-<br>23|Aksi admin selanjutnya memerlukan login kembali.|
|TC-<br>FR-2<br>4|FR-<br>24|Tautan diskusi tersedia sebelum persetujuan; tidak tampil pada Ditolak; nomor benar; status final tidak<br>dibuka kembali.|
|TC-<br>FR-2<br>5|FR-<br>25|Nomor dan encoding benar; tautan diskusi ada saat Dibuat; teks penerimaan hanya tersedia setelah<br>Diterima; sistem tidak mengklaim pesan terkirim.|
|TC-<br>FR-2<br>6|FR-<br>26|Contoh ilustratif: 2 × 50.000 + 2 × 5.000 + 25.000 = Rp135.000 sebelum ongkir. Harga custom NULL<br>tidak dianggap gratis; manipulasi harga ditolak; finalisasi gagal jika harga custom belum lengkap.|
|TC-<br>FR-2<br>7|FR-<br>27|QRIS statis tampil hanya setelah konfirmasi dan hanya pada pesanan milik akun yang login; nominal final<br>yang ditampilkan sama dengan total terkunci; tidak ada entitas atau tabel khusus QRIS pada basis data.|
|TC-<br>FR-2<br>8|FR-<br>28|Akun tersimpan hanya bila data valid; email ganda ditolak; nomor salah format ditolak; tidak ada<br>verifikasi kepemilikan email; kata sandi tidak tersimpan sebagai plaintext; data valid dipertahankan saat<br>terjadi kesalahan.|
|TC-<br>FR-2<br>9|FR-<br>29|Login valid membuat sesi pembeli; login tidak valid tidak membuat sesi; sesi pembeli tidak memberi<br>akses ke halaman admin; akun admin ditolak pada portal pembeli.|
|TC-<br>FR-3<br>0|FR-<br>30|Katalog tetap dapat dilihat setelah logout; fitur pemesanan dan halaman pesanan memerlukan login<br>kembali.|
|TC-<br>FR-3<br>1|FR-<br>31|Data profil valid tersimpan; kata sandi baru tersimpan sebagai hash; kata sandi lama yang salah ditolak;<br>pesanan lama tidak berubah; akun nonaktif tidak dapat login.|
|TC-<br>FR-3<br>2|FR-<br>32|Pesanan Diterima, Menunggu Validasi atau Bukti Tidak Valid setelah H-1 pukul 19.00 WIB menjadi<br>Dibatalkan otomatis dan tercatat pada riwayat; pesanan Dibayar tepat waktu tidak dibatalkan;<br>pemrosesan berulang tidak menghasilkan riwayat ganda; unggahan setelah pembatalan ditolak.|
|TC-<br>FR-3<br>3|FR-<br>33|Tanpa login, akses dialihkan dan request aksi ditolak; mengganti ID pesanan pada URL tidak membuka<br>pesanan akun lain; sesi pembeli tidak dapat mengakses route admin; katalog dan detail produk (FR-01)<br>dapat dibuka tanpa login; klik Pesan tanpa sesi diarahkan ke login.|
|TC-<br>FR-3<br>4|FR-<br>34|Token salah, kedaluwarsa atau sudah dipakai ditolak; tautan valid berhasil mereset; login lama gagal;<br>akun dan pesanan tetap terkait; email gagal dikirim tidak mengubah password.|
|TC-<br>FR-3<br>5|FR-<br>35|Kasus dapat dicatat dan ditelusuri; dana yang sama tidak divalidasi dua kali; refund tercatat tanpa<br>mengaktifkan kembali pesanan; pembeli melihat arahan bantuan. Kebijakan nominal/waktu refund harus<br>disahkan pemilik usaha.|
|TC-<br>FR-3<br>6|FR-<br>36|Password lama salah ditolak; password baru valid dapat dipakai; email tetap; pembeli tidak dapat<br>menjalankan aksi admin.|
|TC-<br>FR-3<br>7|FR-<br>37|Token valid khusus admin dapat reset; token pembeli, email lain, token kadaluarsa atau terpakai ditolak;<br>password lama tidak berlaku; login kembali ke portal admin.|
|TC-<br>FR-3<br>8|FR-<br>38|Pembeli tidak dapat mengisi harga; jika masih NULL Setujui gagal; nilai nonnegatif dan penetap admin<br>wajib; harga dan foto tidak berubah setelah Diterima.|



64 / 75 

SKPL PACOTTA | v1.6 

|**ID**<br>**uji**|**Ac**<br>**ua**<br>**n**|**Hasil yang diharapkan**|
|---|---|---|
|TC-<br>NFR<br>-01|NF<br>R-0<br>1|Akses seluruh route admin tanpa login admin ditolak/redirect; akses fitur pemesanan dan halaman<br>pesanan tanpa login pembeli ditolak/redirect; katalog, detail dan foto produk publik.|
|TC-<br>NFR<br>-02|NF<br>R-0<br>2|Password admin dan pembeli tidak boleh plaintext; gunakan hashing Laravel Argon2id/bcrypt; uji DB.|
|TC-<br>NFR<br>-03|NF<br>R-0<br>3|Request aksi admin dan pembeli tanpa sesi/CSRF sah ditolak; cek manipulasi URL; sesi pembeli tidak<br>dapat mengakses route admin dan sesi admin tidak dapat mengakses aksi pembeli.|
|TC-<br>NFR<br>-04|NF<br>R-0<br>4|Hanya admin terautentikasi dan akun pembeli pemilik pesanan melihat data pesanan terkait; uji<br>penggantian ID pesanan pada URL (akses akun lain ditolak); HTTPS pada produksi.|
|TC-<br>NFR<br>-05|NF<br>R-0<br>5|Usulan JPG/PNG/PDF maksimal 5 MB untuk bukti; periksa MIME/isi; file privat, akses terotorisasi; foto<br>custom JPG/PNG/WebP maksimal 5 MB (usulan), hanya pemilik/admin dapat melihat; QRIS statis disajikan<br>sebagai aset konfigurasi, bukan unggahan pengguna.|
|TC-<br>NFR<br>|NF<br>R-0<br>|Usulan uji 360, 768, 1280, 1920 px; tidak ada overflow horizontal pada layar utama.|
|-06|6||
|TC-<br>NFR<br>-07|NF<br>R-0<br>7|Usulan minimal 4 dari 5 peserta UAT mampu registrasi, login dan mengirim pesanan tanpa arahan<br>tambahan.|
|TC-<br>NFR<br>-08|NF<br>R-0<br>8|Setiap field wajib tidak valid memperoleh pesan spesifik; data sah tidak hilang.|
|TC-<br>NFR<br>-09|NF<br>R-0<br>9|Kirim, Setujui, Tolak, batal dan validasi meminta konfirmasi pada UI; server tetap memeriksa state.|
|TC-<br>NFR<br>-10|NF<br>R-1<br>0|Usulan p95 halaman utama/menu ≤3 detik pada lingkungan uji disepakati, 10 pengguna bersamaan,<br>jaringan stabil.|
|TC-<br>NFR<br>-11|NF<br>R-1<br>1|Usulan 5 MB berhasil diunggah pada jaringan uji; kesalahan tidak merusak pesanan lain.|
|TC-<br>NFR<br>-12|NF<br>R-1<br>2|Simulasi request ganda dan transaksi gagal: tidak ada pesanan parsial, transisi ilegal, dua pembayaran<br>valid atau pembatalan otomatis pada pesanan Dibayar tepat waktu; seluruh status belum valid dibatalkan<br>setelah batas.|
|TC-<br>NFR<br>-13|NF<br>R-1<br>3|Kegagalan DB/file menampilkan pesan umum, log internal tanpa token/rahasia; status tidak berubah<br>parsial.|
|TC-<br>NFR<br>-14|NF<br>R-1<br>4|Uji Chrome, Firefox, Edge dan Safari versi stabil yang tersedia pada saat UAT.|
|TC-<br>NFR<br>-15|NF<br>R-1<br>5|Uji Android dan iOS pada browser yang tersedia; fungsi utama berjalan.|
|TC-<br>NFR<br>-16|NF<br>R-1<br>6|README berisi langkah setup, migration, seed empat tambahan, provisioning email admin tanpa<br>password hardcode, env contoh, konfigurasi email, zona waktu dan penjadwal (cron), serta cara<br>menjalankan pengujian.|



65 / 75 

SKPL PACOTTA | v1.6 

|**ID**<br>**uji**|**Ac**<br>**ua**<br>**n**|**Hasil yang diharapkan**|
|---|---|---|
|TC-<br>NFR|NF<br>R-1|Controller/service/model/middleware terpisah; aturan harga dan status tidak diduplikasi.|
|-17|7||
|TC-<br>NFR<br>-18|NF<br>R-1<br>8|Usulan idle 30 menit dan throttle 5 percobaan/menit untuk login admin dan pembeli; uji sesi habis dan<br>rate limit.|
|TC-<br>NFR<br>-19|NF<br>R-1<br>9|Usulan backup harian produksi, uji pemulihan sebelum serah terima; retensi disepakati.|
|TC-<br>NFR<br>-20|NF<br>R-2<br>0|Usulan penjadwal berjalan setiap 1 menit dan pesanan yang melewati batas dibatalkan paling lambat 5<br>menit setelahnya; pemeriksaan batas juga dilakukan saat pesanan diakses; proses idempoten; uji<br>18.59.59, 19.00.00 dan 19.00.01 WIB, unggahan/validasi bersamaan dengan penjadwal; aksi setelah<br>batas langsung ditolak.|
|TC-<br>NFR<br>-21|NF<br>R-2<br>1|Seluruh perhitungan, penyimpanan dan tampilan batas waktu memakai Asia/Jakarta (WIB, UTC+7, tanpa<br>daylight saving); uji pergantian hari, bulan, tahun dan tahun kabisat serta server dengan zona waktu<br>sistem UTC.|
|TC-<br>NFR<br>-22|NF<br>R-2<br>2|Setiap perubahan status tercatat (status lama, status baru, pelaku, waktu); riwayat tidak dapat diubah<br>atau dihapus melalui aplikasi; uji untuk pembatalan oleh pembeli, pembatalan otomatis dan perubahan<br>oleh admin.|
|TC-<br>NFR<br>-23|NF<br>R-2<br>3|Token reset acak, hash tersimpan, sekali pakai, kedaluwarsa (usulan 60 menit); respons umum dan rate<br>limit; sesi lama dicabut setelah reset.|



### **10.5.1 Uji batas pembayaran dan jam pelaksanaan** 

|**Kasus**|**Hasil yang diharapkan**|
|---|---|
|Katalog/detail/foto tanpa sesi; klik Pesan tanpa<br>sesi; login/registrasi gagal|Katalog tampil publik; klik Pesan redirect login; login/registrasi<br>gagal tidak membuat pesanan.|
|Tanggal sah tetapi jam kosong atau 25:00|Form ditolak.|
|Pick up 10 Desember 14.00; delivery 10<br>Desember 08.00|Keduanya deadline 9 Desember 19.00 WIB.|
|Setujui pukul 18.30 WIB untuk pelaksanaan besok|Diizinkan bila kapasitas dan data valid; pembayaran dan verifikasi<br>tetap paling lambat 19.00 WIB.|
|Pesan 1 Desember 18.30 untuk 2 Desember|Diizinkan; deadline 1 Desember 19.00 WIB.|
|Pesan 1 Desember 19.00 atau 19.30 untuk 2<br>Desember|Ditolak; pilih 3 Desember atau setelahnya.|
|Pesan 1 Desember untuk hari yang sama|Ditolak; minimal H+1.|
|Admin Setujui tepat 19.00 atau sesudahnya|Ditolak; pesanan Dibuat hanya dapat ditolak admin atau<br>dibatalkan pembeli.|
|Verifikasi valid tepat 19.00.00|Dibayar; penjadwal melewati.|
|Bukti sudah masuk 18.30; admin validasi<br>19.00.01|Dibatalkan; validasi ditolak; bantuan rekonsiliasi tersedia.|
|Diterima / Menunggu Validasi / Bukti Tidak Valid<br>pada 19.00.01|Dibatalkan otomatis; masing-masing satu riwayat.|
|Unggah ulang 19.00.01|Ditolak; status Dibatalkan.|



66 / 75 

SKPL PACOTTA | v1.6 

|**Kasus**|**Hasil yang diharapkan**|
|---|---|
|Dua proses validasi/pembatalan bersamaan|Satu perubahan sah; tidak ada pembayaran Valid sesudah<br>deadline.|
|QRIS tersimpan dan dibayar setelah pembatalan|Dana eksternal mungkin masuk; status tetap Dibatalkan; kasus|
||rekonsiliasi tercatat.|
|Akun dinonaktifkan|Login dan sesi ditolak; riwayat transaksi tetap.|



### **10.5.2 Uji regresi v1.6** 

|**Kasus**|**Hasil yang diharapkan**|
|---|---|
|Memilih lilin dan paper bag tanpa custom|Harga tambahan dihitung dari master; boleh Setujui jika syarat<br>lain valid.|
|Request jenis tambahan kelima atau harga dari<br>browser|Ditolak; tidak membuat master baru.|
|Custom foto valid, harga NULL|Pesanan Dibuat, harga sementara jelas; Setujui dan bayar ditolak.|
|Dua baris kue dengan desain berbeda|Masing-masing custom mempunyai foto/catatan dan harga<br>tersendiri.|
|Pembeli mengirim harga custom di request|Diabaikan/ditolak; admin yang menetapkan.|
|Admin menetapkan Rp0 secara eksplisit|Harga tercatat dengan admin dan waktu; dapat difinalisasi.|
|Diskusi WhatsApp ketika Dibuat|Kedua tautan tersedia; tidak memunculkan QRIS atau status<br>Diterima.|
|Edit harga setelah Diterima|Ditolak meskipun admin; snapshot tidak berubah.|
|Registrasi mengirim is_admin=true|Akun tidak dapat mendapat role admin.|
|Kredensial valid melalui portal yang salah|Login ditolak, tidak membuat sesi peran lain.|
|Reset admin menggunakan token pembeli|Ditolak; token hanya berlaku untuk user dan portal yang tepat.|
|Admin mengubah email via API/form|Ditolak; email tetap.|
|Akses foto custom milik akun lain|Ditolak oleh backend; foto tidak menjadi aset publik.|
|Token reset valid, kedaluwarsa, atau digunakan<br>ulang|Valid sekali; lainnya ditolak; sesi lama dicabut.|



## **10.6 Dampak ke WBS, Activity List dan AON** 

|**Aktivitas**|**Usulan sinkronisasi**|
|---|---|
|O, P /<br>4.1.1–4.1.2|Katalog dan detail publik dengan foto; tombol Pesan mewajibkan login. Siapkan aset foto dari pemilik,<br>evaluasi durasi PERT O/P.|
|T / 4.2.2|Tambahkan perhitungan harga server, nomor pesanan, keterkaitan ke akun pembeli dan validasi<br>tanggal/jam pelaksanaan. Terapkan H+1 dan cutoff 19.00 WIB.|
|X / 4.3.2|Setujui merupakan akhir review, finalisasi atomik dan penetapan batas pembayaran.|
|Y / 4.3.3|Edit additional item sebelum Setujui, saat Dibuat. Evaluasi dependency Y terhadap X: dependency<br>pengembangan bukan urutan proses bisnis. Jika integrasi X perlu Y, hapus X→Y terlebih dahulu sebelum<br>menambah Y→X agar tidak siklus.|
|Z / AA / AB|Perluas modul pembayaran untuk QRIS statis manual, batas waktu pembayaran dan validasi, bukti dan<br>rekonsiliasi. Tidak ada penerbitan QR per pesanan.|
|AE / 4.5.3|Ubah notifikasi menjadi tautan dan teks WhatsApp ke pembeli yang memuat batas pembayaran.|
|AF / 4.7|Tautan WhatsApp ke admin.|



67 / 75 

SKPL PACOTTA | v1.6 

|**Aktivitas**|**Usulan sinkronisasi**|
|---|---|
|AC / AD|Guard status, akses berdasarkan kepemilikan akun, pembatalan manual dan otomatis, riwayat status.|
|L, AG, AH,<br>AI|Skema pembeli, pesanan, pembayaran dan riwayat status; integrasi, pengujian fungsional dan UAT.|
|Baru<br>(usulan)<br>4.8|Modul registrasi, login, logout, pengelolaan, pembatasan akses dan pemulihan kata sandi; AN–AR.|
|Baru<br>(usulan)<br>4.4.4|Penjadwal pembatalan otomatis dan pengujian waktu (batas 19.00 WIB, zona waktu, kondisi balapan);<br>AS.|
|Baru<br>(usulan)<br>4.4.5|Rekonsiliasi manual; AT.|
|Baru<br>(usulan)<br>4.6.3–4.6.4|Ganti dan reset password admin; AU.|
|Baru<br>(usulan)<br>4.3.4|Penetapan harga custom setelah diskusi; AV.|



Usulan aktivitas dan estimasi yang disinkronkan terdapat pada 10.7. Baseline lama belum diganti secara resmi; kelompok perlu mengesahkan durasi dan dependency. 

Tambahan v1.6: Q menangani pilihan empat tambahan dan upload referensi; AF diskusi sebelum penerimaan; AV penetapan harga; X finalisasi; AU pemulihan/ganti password admin. L dan AN menyiapkan USER tunggal. Seluruh durasi lama yang terdampak perlu dievaluasi ulang, bukan disahkan otomatis. 

## **10.7 Usulan baseline WBS, Activity List, Dependency dan PERT v1.6** 

Tabel berikut adalah rancangan sinkronisasi 48 aktivitas (39 aktivitas sumber + 7 aktivitas AN–AT + AU– AV). Semua dependency Finish-to-Start. O/M/P bertanda Usulan adalah estimasi awal asisten untuk diskusi kelompok, bukan angka hasil pengukuran atau persetujuan; angka Tetap berasal dari PERT versi tersinkronisasi (termasuk E=3,00, K lama=7,17, AH lama=3,17, AM=5,17). Dependency yang diubah juga merupakan usulan pengembangan, bukan urutan transaksi pengguna. Tidak menghitung CPM. Durasi O/P dipertahankan sementara dan perlu dievaluasi karena penambahan foto; AQ tetap menjadi dependency integrasi tombol Pesan, bukan akses katalog publik. 

|**WBS**<br>**baru**|**Deliverable / kriteria penerimaan (WBS Dictionary ringkas)**|
|---|---|
|4.1.1–<br>4.1.2|Katalog dan detail publik, foto produk dan fallback, tombol Pesan wajib login; data foto disiapkan pemilik<br>sebelum rilis. FR-01, FR-02, FR-33.|
|4.8.1|Registrasi dan data akun; email unik, format WhatsApp, hash kata sandi. FR-28.|
|4.8.2|Login/logout, regenerasi dan penghentian sesi; tidak dapat masuk admin. FR-29–30.|
|4.8.3|Profil, perubahan password, penonaktifan tanpa menghapus transaksi. FR-31.|
|4.8.4|Middleware/policy; katalog publik, pemesanan wajib login, akses pesanan hanya pemilik. FR-33.|
|4.8.5|Reset password via email; token hash sekali pakai dan kedaluwarsa. FR-34.|
|4.4.4|Pembatalan otomatis semua status belum Dibayar setelah deadline; tidak ada transisi ganda. FR-32.|
|4.4.5|Pencatatan rekonsiliasi, dana terlambat/kurang/lebih/ganda; status final tetap. FR-35.|



68 / 75 

SKPL PACOTTA | v1.6 

|**WB**<br>**bar**<br>4.6.<br>4.6.<br>4.3.|**S**<br>**u**<br>**Deliverable / kriteria pen**<br>3–<br>4<br>Ganti/reset password admin,    i<br>4<br>Foto/catatan pembeli dan ha|**erimaan**<br>email te  i<br>rga diten|**(WBS Dictionary rin**<br>tap, token role-specific<br>tukan admin sebelum|**gkas)**<br>i. FR-36–37<br>Setujui. FR|i .<br>-38.||||
|---|---|---|---|---|---|---|---|---|
|**ID**|**Aktivitas**|**WBS**|**Predecessor**|**O**|**M**|**P**|**te (hari**<br>**kerja)**|**Estimasi**|
|A|Menyusun Project Charter|1.1|START|1|2|4|2,17|Tetap|
|B|Menyusun Scope Statement|1.2|A|2|3|5|3,17|Tetap|
|C|Menyusun WBS dan WBS<br>Dictionary|1.3|B|3|5|8|5,17|Tetap|
|D|Menyusun Network Diagram|1.4|C|2|4|6|4,00|Tetap|
|E|Rencana Risiko dan Kontrol<br>Perubahan|1.5|B|2|3|4|3,00|Tetap|
|F|Pertemuan dan Laporan<br>Kemajuan|1.6|A|1<br>2|1<br>6|2<br>4|16,67|Tetap|
|G|Analisis Stakeholder|2.1|A|1|2|3|2,00|Tetap|
|H|Diagram As-Is|2.2|A|2|4|7|4,17|Tetap|
|I|Activity Diagram To-Be|2.3|H|3|5|9|5,33|Tetap|
|J|Spesifikasi Kebutuhan|2.4|G,I|3|5|8|5,17|Tetap|
|K|UI/UX termasuk akun pembeli|3.1|J|4|8|1<br>3|8,17|Usulan|
|L|Basis Data akun dan pembayaran|3.2|J|4|6|9|6,17|Usulan|
|M|Arsitektur sistem, email dan<br>scheduler|3.3|J|3|4|7|4,33|Usulan|
|N|Lingkungan pengembangan|3.3/4|M|1|2|4|2,17|Tetap|
|O|Antarmuka katalog publik, foto<br>dan aksi pesan terlindungi|4.1.1|K,N,AQ|3|5|8|5,17|Usulan<br>(evaluasi foto)|
|P|Data Menu, Harga dan Foto Awal|4.1.2|L,N|1|2|3|2,00|Usulan<br>(evaluasi foto)|
|Q|Pilihan Additional Item dan<br>Referensi Custom|4.1.3|O|3|5|9|5,33|Usulan<br>(evaluasi<br>upload)|
|R|Form Pesanan tanggal/jam|4.2.1|K,N,AQ|4|7|1<br>1|7,17|Usulan|
|S|Data Pesanan dan kepemilikan|4.2.3|L,N,AN|3|4|7|4,33|Usulan|
|T|Pembuatan pesanan dan hitung<br>harga|4.2.2|R,S,Q,P|4|7|1<br>2|7,33|Usulan|
|U|Antarmuka Portal Login Admin|4.6.1|K,N,AN|1|2|3|2,00|Tetap|
|V|Autentikasi dan Akses Admin|4.6.2|U|2|4|7|4,17|Usulan (role<br>USER)|
|W|Antarmuka Peninjauan Admin|4.3.1|V,S|3|5|8|5,17|Tetap|
|X|Setujui/Tolak, kapasitas, finalisasi<br>deadline dan harga|4.3.2|W,S,T,Y,AV|4|7|1<br>2|7,33|Usulan|



69 / 75 

SKPL PACOTTA | v1.6 

|**ID**|**Aktivitas**|**WBS**|**Predecessor**|**O**|**M**|**P**|**te (hari**<br>**kerja)**|**Estimasi**|
|---|---|---|---|---|---|---|---|---|
|Y|Edit Additional Item saat Dibuat|4.3.3|W,S,T|2|4|6|4,00|Tetap|
|Z|Konfirmasi, QRIS statis dan<br>unggah|4.4.1|X,AQ|3|5|9|5,33|Tetap|
|A<br>A|Validasi dana, penguncian dan<br>deadline|4.4.2|Z,AC|4|6|1<br>0|6,33|Usulan|
|A<br>B|Unggah ulang dengan guard<br>deadline|4.4.3|AA|2|4|7|4,17|Usulan|
|A<br>C|Transisi status, riwayat dan guard|4.5.1|I,S|3|5|9|5,33|Usulan|
|A<br>D|Daftar/status pesanan milik akun|4.5.2|AC,AQ|3|4|7|4,33|Usulan|
|A<br>E|Tautan dan teks WhatsApp ke<br>pembeli|4.5.3|X|1|2|4|2,17|Usulan|
|AF|WhatsApp diskusi sebelum<br>Setujui dan bantuan|4.7|W,T,AQ|1|2|3|2,00|Usulan|
|A<br>G|Integrasi Sistem|4|P,Q,T,Y,AB,AD,AE,AF,AP<br>,AR,AS,AT,AU,AV|4|6|1<br>0|6,33|Usulan|
|A<br>H|Functional Testing termasuk akun/<br>deadline|5.1|AG|3|5|8|5,17|Usulan|
|AI|UAT|5.2|AH|3|5|1<br>0|5,50|Tetap|
|AJ|Deployment, scheduler dan email|6.1|AI|2|3|5|3,17|Usulan|
|A<br>K|Panduan Pengguna|6.2|AI|2|4|6|4,00|Tetap|
|AL|Pelatihan Admin|6.3|AJ,AK|1|2|3|2,00|Tetap|
|A<br>M|Laporan Akhir|1.7|D,E,AI|4|5|7|5,17|Tetap|
|A<br>N|Registrasi pembeli dan skema<br>USER|4.8.1|K,L,N|2|3|5|3,17|Usulan|
|A<br>O|Login/logout pembeli|4.8.2|AN|2|3|5|3,17|Usulan|
|AP|Profil dan penonaktifan akun|4.8.3|AO|2|3|5|3,17|Usulan|
|A<br>Q|Middleware dan otorisasi pembeli|4.8.4|AO|2|4|6|4,00|Usulan|
|A<br>R|Pemulihan kata sandi melalui<br>email|4.8.5|AO|2|4|7|4,17|Usulan|
|A<br>S|Penjadwal pembatalan dan guard<br>waktu|4.4.4|AA,AB,AC|3|5|8|5,17|Usulan|
|AT|Rekonsiliasi pembayaran manual|4.4.5|AA,AF,AS|2|4|7|4,17|Usulan|
|A<br>U|Ganti/reset password admin<br>melalui email|4.6.3–<br>4.6.4|V,AR|2|3|5|3,17|Usulan baru|
|AV|Penetapan harga custom saat<br>review|4.3.4|W,T,Q,AF|2|4|7|4,17|Usulan baru|



70 / 75 

SKPL PACOTTA | v1.6 

FINISH menunggu F, AL, AM. Rumus te = (O + 4M + P) / 6, dibulatkan dua desimal; durasi tidak dijumlahkan sebagai lama proyek. Jalur Y → X menggantikan X → Y karena finalisasi bergantung pada edit tambahan. AN–AQ mendukung aksi pesan yang dilindungi dari katalog publik dan akses pesanan; AR dan AP dapat berjalan paralel setelah AO. AS dan AT masuk ke integrasi AG. F tetap merupakan level of effort. 

PDF Network Diagram v1.5 tidak lagi menjadi diagram final untuk v1.6. Tabel predecessor v1.6 adalah usulan sinkronisasi; dokumen AON/PERT terpisah perlu diperbarui setelah kelompok mengesahkan. AF dipindah sebelum AV dan X karena diskusi harga mendahului Setujui; AU dan AV merupakan tambahan usulan. Sebelum dijadikan baseline resmi, konfirmasi dengan tim dan cocokkan kembali dengan WBS Dictionary/REQ asli. 

71 / 75 

SKPL PACOTTA | v1.6 

# **BAB 11 HAL YANG MEMERLUKAN KONFIRMASI** 

Keputusan revisi v1.5 yang diterapkan: pemesanan minimal H+1, tanggal besok hanya sebelum pukul 19.00 WIB hari ini, tanpa syarat minimum sisa waktu pembayaran; poin 1–26 disetujui dengan koreksi poin 1 (katalog dan foto produk publik, login saat memesan); poin 27 verifikasi kepemilikan email tidak masuk scope. QRIS statis; tanggal dan jam pelaksanaan wajib; Diterima di akhir review; pembayaran dan verifikasi admin maksimal H-1 pukul 19.00 WIB. Semua pesanan Diterima, Menunggu Validasi, Bukti Tidak Valid yang lewat batas dibatalkan. Status Dibayar final. Tidak ada deadline 24 jam. Berikut rincian yang masih perlu keputusan pemilik/tim, bukan perubahan baseline sepihak. 

## **11.1 Kebutuhan Fungsional** 

|**Topik**|**Keputusan terbuka**|
|---|---|
|Akun|Layanan email reset, masa berlaku token usulan 60 menit, aturan penonaktifan dan pemeriksaan identitas<br>pemohon; tidak ada verifikasi email registrasi.|
|Pre-<br>order|Jam operasional/slot yang diperbolehkan, kapasitas dan aturan ongkir masih perlu dikonfirmasi. Lead time<br>H+1 sudah ditetapkan; admin memeriksa kapasitas manual.|
|Addition<br>al item|Empat jenis sudah tetap. Harga nominal dan apakah ada jumlah maksimum perlu data pemilik. Desain<br>memakai master harga tetap dan koreksi pilihan/jumlah, bukan negosiasi harga.|
|Custom<br>karakter|Keputusan: foto dan catatan pembeli, harga admin setelah diskusi WA. Asumsi yang perlu disahkan: satu<br>custom per baris item, foto wajib/catatan opsional, harga total per baris (bukan per unit), tanpa topping<br>terpisah dari dua jenis kustomisasi.|
|Admin|Email resmi diserahkan pemilik kepada developer; email tidak dapat diubah di aplikasi. Jumlah akun,<br>provisioning dan konfigurasi email perlu konfirmasi.|
|Kontak|Normalisasi format WhatsApp dan prosedur koreksi nomor salah, tanpa OTP.|
|QRIS<br>statis|Penyedia merchant, akses mutasi, siapa memasang QR, format referensi transaksi.|



## **11.2 Aturan Bisnis** 

|**Topik**|**Keputusan terbuka**|
|---|---|
|Ketentuan|Sudah ditetapkan: Setujui hanya sebelum batas pembayaran. Tidak ada minimum sisa waktu|
|penerimaan<br>pesanan|pembayaran.|
|Penanganan<br>dana|Mekanisme, kewenangan, waktu dan biaya refund manual untuk dana terlambat, dana yang sudah<br>masuk tetapi admin terlambat validasi, kurang/lebih bayar dan ganda. Status final tidak berubah.|
|Operasional|Jadwal petugas validasi agar pembayaran diperiksa sebelum 19.00 WIB, hari libur, pesanan Dibuat<br>yang belum direview.|
|Harga|Harga tetap empat tambahan, ongkir, pembulatan dan tata cara penetapan harga custom.|



## **11.3 Aktor** 

Jumlah akun admin, wewenang pemeriksa/refund, prosedur permintaan penonaktifan akun. 

## **11.4 Data** 

Jenis/ukuran file foto referensi (usulan JPG/PNG/WebP ≤5 MB), retensi data pembeli, pesanan, bukti dan riwayat, akses log rekonsiliasi; sumber foto katalog dari pemilik, format dan ukuran aset foto perlu disepakati. Foto publik dipisahkan dari bukti pembayaran privat. 

72 / 75 

SKPL PACOTTA | v1.6 

## **11.5 Kebutuhan Nonfungsional** 

Target performa, sesi, rate limit, UAT, backup, masa berlaku reset, toleransi penjadwal, konfigurasi email dan hosting produksi perlu disahkan. 

## **11.6 Batasan Sistem** 

Integrasi API gateway, QRIS dinamis, verifikasi email registrasi, laporan penjualan, pengelolaan katalog, produksi/pengiriman setelah Dibayar tetap di luar lingkup. WBS Dictionary, REQ dan To-Be asli belum tersedia untuk verifikasi penuh. Usulan jadwal Bab 10.7 memerlukan pengesahan kelompok. 

## **11.7 Ringkasan Perubahan v1.1 (riwayat)** 

|**No.**|**Tindakan revisi**|
|---|---|
|1|FR-26 total otomatis dan formula|
|2|FR-12/BR-04 edit sebelum Diterima; finalisasi di akhir|
|3|Pembatalan manual sebelum konfirmasi; rekonsiliasi pembayaran; tanpa deadline 24 jam|
|4|Akses pesanan melalui tautan rahasia (digantikan v1.2 oleh akses melalui akun pembeli)|
|5|Validasi dana, nominal, referensi unik|
|6|Narasi WhatsApp manual diselaraskan|
|7|FR-21 Admin dan Sistem|
|8|FR-21 teks; FR-25 tautan|
|9|Nomor WhatsApp usulan wajib|
|10|UC-21 pembatalan|
|11|Arah extend UC-03 dan UC-16 benar|
|12|Sequence memakai kondisi break untuk pembatalan|
|13|Decision validasi dan loop unggah ulang|
|14|ERD unik, tanpa duplikasi (entitas tambahan untuk pembayaran dinamis dihapus pada v1.2)|
|15|Pembayaran 0..N|
|16|Skema harga, akses pesanan dan transaksi (disesuaikan pada v1.2)|
|17|Data Dictionary dihasilkan dari skema yang sama|
|18|Jumlah FR diperbarui menjadi 27|
|19|FR-08 dalam autentikasi|
|20|NFR terukur sebagai target usulan|
|21|Aktor internal dihapus dari use case|
|22|Traceability FR-18, FR-22, FR baru, NFR/REQ|
|23|Bab 11 memisahkan asumsi dan keputusan|
|24|Versi v1.1|
|25|Header tunggal|
|26|Daftar isi berdasarkan halaman aktual|
|27|Diagram dipisahkan per panel untuk keterbacaan|



73 / 75 

SKPL PACOTTA | v1.6 

## **11.8 Ringkasan Perubahan v1.2** 

Catatan historis: ketentuan v1.2 yang bertentangan sudah diganti v1.3. 

#### **N Tindakan revisi** 

**o.** 

- 1 QRIS statis: entitas khusus QRIS dihapus dari ERD, Bab 5 dan Bab 9; atribut keterkaitan QR dihapus dari PEMBAYARAN; metode bayar menjadi nilai QRIS Statis 

- 2 FR-27 dan UC-23 diubah menjadi penampilan QRIS statis; BR-06, BR-10, BR-12, BR-13, BR-15 disesuaikan (tanpa QR per pesanan, tanpa masa berlaku, tanpa QR pengganti) 

- 3 Batas waktu pembayaran H-1 pukul 19.00 WIB: BR-16 s.d. BR-19, FR-32, UC-28, atribut batas_pembayaran_pada, FR-10/FR-13/FR-14/FR-21 disesuaikan 

- 4 Tanggal pelaksanaan menjadi wajib (atribut tanggal_kebutuhan menjadi tanggal_pelaksanaan) dengan validasi tanggal pelaksanaan; aturan lama telah diganti menjadi H+1 pada v1.5 

- 5 Kondisi khusus batas waktu (6.4) dan definisi pembayaran selesai, terverifikasi dan status pesanan (6.5) 6 Pembatalan oleh pembeli dan oleh sistem dibedakan melalui dibatalkan_oleh, alasan dan entitas RIWAYAT_STATUS_PESANAN 

- 7 Pembeli wajib login: FR-28 s.d. FR-31 dan FR-33, UC-24 s.d. UC-27, BR-14 dan BR-20, entitas PEMBELI, pembeli_id pada PESANAN 

- 8 Akses pesanan melalui token dihapus (token_akses_hash dan token_akses_encrypted); FR-07, FR-19, FR-24 memakai kepemilikan akun 

- 9 FR-01 s.d. FR-24 dievaluasi ulang terhadap kewajiban login; katalog tetap publik 10 Diagram diperbarui: use case, activity (Bagian A–C), sequence (Bagian A–D) dan ERD 11 NFR-01 s.d. NFR-05, NFR-07, NFR-12, NFR-16 dan NFR-18 disesuaikan; NFR-20 s.d. NFR-22 ditambahkan 12 Traceability (Bab 10) dan jumlah FR (33), UC (28), BR (20), NFR (22) diperbarui 13 Perbaikan inkonsistensi: tautan daftar isi Bab 11; relasi ADMIN–PEMBAYARAN pada ERD dibuat opsional; atribut ERD disamakan dengan Bab 9 

- 14 Versi v1.2 

## **11.9 Ringkasan Perubahan v1.3 dan v1.4** 

|**No.**|**Tindakan**|
|---|---|
|1–3|Katalog dan detail publik; login wajib saat memesan; reset password, validasi format email/WhatsApp tanpa<br>verifikasi kepemilikan.|
|4–8|Semua pembayaran belum terverifikasi dibatalkan setelah deadline; bantuan WhatsApp, terminologi<br>pembayaran diperjelas; usulan jendela minimum pada versi lama tidak berlaku di v1.5.|
|9–<br>10|Pemeriksaan kapasitas dan rekonsiliasi dana manual.|
|11–<br>17|Relasi Use Case serta Activity/Sequence Diagram diperbarui.|
|18–<br>20|Token reset, constraint pembayaran, retensi akun.|
|21–<br>24|Skenario uji, diagram, traceability, usulan sinkronisasi WBS/AON/PERT.|
|25|Jam pelaksanaan wajib.|
|26|Foto produk ditambahkan pada katalog publik melalui gambar_menu.|



74 / 75 

SKPL PACOTTA | v1.6 

#### **No. Tindakan** 

27 Tidak diterapkan: verifikasi kepemilikan email. 

## **11.10 Ringkasan Perubahan v1.5** 

- BR-17 mengikuti aturan toko: pemesanan minimal H+1, sebelum batas H-1 pukul 19.00 WIB. 

- 

- FR-05, FR-06, FR-10, UC-14, transisi status, diagram, definisi data, dan skenario uji disinkronkan; minimum sisa waktu pembayaran dihapus. 

- Pembayaran dan validasi tetap boleh sampai tepat 19.00 WIB. Setelah itu status Diterima, Menunggu Validasi, dan Bukti Tidak Valid dibatalkan otomatis. 

- Aktivitas A–AT, predecessor, dan estimasi PERT tidak diubah; cakupan R, T, X dan AH diperjelas. Estimasi usulan masih perlu persetujuan. 

## **11.11 Ringkasan Perubahan v1.6** 

- FR-03/04 menggantikan fungsi tambahan/catatan custom lama menjadi tambahan tetap dan foto/ catatan custom karakter. Tabel topping terpisah dihilangkan pada usulan ERD; konfirmasi apabila toko masih menjual topping terpisah. 

- FR-36–38, UC-31–33, BR-24–26 ditambahkan. Portal terpisah menggunakan USER tunggal; reset melalui link email untuk kedua peran. 

- 

- Harga custom ditentukan admin sebelum Setujui; WA tersedia sejak Dibuat. Empat tambahan menggunakan master dan detail pilihan, bukan custom karakter. 

- ERD Bab 8.4 dan kamus data Bab 9 berasal dari satu skema 11 entitas. Asumsi desain custom per baris item dan harga total per baris belum disahkan. 

- Usulan WBS/PERT AU–AV ditambahkan; durasi belum disetujui dan tidak ada perhitungan CPM. Pengelolaan katalog admin, OTP registrasi dan perubahan email admin tetap di luar scope. 

- Aturan H+1, jam pelaksanaan, QRIS statis, batas pembayaran/validasi H-1 19.00 WIB dan pembatalan otomatis dipertahankan. 

_Akhir dokumen SKPL Pacotta v1.6 — Draft untuk persetujuan._ 

75 / 75 

