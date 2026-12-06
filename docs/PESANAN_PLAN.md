Baik. Saya sudah memeriksa kode yang terkait dengan alur ini. Karena saya sedang dalam **Plan mode**, saya **belum mengubah file apa pun**; ini rencana implementasi untuk didiskusikan dan disetujui. Untuk mengeksekusinya, Anda perlu **berpindah agent** (keluar dari Plan mode).

Di bawah ini ringkasan kondisi kode saat ini, gap terhadap kebutuhan Anda, lalu rencana implementasi berurutan. Fokus pertama **halaman katalog**, sesuai permintaan.

---

## 1. Kondisi kode saat ini (apa yang sudah ada)

**Routing (`routes/web.php`)**

- `/` → `CatalogController@index`, render `katalog`, route name `katalog`. Produk diambil dari tabel `menu`, additional dari `additional_item` (aktif) via `menu_additional_item`, `tersedia` = `tersedia`. Gambar `/product-images/{filename}` atau fallback.
- `/keranjang` → `Route::inertia('keranjang')`, **tidak** ada middleware auth. Route name `keranjang`.
- `/pemesanan` → `PesananController@create`, **`auth` + `active`**. `POST /pemesanan` → `PesananController@store`, route `pemesanan.store`, request `OrderRequest`. Route name `pemesanan`.
- `/lacak-pesanan` → `Route::inertia('lacak-pesanan')`, **`auth` + `active`**. Route name `lacak-pesanan`. (Saat ini masih **dummy**, tidak mengirim data pesanan.)
- Auth customer sudah ada (bukan scaffolding bawaan starter): `/login` (`guest`, `CustomerAuthController@store`), `/register` (`guest`, `CustomerAuthController@register`), `/logout`, dll. `CustomerAuthController@store` → `redirect()->intended(route('katalog'))`. Registrasi menyimpan `no_whatsapp` (wajib, format internasional `62…`, dinormalisasi `RegisterRequest::normalizeWhatsApp`, sama seperti logika di `OrderRequest`). `auth` middleware → redirect ke `/login`. `active` middleware → akun non-aktif di-logout + redirect `/login`.
- `HandleInertiaRequests` menshare `auth.user` = `{ id, name, email, no_whatsapp, is_admin }` (atau `null`) + `flash.success`/`flash.error`. `Auth` TS type **belum** nullable & belum mencantumkan `no_whatsapp`.

**Halaman katalog (`resources/js/pages/katalog.tsx`)**

- `CustomizationPanel` ("Tambahkan ke keranjang") → `onAddToCart(CustomOrderPayload)`. `CustomOrderPayload`: `product`, `selectedAdditionalItems`, `enableCustomDesign`, `referenceFile`, `kitchenNote`, `quantity`, `subtotal`. Additional item (dari DB) ditampilkan checkbox; harga `+Rp…`/`Gratis`.
- Saat ini `handleAddToCart` **hanya** `setCartCount(+quantity)` + `alert`. **Tidak** menyimpan item, **tidak** localStorage, **tidak** redirect ke `/keranjang`. `cartCount` in-memory & tidak persist.

**Halaman keranjang (`resources/js/pages/keranjang.tsx`)**

- `useState<Cart>(dummyCart)`. Item `CartItem`: `{ id, productId, product, quantity, selected, toppings, selectedOptions, notes? }`. `CartTopping`: `{ id, label, price }`.
- `dummyCart` + `defaultToppings` dari `resources/js/data/dummy.ts`. Ubah topping pada item memakai `defaultToppings` **dummy**, bukan additional DB produk.
- Seleksi checkbox "Pilih untuk checkout" + "Pilih semua", `selected`, `selectedCakeCount`, `selectedBaseSubtotal`, `selectedToppingSubtotal`.
- `handleCheckout` → `sessionStorage.setItem('pacotta_checkout_cart', JSON.stringify(selectedItems))` + `router.visit('/pemesanan')`. **Bukan** localStorage.
- `CartSummary`: judul **"Pesanan kecil, kebahagiaan besar."**, totals `Subtotal kue terpilih`, label **"Additional" (mobile) / "Topping kue terpilih" (desktop)**, `Ongkir: Menunggu admin`, `Total pilihanmu`, CTA `Checkout (n kue)`. **Tidak** menampilkan daftar kue di dalam panel.

**Halaman pemesanan (`resources/js/pages/pemesanan.tsx`)**

- `OrderFormState`: `customerName`, `customerPhone`, `deliveryType` (`'delivery' | 'pickup'`), `deliveryAddress`, `scheduledDate`, `scheduledTimeSlot`. **`customerName` wajib** ("Nama lengkap \*"); `customerPhone` wajib & min 9 digit; `scheduledDate` wajib; `scheduledTimeSlot` wajib; `TIME_SLOTS` 5 slot.
- `<input type="date">` + `<select>` slot waktu. **Bukan** field teks, dan time picker ada.
- Items: `useEffect` baca `sessionStorage('pacotta_checkout_cart')`, fallback `page.props.cartItems` → `cartItems` prop → `dummyCart.items`. **Bukan** localStorage. `PesananController::create` mengirim `cartItems: []`.
- `OrderSummaryCard`: judul **"Pesanan kecil, kebahagiaan besar."**, daftar kue scrollable, `Subtotal seluruh kue`, label **"Additional" (mobile) / "Topping tambahan" (desktop)**, `Ongkir`, `Subtotal sementara`, CTA `Konfirmasi Pesanan`. `Ongkir` = `Menunggu admin`, **kecuali** `pickup` → `Gratis (Pick-up)`.
- Submit `OrderSubmitPayload`: `nama_pembeli`, `kontak_pembeli`, `metode_pengambilan`, `alamat_pengiriman`, `tanggal_pelaksanaan`, `items[]{menu_id,jumlah,catatan_item,additional_items[]{additional_id,jumlah}}`, `custom_karakter[]{item_id,foto_referensi_path,catatan}`. `router.post('/pemesanan', …)`.
- `metode_pengambilan` dikirim `'pickup'`, **tetapi** `OrderRequest` hanya menerima `delivery|pick_up`, & DB enum `['delivery','pick_up']`. (Lihat bug di bawah.)
- `custom_karakter.item_id` = `_index + 1` placeholder; backend mencocokkan `(int)$c['item_id'] === $itemPesanan->item_id`. (Bug.)
- `customerName` → `nama_pembeli`; `customerPhone` → `kontak_pembeli`; **tidak** mengirim nama WA fallback; `scheduledTimeSlot` tidak dikirim ke backend.
- `kitchenNote` & `referenceFile` & `enableCustomDesign` dari `CustomizationPanel` **tidak** dibawa ke `CartItem`/payload oleh katalog; hanya `notes`/`catatan_item` (kosong).
- `additional_id`: `parseInt(topping.id, 10) || 0`.

**Modal konfirmasi (`OrderConfirmationModal.tsx` + `PopupDialog`)**

- Judul sekarang: "Untuk konfirmasi lebih lanjut terkait **kustomisasi**, **silakan** klik tombol diskusi via **WhatsApp**." (requirement: "kostumisasi", "silahkan", "whatsapp"). Opsi 1 "**Lanjut ke lacak pesanan**", opsi 2 "**Diskusi Via WhatsApp**". (requirement: "Lanjut ke Lacak Pesanan", "Diskusi Via Whatsapp".)
- `isOpen={isConfirmModalOpen}` tetapi `isConfirmModalOpen` **diinisialisasi `false` dan tidak pernah `setIsConfirmModalOpen(true)`.** `onGoToTracking` → `router.visit('/lacak-pesanan')`. `whatsappUrl` prop.
- `whatsappUrl` dibangun di `pemesanan.tsx`: `https://wa.me/<dummyStore.phone digits, 0→62>?text=…`, **tanpa ID pesanan**, nama WA dari `dummyStore.phone` (`081234567890`). `formattedSchedule` + slot. **Tidak** memakai `nomor_pesanan` backend.

**Backend (`PesananController@store` + `OrderRequest` + model)**

- `OrderRequest`:
    - `nama_pembeli` **required** max100. `kontak_pembeli` **required** `62…` regex + `normalizeWhatsApp`. `metode_pengambilan` `delivery|pick_up`. `alamat_pengiriman` required_if delivery. `tanggal_pelaksanaan` **required `date` `after_or_equal:tomorrow`** + custom H-1 19:00 WIB logic. `items` required min1 `menu_id exists:menu,menu_id`, `jumlah` min1, `catatan_item`. `custom_karakter`. `authorize` user non-null & `!is_admin`.
- `PesananController@store`: `Pesanan::create` `nama_pembeli=$validated[nama_pembeli]`, `kontak_pembeli=$validated[kontak_pembeli]`, `nomor_pesanan='PCT-'.Str::upper(Str::random(8))`, `tanggal_pelaksanaan` `\DateTime::createFromFormat('Y-m-d', …)`, `batas_pembayaran_pada` H-1 19:00 WIB, `status='Dibuat'`, `biaya_pengiriman=0`, `total_harga` dihitung server (menu `harga_dasar` + additional `harga_default`, `aktif`, `whereNull(deleted_at)`), `ItemPesanan`, `ItemPesananAdditionalItem`, `CustomKarakter`, `RiwayatStatusPesanan`. `redirect()->route('lacak-pesanan')->with('success', …)`. **Tidak** flash `nomor_pesanan`.
- `PesananController@create`: `Inertia::render('pemesanan', ['cartItems' => []])`.
- `Pesanan` `nama_pembeli` non-null max100, `kontak_pembeli` non-null max20, `metode_pengambilan` enum `delivery|pick_up`, `tanggal_pelaksanaan` **`date`**, cast `date`. `nomor_pesanan` unique. `AdditionalItem`. `Menu`. `User::no_whatsapp` nullable. `User::name`.
- **Tidak** ada `Toko`/settings table untuk **nomor WA admin**; hanya hardcoded `dummyStore.phone`. (Route comment `Pengaturan toko` ada tapi route-nya tidak dibuat.)

**Lacak pesanan (`lacak-pesanan.tsx`)**

- `dummyOrders`, fallback `PC-0240`, **tidak** menerima `nomor_pesanan`. Route hanya `Route::inertia`. Tujuan `/lacak-pesanan` sudah ada.

**Infra**

- Laravel 13, PHP 8.3, Inertia React v3, React 19, TS strict. `composer run ci:check`, `npm run check`, `npm run types:check`, `composer run test`, Pint, PHPStan L7. Wayfinder `@/routes`. SSR (`build:ssr`) → guard `typeof window`.
- Tidak ada test untuk `Pesanan`/`OrderRequest` saat ini.

---

## 2. Gap terhadap kebutuhan Anda

| Kebutuhan                                                                                                                                                                                   | Kondisi sekarang                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Fokus katalog                                                                                                                                                                               | Katalog sudah render produk DB, **tapi** add-to-cart hanya alert/in-memory.                                                                                                                                                                |
| Pilih item → **localStorage**                                                                                                                                                               | Tidak ada; keranjang `dummyCart`; checkout `sessionStorage`.                                                                                                                                                                               |
| Klik "Tambahkan ke keranjang" → **langsung ke keranjang**                                                                                                                                   | `alert`, tetap di katalog.                                                                                                                                                                                                                 |
| Tambah kue lagi → kembali katalog → ulang                                                                                                                                                   | Tidak ada persist; harus ulang dari dummy.                                                                                                                                                                                                 |
| Item keranjang dari **localStorage**                                                                                                                                                        | `dummyCart`.                                                                                                                                                                                                                               |
| Checkout: **belum login → `/login`**; login → form pemesanan                                                                                                                                | `/pemesanan` `auth` (redirect `/login`), **tapi** checkout keranjang me-`router.visit` `/pemesanan` tanpa pengecekan eksplisit; sessionStorage.                                                                                            |
| **Hilangkan Nama Lengkap**                                                                                                                                                                  | Form `customerName` + `OrderRequest nama_pembeli` **wajib**.                                                                                                                                                                               |
| **Nomor WhatsApp opsional** + **fallback nomor WA registrasi**                                                                                                                              | `customerPhone` wajib; `kontak_pembeli` required regex; tidak memakai `User.no_whatsapp`.                                                                                                                                                  |
| **Tanggal pengiriman → field teks**, **hilangkan time picker**                                                                                                                              | `type="date"` + `<select>` slot; `scheduledTimeSlot`. Backend `tanggal_pelaksanaan` **`date` `Y-m-d`** + `after_or_equal`. (Konflik, lihat §4.)                                                                                            |
| Panel "Pesanan kecil, kebahagiaan besar.": kue dari localStorage + **subtotal** + **additional** (pengganti topping) + ongkir menunggu admin                                                | Panel ada; `OrderSummaryCard` daftar kue (dari sessionStorage/dummy); `CartSummary` **tanpa** daftar kue; label "Topping tambahan"/"Topping kue terpilih"; ongkir `Menunggu admin` **kecuali** pickup `Gratis`. Sumber belum localStorage. |
| Klik "konfirmasi pesanan" → data ke backend + **popup** judul persis … + opsi **Lanjut ke Lacak Pesanan** (`/lacak-pesanan`) & **Diskusi Via Whatsapp** (wa.me admin + template ID pesanan) | `isConfirmModalOpen` **tidak pernah `true`**; backend **redirect ke `/lacak-pesanan`**; modal judul/tombol sedikit beda; `whatsappUrl` tanpa ID pesanan; admin number hardcoded dummy.                                                     |
| ID pesanan untuk template WA                                                                                                                                                                | `nomor_pesanan` dibuat backend (`PCT-…`) **tapi tidak** dikirim ke frontend.                                                                                                                                                               |
| "additional (pengganti topping)"                                                                                                                                                            | Banyak label `topping`, tipe `CartTopping`, key `toppings`; backend `additional_items`.                                                                                                                                                    |

---

## 3. Rencana implementasi (berurutan, fokus katalog dulu)

Saya sarankan **utilitas cart localStorage terpisah** + **hook**, lalu ubah halaman. Keputusan teknis konkret di bawah; poin yang perlu konfirmasi Anda ada di §5.

### Fase 0 — Fondasi data (bisa dilakukan sambil mengerjakan katalog)

- Tambah `resources/js/lib/cart.ts`:
    - `CART_STORAGE_KEY = 'pacotta_cart'`, `CART_VERSION = 1`.
    - `readCart(): CartItem[]`, `writeCart(items)`, `clearCart()`, `getCartCount()`, `addCartItem(item)`, `updateCartItem`, `removeCartItem`, `setCartItemSelected`, `setCartItemQuantity`, `setCartItemAdditional`.
    - Guard `typeof window === 'undefined'`. `try/catch JSON.parse`. **Jangan** membaca localStorage saat render SSR; baca di `useEffect`/event handler. Validasi shape ringan.
    - `cartItemKey`: generate `id` unik per baris (mis. `crypto.randomUUID()`), **append baris baru** setiap "tambahkan ke keranjang". Kue sama + additional berbeda = baris terpisah. (Rekomendasi; alternatif merge kuantitas — lihat §5.)
    - Hitung `subtotal`, `additionalSubtotal`, `itemCount`, `lineSubtotal`. `formatRupiah`.
- Hook `resources/js/hooks/useCart.ts` → `[items, api, isReady]`, sinkron dengan localStorage + `storage` event.
- Perbarui `CartItem`/`CartTopping`. Rekomendasi: **label "additional"**; **opsional** rename `CartTopping`→`CartAdditional`, `toppings`→`additional`. Karena ini cart localStorage sendiri, bisa dibersihkan; tapi jika tidak ingin breaking change, **cukup ubah label tampilan** dan tetap `toppings`. (Lihat §4 "naming".)

### Fase 1 — Halaman katalog (prioritas pertama)

`resources/js/pages/katalog.tsx`:

- `handleAddToCart(payload: CustomOrderPayload)`:
    1. Bangun `CartItem`: `id` unik, `productId=product.id`, `product` (serializable; `CatalogProduct`), `quantity`, `selected=true`, `toppings` = `payload.selectedAdditionalItems.map(a => ({ id: a.id, label: a.label, price: a.price }))`, `selectedOptions={}`, `notes = payload.kitchenNote?.trim() || undefined`.
    2. `addCartItem(...)` → persist localStorage. `cartCount` dari `getCartCount()`.
    3. `router.visit('/keranjang')` (**hapus `alert`**).
- `cartCount` dari localStorage pada mount + update. `AppLayout cartItemCount`.
- `CustomizationPanel` sendiri **tidak** perlu berubah kecuali penyesuaian copy ("topping"→"additional") & opsional menandai `kitchenNote`. **`referenceFile`/`enableCustomDesign`** tidak disimpan ke localStorage (File tidak serializable); popup nanti mengarahkan kustomisasi ke WA admin. (Lihat §4 & bug §6.)
- **Tidak** ada cek login di katalog/keranjang. Auth baru di checkout.

### Fase 2 — Halaman keranjang dari localStorage

`resources/js/pages/keranjang.tsx`:

- Ganti `useState(dummyCart)` → `useCart()`. `useEffect` initial `readCart()`. Persist setiap mutasi (`setCart`, `updateCartItem`, `remove`, `setSelected`, `setQuantity`, `setAdditional`). **Hapus `dummyCart`.**
- Kuantitas min 0 → hapus baris. `recalculateCart`. Subtotal = `(product.price + Σadditional) * quantity`. Tetap dukung **seleksi checkout** (lihat §5).
- Ubah additional pada item memakai **`product.additionalItems` (DB)**, bukan `defaultToppings`. (Saat ini `defaultToppings` dummy.) Rekomendasi simpan `availableAdditional` di `CartItem` atau re-lookup. Lihat §5.
- `CartSummary`: **tambah daftar kue scrollable dari items localStorage** + `Subtotal` + `Additional` + `Ongkir: Menunggu admin`. Rename label. Judul tetap "Pesanan kecil, kebahagiaan besar."
- `handleCheckout`:
    - `if (selectedCakeCount === 0) return;`
    - **Cek auth**: `const { props } = usePage(); const user = props.auth?.user;`
        - **Belum login → `router.visit('/login')`** (route `login`). Requirement: redirect langsung ke `/login`. **Backstop**: `/pemesanan` `auth`. Untuk mempertahankan `intended`, alternatif `router.visit('/pemesanan')` & biarkan `auth` redirect `/login`. (Pilih §5.)
        - **Login → form pemesanan**: **tidak** perlu sessionStorage lagi; `/pemesanan` baca localStorage. `router.visit('/pemesanan')`.
    - **Tidak** menulis `sessionStorage`. Sumber cart tetap localStorage key `pacotta_cart`.
    - **Opsional** `router.visit('/pemesanan', { only: [...] })`. tidak perlu.

### Fase 3 — Form pemesanan (`resources/js/pages/pemesanan.tsx`)

- Items: **baca localStorage `pacotta_cart`** (selected items jika seleksi dipertahankan; rekomendasi §5) di `useEffect`. **Hapus** `sessionStorage pacotta_checkout_cart`, `dummyCart.items`, prop `cartItems`. Tetap izinkan `PesananController::create` `cartItems` kosong. `OrderSummaryCard items=items`.
- `OrderFormState`:
    - **Hapus `customerName`.** Hapus field "Nama lengkap" + validasi + `OrderFormErrors.customerName` + `nama_pembeli`. Backend `nama_pembeli` **nullable** + fallback `$user->name`. (Lihat §4 backend.)
    - `customerPhone` **opsional**. Hapus `*`. Label "Nomor WhatsApp (opsional)". **Prefill** `auth.user.no_whatsapp`. Validasi frontend hanya jika diisi (digit ≥9 / format `62…`). **Hapus required.** `kontak_pembeli` kirim `form.customerPhone.trim()` atau **kosong**; backend fallback `no_whatsapp` registrasi. Backend `kontak_pembeli` **nullable** + regex + normalize.
    - **Tanggal pengiriman**: `scheduledDate` → **`<input type="text">`**, **hapus `<select>` time picker** & `scheduledTimeSlot` & `TIME_SLOTS`. `OrderFormErrors.scheduledTimeSlot` hapus. `scheduledDate` tetap wajib. `formattedSchedule` = teks tanggal (tanpa slot). `tanggal_pelaksanaan` = `form.scheduledDate`. (Konflik validasi backend §4.)
- `OrderSubmitPayload`: **hapus `nama_pembeli`.** `kontak_pembeli` optional. `metode_pengambilan` **`'delivery' | 'pick_up'`** (fix mismatch). `tanggal_pelaksanaan` string. `items`, `custom_karakter`.
- `OrderSummaryCard`: sumber items localStorage; label **Additional**; `Ongkir` **"Menunggu admin"**; rekomendasi **tidak** `Gratis (Pick-up)` agar sesuai requirement (atau tetap pickup note terpisah; §5). Judul tetap.
- `additional_id` mapping: `additional_id` integer. Saat ini `parseInt(topping.id,10)||0`. Additional DB id numerik; safe. But `CartTopping.id` string. Rekomendasi simpan `additionalId` numeric di `CartAdditional`. Bug §6.

### Fase 4 — Backend `PesananController` + `OrderRequest`

`app/Http/Requests/Auth/OrderRequest.php`:

- `nama_pembeli`: `required` → **`nullable`** `string` `max:100`. (Field dihilangkan; kalau dikirim, boleh.) **fallback** di controller `$validated['nama_pembeli'] ?? $pembeli->name`. Hapus pesan `nama_pembeli.required`. (Nama registrasi wajib; `User.name`.)
- `kontak_pembeli`: `required` → **`nullable`** `string` `max:20` `regex:/^62[0-9]{8,13}$/`. Tetap `normalizeWhatsApp` di `prepareForValidation`. **fallback** di controller `$validated['kontak_pembeli'] ?: normalize($pembeli->no_whatsapp)`. `kontak_pembeli` DB non-null; jika `no_whatsapp` user null **→ `''`** atau migration nullable (§5). Hapus pesan `kontak_pembeli.required`.
- `metode_pengambilan`: `Rule::in(['delivery','pick_up'])`. `prepareForValidation` map `pickup`→`pick_up`. Frontend kirim `pick_up`.
- `tanggal_pelaksanaan`: pilih (§4). Rekomendasi `required` `date_format:Y-m-d` `after_or_equal:tomorrow` + pertahankan custom H-1 19:00 WIB. Sesuai `\DateTime::createFromFormat('Y-m-d', …)`. **Field UI tetap text**, tapi validasi backend tetap. (Konflik §4.)
- `custom_karakter`: fix linkage (§6). Rekomendasi **tidak** wajibkan `item_id` dari klien; karena backend sudah bisa membuat `CustomKarakter` per `$itemPesanan` di loop, atau matching by **index**. `foto_referensi_path` nullable (upload belum ter-wire; kustomisasi via WA).
- `authorize` tetap.

`app/Http/Controllers/PesananController.php`:

- `store`:
    - `$namaPembeli = $validated['nama_pembeli'] ?? $pembeli->name;`
    - `$kontakPembeli = $validated['kontak_pembeli'] ?: (normalized $pembeli->no_whatsapp) ?: '';`
    - `nama_pembeli=$namaPembeli`, `kontak_pembeli=$kontakPembeli`.
    - **Jangan `redirect()->route('lacak-pesanan')`.** Untuk memunculkan popup **setelah** backend berhasil: `return back()->with('success', …)->with('nomor_pesanan', $nomorPesanan);` **atau** `Inertia::render('pemesanan', [...])`. Inertia `onSuccess` lalu `setIsConfirmModalOpen(true)`. (Alternatif `router.post` manual `fetch` + JSON; tapi pertahankan Inertia.) **Hapus auto-redirect** agar popup tidak dilewati.
    - `nomor_pesanan` `PCT-…`. flash `nomor_pesanan`.
- `create`: `Inertia::render('pemesanan', ['cartItems'=>[], 'adminWhatsappNumber'=>…, …])`.
- `PesananController@store` currently `RedirectResponse`; sesuaikan return type.
- `HandleInertiaRequests`: share `flash.nomor_pesanan`; share **`adminWhatsappNumber`** dari config.
- `OrderRequest` **`nama_pembeli` no longer required from frontend**, tapi backend butuh; fallback user.

**Sumber nomor WA admin** (§5): `config/services.php` `'whatsapp' => ['admin_number' => env('ADMIN_WHATSAPP_NUMBER', '6281234567890')]`, share `adminWhatsappNumber`. Saat ini hardcoded `dummyStore.phone`. **Jangan** hardcode `dummyStore.phone` di production; ganti config. Normalize digits + `0`→`62`.

**Popup** `OrderConfirmationModal.tsx`:

- Judul **persis**: "Untuk konfirmasi lebih lanjut terkait kostumisasi, silahkan klik tombol diskusi via whatsapp". (Saat ini "kustomisasi/silakan/WhatsApp".)
- Opsi 1 `Lanjut ke Lacak Pesanan` → `router.visit('/lacak-pesanan')`.
- Opsi 2 `Diskusi Via Whatsapp` → `<a href={whatsappUrl} target="_blank" rel="noopener noreferrer">`.
- `whatsappUrl` = `https://wa.me/<adminNumber>?text=<encodeURIComponent(template)>`. **Template berisi ID pesanan**, mis.:
    ```
    Halo admin pacotta, saya ingin konfirmasi kustomisasi pesanan.
    ID Pesanan: <nomor_pesanan>
    ... ringkasan item ...
    ```
    Build setelah `nomor_pesanan` diketahui (dari backend flash / `page`). **Tidak** hardcode `dummyStore`.
- `isConfirmModalOpen` → **`setIsConfirmModalOpen(true)`** di `onSuccess`. `orderNumber` state dari `page.props.flash.nomor_pesanan`.
- **Opsional** clear cart localStorage setelah order berhasil (`clearCart()`). (§5.)

### Fase 5 — `/lacak-pesanan`

- Saat ini dummy. Requirement hanya menarget `/lacak-pesanan`. Untuk konsistensi, **rekomendasi terpisah**: `PesananController@lacak`/`LacakPesananController` kirim pesanan milik `auth.user`, dan highlight `nomor_pesanan`. **Tidak wajib** untuk memenuhi popup. Sebutkan sebagai follow-up. Route `auth` sudah.

### Fase 6 — Types, naming, cleanup

- `Auth.user` → `AuthUser | null`; tambah `no_whatsapp?: string | null`.
- `PesananController` `nama_pembeli`.
- **"additional" pengganti "topping"**: ubah label UI; rename `CartTopping`→`CartAdditional`, key `toppings`→`additional`, props `onToppingsChange`→`onAdditionalChange`, `selectedToppingSubtotal`→`selectedAdditionalSubtotal`, `defaultToppings`→… (lihat §4). Backend tetap `additional_items`.
- Hapus `dummyCart`, `defaultToppings`, `dummyStore.phone` untuk alur ini (boleh tetap dummyStore untuk lain).
- `OrderFormState`.
- CSRF/Inertia: `router.post`. SSR guard localStorage.

### Fase 7 — Verifikasi

- `composer run test`, `composer run types:check`, `npm run check`, `npm run types:check`, `composer run ci:check`. Pint. PHPStan L7.
- **Tambah test**: `OrderRequest` `nama_pembeli` tidak wajib; `kontak_pembeli` optional + fallback `no_whatsapp`; `kontak` normalize; `metode_pengambilan` `pick_up`; `tanggal` `date_format`/`after_or_equal`/H-1; `PesananController@store` `nama_pembeli` fallback `name`, `kontak` fallback, `nomor_pesanan`, `total_harga`, additional, `metode`, **tidak redirect `/lacak`**, flash `nomor_pesanan`; **tidak boleh order kalau guest** (`auth`/`OrderRequest::authorize`).
- Feature test checkout-not-login `/pemesanan` GET → redirect `/login`; `POST /pemesanan` guest → 401/redirect `/login`.

---

## 4. Konflik & hal yang perlu diputuskan (bukan sekadar bug)

1. **Tanggal pengiriman field teks vs backend `date`.** Requirement: `<input type="text">`, hapus time picker. **Tetapi** `OrderRequest` `tanggal_pelaksanaan` `'date'` + `after_or_equal:tomorrow` + H-1 19:00 WIB, `PesananController` `\DateTime::createFromFormat('Y-m-d')`, DB `tanggal_pelaksanaan` **`date`**, model cast `date`. Field teks **tidak** berarti menerima tanggal bebas. **Rekomendasi:** UI `type="text"`, hapus slot; backend tetap `required` + `date_format:Y-m-d` + `after_or_equal`. **Alternatif** jika benar-benar ingin tanggal bebas: backend `'string'` + `Carbon::parse` + simpan `catatan`/teks terpisah + migration. Butuh keputusan Anda. (Juga `OrderRequest` `'date'` sekarang bisa lolos format non-`Y-m-d` tapi `createFromFormat('Y-m-d')` gagal; mengetatkan ke `date_format:Y-m-d` memperbaiki.)
2. **Panel mana?** Judul "Pesanan kecil, kebahagiaan besar." ada di **keranjang** (`CartSummary`) **dan** pemesanan (`OrderSummaryCard`). Requirement menyebut kue + subtotal + additional + ongkir. **Rekomendasi:** terapkan ke **keduanya**; di keranjang tambahkan daftar kue (saat ini tidak ada).
3. **`additional` vs `topping`.** Requirement: "additional (pengganti topping)". **Rekomendasi:** ubah semua **label** ke "Additional"; backend tetap `additional_item`/`additional_items`. **Opsional** rename kode (`CartTopping`→`CartAdditional`, `toppings`→`additional`). Label vs rename internal = keputusan.
4. **Ongkir pickup.** Requirement: ongkir menunggu admin. Saat ini `OrderSummaryCard` `pickup`→`Gratis (Pick-up)`. **Rekomendasi:** `Ongkir` = "Menunggu admin"; (backend admin set `biaya_pengiriman`, `0` untuk `pick_up` di `KelolaTokoController`).
5. **Seleksi checkout di keranjang.** Requirement tidak membatalkan checkbox. **Rekomendasi:** pertahankan `selected`; checkout hanya `selected`. Namun requirement mengatakan panel menampilkan kue dari localStorage & order form membaca localStorage; kalau disederhanakan, checkout semua. Pilih §5.
6. **`nama_pembeli`.** Field dihilangkan. DB tetap `nama_pembeli`. **fallback `$user->name`.** (Bukan diisi kosong.)
7. **`kontak_pembeli`.** Opsional. DB `kontak_pembeli` non-null max20. **fallback `$user->no_whatsapp`.** Registrasi `no_whatsapp` wajib normalized `62…`. **Rekomendasi:** jika `no_whatsapp` user null **dan** input kosong → `''` **atau** migration `->nullable()`. Saat ini `kontak_pembeli` **non-nullable**; pilih.
8. **Sumber nomor WA admin.** Saat ini `dummyStore.phone`. **Rekomendasi:** env `ADMIN_WHATSAPP_NUMBER` + `config/services.php`, share ke frontend. Normalize `62`.
9. **Setelah order, popup vs redirect.** Saat ini backend redirect `/lacak-pesanan`. Requirement popup. **Rekomendasi:** `back()` + flash `nomor_pesanan`; `setIsConfirmModalOpen(true)`; popup memiliki opsi `/lacak-pesanan`.
10. **Clear cart.** Tidak diwajibkan. **Rekomendasi:** `clearCart()` setelah order berhasil.
11. **`metode_pengambilan`.** Frontend `pickup`, backend `pick_up`. **Rekomendasi:** kirim `pick_up`. (Bug §6.)

---

## 5. Bug pendukung yang ditemukan (relevan tapi mungkin di luar scope)

1. **`isConfirmModalOpen` tidak pernah `true`.** Modal tidak pernah muncul.
2. **Backend redirect `/lacak-pesanan`** `onSuccess`. Akan melewati popup; harus ubah.
3. **`metode_pengambilan` `'pickup'` vs `'pick_up'`.** `pemesanan.tsx` `DeliveryOption='pickup'`; `OrderRequest` `Rule::in(['delivery','pick_up'])`; DB enum `pick_up`. Pickup gagal validasi.
4. **`nama_pembeli` required** padahal requirement menghapus field.
5. **`kontak_pembeli` required** padahal requirement opsional + fallback registrasi.
6. **`custom_karakter.item_id` = `_index + 1`.** Backend matching `$itemPesanan->item_id`. `custom_karakter` tidak terhubung. Fix linkage.
7. **`kitchenNote`, `referenceFile`, `enableCustomDesign`.** `CustomizationPanel` mengumpulkan; katalog `handleAddToCart` tidak meneruskan; `CartItem` tidak punya; backend hanya `catatan_item` + `foto_referensi_path=null`. `kitchenNote` tidak masuk `catatan_item`. Kustomisasi dibicarakan via WA (popup), tapi perlu keputusan.
8. **`additional_id` `parseInt||0`.** `0` invalid; `additional_id` DB integer. Simpan numeric.
9. **Ubah additional di keranjang memakai `defaultToppings` dummy.** Seharusnya additional DB per produk.
10. **`sessionStorage` vs `localStorage`.** Requirement localStorage; saat ini sessionStorage `pacotta_checkout_cart`.
11. **`dummyCart` / `dummyStore.phone`** di `keranjang`/`pemesanan`.
12. **`Auth` type.** `user: AuthUser`, runtime `null`; `no_whatsapp` tidak di type.
13. **`formattedSchedule` `scheduledTimeSlot`.** harus hilang.
14. **Order ID tidak dikirim ke frontend.** `nomor_pesanan` hanya di flash `success` string; perlu flash/prop terpisah.
15. **OrderConfirmationModal copy.** kustomisasi/silakan/WhatsApp; tombol label; requirement kostumisasi/silahkan/whatsapp; Lanjut ke Lacak Pesanan; Diskusi Via Whatsapp.
16. **`OrderRequest` `tanggal` `'date'` vs `createFromFormat('Y-m-d')`.** potensi inkonsistensi.
17. **SSR.** localStorage harus guard.

---

## 6. Pertanyaan klarifikasi singkat (saran default di atas)

Jika Anda setuju default, saya bisa mulai implementasi setelah Anda **berpindah agent**:

1. Tanggal pengiriman: UI **text** + backend tetap **`Y-m-d` `after_or_equal` H-1 19:00 WIB**, atau menerima tanggal bebas?
2. Panel "Pesanan kecil, kebahagiaan besar.": terapkan di **keranjang + pemesanan**?
3. Seleksi checkout di keranjang dipertahankan (checkout selected) atau sederhanakan (checkout semua)?
4. `kontak_pembeli` kosong & `no_whatsapp` user null → `''` atau kolom `nullable`?
5. Nomor WA admin dari **env `ADMIN_WHATSAPP_NUMBER`** atau hardcode/shared config?
6. `custom_karakter` & `referenceFile` kustomisasi: simpan ke backend, atau **biarkan untuk diskusi WA** (popup) + hanya `catatan_item`?
7. `kontak_pembeli` prefill dengan `no_whatsapp` registrasi? (Rekomendasi ya, tetap opsional.)
8. `nama_pembeli` disimpan dari `User.name`. (Rekomendasi ya.)
9. `additional` vs `topping`: label saja atau rename kode?
10. `/lacak-pesanan` real data sekarang atau follow-up terpisah? (Requirement hanya tujuan `/lacak-pesanan`.)

---

## 7. Catatan mode

Saya **tidak mengubah file** dan **tidak membuat plan file** (tidak diminta). Ini rencana di percakapan. Untuk implementasi, **berpindah agent** (keluar Plan mode). Rencana mengikuti `AGENTS.md`: Pint, PHPStan L7, `tsc`, `vp check`, `composer run ci:check`, `composer run test`, tidak mengubah `.env`, generated `@/routes`/`@/actions`/`@/wayfinder`, tidak menyentuh auth scaffolding.

Saya belum menjalankan test/runtime; temuan di atas berdasarkan membaca kode.
