## Pemahaman akhir

Permintaan Anda saya pahami sebagai berikut:

1. **Klik icon Plus pada Product Card**
    - Pembeli **belum login** → langsung diarahkan ke `/login`.
    - Pembeli **sudah login + aktif** → `CustomizationPanel` terbuka.
    - Produk `available=false` tetap tidak dapat diklik.

2. **Semua penambahan keranjang mewajibkan login**
    - Baik pemicu di Product Card maupun tombol **“Tambahkan ke keranjang”** di `CustomizationPanel` harus diperiksa di frontend.
    - **Endpoint add-to-cart di backend juga wajib `auth` + `active`.**
    - Karena keranjang ditampilkan per `user_id`, tidak ada penambahan keranjang anonim.

3. **Checkout**
    - Tombol checkout di `/keranjang` menuju **`/pemesanan`**, formulir pemesanan yang sudah ada.
    - `/keranjang` dan `/pemesanan` mewajibkan `auth` + `active`.
    - Hanya item yang `selected=true` masuk checkout.
    - Karena cart berpindah ke DB, **checkout `/pemesanan`, pembangunan payload, `OrderRequest`, dan pembacaan `CartItem`, serta bagian terkait `custom_karakter`, ikut disesuaikan**.
    - Pembeli belum login tidak dapat mencapai halaman keranjang; pemeriksaan checkout ke `/login` bisa dihapus atau dipertahankan sebagai fallback.

4. **Guard halaman keranjang**
    - `GET /keranjang` dilindungi `auth` + `active`, bukan hanya `auth`.
    - Semua endpoint mutasi keranjang juga dilindungi `auth` + `active`, scoped `where('user_id', $user->id)`.
    - Tidak ada penambahan guard `admin`. Asumsi atas klarifikasi Anda: **tidak perlu pengecualian khusus admin**.

    _Catatan konflik existing code:_ `OrderRequest::authorize()` saat ini menolak `is_admin`. Jika “admin tidak perlu dikecualikan” berarti admin juga boleh checkout, pemeriksaan `! $user->is_admin` perlu dihapus. Jika hanya berarti tidak perlu pertanyaan admin tambahan, pembatasan checkout existing bisa dipertahankan.

5. **Penyimpanan keranjang**
    - `localStorage['pacotta_cart']`, `readCart`, `writeCart`, `clearCart`, `addCartItem`, `setCartItem*`, `createCartItemId`, dan `CART_STORAGE_KEY` tidak digunakan lagi untuk keranjang.
    - Tidak ada migrasi atau merge dari localStorage lama ke DB.
    - **Satu keranjang logis per `user_id`.**
    - Satu baris keranjang berisi pilihan untuk satu kue, bukan seluruh produk dalam JSON snapshot.
    - Kue yang sama dengan additional berbeda disimpan sebagai baris terpisah; tidak otomatis di-merge quantity, mengikuti perilaku existing.

6. **Harga**
    - **Tidak menyimpan `harga_satuan`, nama produk, gambar, atau harga additional di tabel keranjang.**
    - Harga keranjang dan harga checkout dibaca dari `menu.harga_dasar` + `additional_item.harga_default` **pada saat ditampilkan/checkout dibuat**.
    - Harga yang tercetak saat kue ditambahkan boleh berbeda dari harga checkout. Server **tidak mempercayai harga dari browser**.
    - `harga_satuan`, `nama_menu_snapshot`, `harga_satuan_snapshot`, dan `nama_item_snapshot` pada `item_pesanan*` adalah **snapshot pesanan setelah checkout**, bukan snapshot keranjang. Setelah order dibuat, perubahan harga menu tidak mengubah pesanan itu.

7. **Checkout berhasil**
    - Semua item keranjang `selected=true` dihapus dari keranjang.
    - Item `selected=false` **tetap tersimpan**.
    - Child rows `keranjang_item_additional_item` ikut terhapus melalui `ON DELETE CASCADE`, atau dihapus eksplisit dalam transaction.
    - Penghapusan keranjang hanya terjadi setelah pembuatan `pesanan`, `item_pesanan`, additional, `custom_karakter`, total, dan `riwayat_status_pesanan` berhasil. Kegagalan me-rollback seluruh order dan pengosongan keranjang.
    - Untuk mengosongkan keranjang, penghapusan selected item dilakukan di dalam `DB::transaction`, bukan sebelum order berhasil.

8. **Return setelah login**
    - Pembeli yang klik Plus tanpa login diarahkan ke `/login`.
    - Setelah login sukses, kembali ke **halaman katalog yang sama**. `CustomerAuthController@store` sudah memakai `redirect()->intended(route('katalog'))`; `GET /login` perlu menyimpan `url.intended` yang aman ketika klik Plus mengarahkan ke halaman login.
    - Hanya URL return **same-origin/local** yang boleh disimpan. Jangan menerima `return` URL eksternal tanpa validasi.
    - Protected `/keranjang`, bila diakses tanpa login, juga memanfaatkan `url.intended=/keranjang` dari `auth` middleware.
    - Pembeli belum login yang klik Plus belum membuka `CustomizationPanel`, jadi tidak ada produk pending yang otomatis ditambahkan setelah login.

9. **Additional item**
    - `additional_items` per baris keranjang merujuk `additional_item.additional_id`.
    - Pilihan harus valid: `additional_item.aktif=true`, `menu_additional_item` memuat `menu_id` + `additional_id`, tidak ada duplicate per baris, dan menu tidak soft-deleted.
    - Tidak ada `jumlah` per additional terpisah. Current `CustomizationPanel` hanya memilih additional per kue; checkout existing memakai `jumlah=1`.
    - `product.additionalItems` diserialisasi dari DB agar `CartItem` tidak perlu fallback `defaultAdditional` dummy.

10. **Tidak diubah di luar scope**

- Fitur upload `referenceFile` / custom design tidak menjadi bagian perubahan keranjang ini. Fitur custom karakter existing disimpan mempertahankan `foto_referensi_path`, `catatan`, dan `custom_karakter`, tetapi tidak menambahkan upload baru.
- `pacotta_cart` lama di browser tidak dibaca atau di-merge.
- Tidak menambahkan session cart atau guest cart di DB.

---

## Rencana implementasi

### Fase 0 — Baseline dan audit

1. Jalankan test + typecheck existing sebagai baseline:

    ```bash
    composer run test
    npm run check
    npm run types:check
    ```

    Baseline perlu dibedakan dari regression akibat perubahan.

2. Cari seluruh referensi:

    ```text
    pacotta_cart
    CART_STORAGE_KEY
    CART_UPDATED_EVENT
    readCart
    writeCart
    addCartItem
    setCartItemQuantity
    setCartItemSelected
    setAllCartSelected
    setCartItemAdditional
    removeCartItem
    clearCart
    createCartItemId
    ```

    Saat ini referensi utama ada di:
    - `resources/js/lib/cart.ts`
    - `resources/js/hooks/useCart.ts`
    - `resources/js/pages/katalog.tsx`
    - `resources/js/pages/keranjang.tsx`
    - `resources/js/pages/pemesanan.tsx`
    - komentar `CartSummary.tsx`, `CartItem.tsx`, dan `OrderSummaryCard.tsx`

3. Cari semua pembuat `CartItem`, pemakai `useCart`, dan pemakai `addItem`. Saat ini pemakai utama:
    - `katalog.tsx`
    - `keranjang.tsx`
    - `katalog.tsx` memakai `addItem`
    - `pemesanan.tsx` memakai `readCart`

4. Verifikasi checkout existing:
    - `OrderRequest::rules()` saat ini memiliki `items`, `items.*.menu_id`, `items.*.jumlah`, `items.*.catatan_item`, dan `custom_karakter`, tetapi **tidak melihat snippet `items.*.additional_items`.**
    - `PesananController@store`, di sisi lain, membaca `$itemData['additional_items']`.
    - Selama mengerjakan checkout, tambahkan validasi nested + regression test; jangan bergantung hanya pada `exists`.

    Validasi tambahan yang perlu ditambahkan:

    ```php
    'items.*.additional_items' => ['sometimes', 'array'],
    'items.*.additional_items.*.additional_id' => [
        'required', 'integer', 'distinct',
        Rule::exists('additional_item', 'additional_id')->where('aktif', true),
    ],
    'items.*.additional_items.*.jumlah' => ['sometimes', 'integer', 'min:1'],
    ```

    Validasi `menu_additional_item`, menu `tersedia`, dan `menu.deleted_at` dilakukan eksplisit.

    Jika implementasi checkout dipindahkan sepenuhnya membaca DB `selected`, field `items` dari request tidak perlu diwajibkan; lihat Fase 5.

### Fase 1 — Database migration

Buat migration untuk tabel `keranjang_item`:

```text
keranjang_item
- keranjang_item_id   bigint PK
- user_id             FK users.id, CASCADE DELETE
- menu_id             FK menu.menu_id, RESTRICT DELETE
- jumlah              unsigned integer, min 1
- dicentang           boolean, default true
- catatan_item        text nullable
- created_at
- updated_at
```

Index:

```text
(user_id, dicentang)
(user_id, menu_id)
```

Buat pivot tabel `keranjang_item_additional_item`:

```text
keranjang_item_additional_id  bigint PK
keranjang_item_id             FK keranjang_item.keranjang_item_id, CASCADE DELETE
additional_id                 FK additional_item.additional_id, RESTRICT DELETE
created_at / updated_at       opsional
```

Constraints:

```text
UNIQUE (keranjang_item_id, additional_id)
```

Catatan schema:

- `menu_id`, `additional_id`, dan `user_id` bersifat integer; `CartItem.id`, `CartItem.productId`, dan `CartAdditional.id` di frontend tetap `string`, di-cast saat serialization.
- `menu_id` perlu pengecekan `menu.deleted_at IS NULL` dan `menu.tersedia`.
- Price tidak disimpan.
- Product snapshot tidak disimpan.
- `selectedOptions`, `referenceFile`, `enableCustomDesign`, dan `subtotal` dari `CustomOrderPayload` tidak disimpan kecuali memang diperlukan produk lain.
- `CartAdditional.additionalId` diisi integer `additional_id`.
- `CartItem.selectedOptions` diisi `{}`; bentuk `CartItem` lainnya tetap dipertahankan agar komponen keranjang tidak perlu rewrite besar.

### Fase 2 — Model + service serializer

**Models**

```php
App\Models\KeranjangItem
- table = keranjang_item
- primaryKey = keranjang_item_id
- fillable: user_id, menu_id, jumlah, dicentang, catatan_item
- casts: jumlah integer, dicentang boolean

Relations:
- user(): BelongsTo<User>
- menu(): BelongsTo<Menu, 'menu_id', 'menu_id'>
- additionalItems(): BelongsToMany<AdditionalItem>
    pivot keranjang_item_additional_item
    foreign keranjang_item_id
    related additional_id
    owner key keranjang_item_id
    related key additional_id
    ->withTimestamps() // bila kolom timestamps dibuat
```

Tambahkan:

- `User::keranjangItems(): HasMany`
- `Menu::keranjangItems(): HasMany`
- `AdditionalItem::keranjangItems(): BelongsToMany` opsional.

**Cart service**

Buat `CartService`, misalnya:

```php
forCurrentUser(User $user): array
selectedForCheckout(User $user): array
add(...): KeranjangItem
update(...): void
serializeItem(KeranjangItem $item): array
```

Serializer output mempertahankan shape existing `CartItem`:

```php
[
    'id' => (string) $item->keranjang_item_id,
    'productId' => (string) $menu->menu_id,
    'product' => [
        'id' => (string) $menu->menu_id,
        'name' => $menu->nama_menu,
        'description' => $menu->deskripsi ?? '',
        'price' => (float) $menu->harga_dasar,   // harga terkini
        'image' => $imageUrl,
        'category' => $menu->kategori ?? 'Lainnya',
        'customizable' => true,
        'available' => (bool) $menu->tersedia,
        'additionalItems' => [...active attached additional...],
    ],
    'quantity' => (int) $item->jumlah,
    'selected' => (bool) $item->dicentang,
    'additional' => [
        [
            'id' => (string) $additional->additional_id,
            'label' => $additional->nama_item,
            'price' => (float) $additional->harga_default, // harga terkini
            'additionalId' => (int) $additional->additional_id,
        ],
    ],
    'selectedOptions' => [],
    'notes' => $item->catatan_item,
]
```

Detail:

- Reuse logic pembuatan `$imageUrl` dari `CatalogController`. Lebih baik ekstrak `MenuSerializer::product(Menu $menu): array`, daripada menduplikasi logic gambar + fallback `/images/strawberry-shortcake.png`.
- Query `menu`, `menu.additionalItems`, dan `keranjangItem.additionalItems`.
- `whereNull('menu.deleted_at')`.
- Semua query ownership `user_id`.
- Price dibaca pada tiap request; setelah admin mengubah harga, `router.reload`/kunjungan ulang menampilkan harga baru.
- `additionalItems` inside `product` perlu memuat `AdditionalOption` shape existing: `id`, `code`, `label`, `price`; `CartItem` dapat memakai `id`, `label`, `price`, `additionalId`.
- Karena pivot `menu_additional_item`, additional yang tidak lagi `aktif` atau tidak lagi terpasang harus tidak ditawarkan. Tentukan apakah pilihan existing di keranjang yang menjadi tidak valid tetap ditampilkan tetapi gagal checkout, atau disinkronkan; untuk checkout, **fail explicitly**, jangan diam-diam harga/item salah.

**Shared Inertia props**

Tambahkan di `HandleInertiaRequests::share`:

```php
'cartItems' => $user === null
    ? []
    : app(CartService::class)->forCurrentUser($user),
'cartItemCount' => $user === null
    ? 0
    : app(CartService::class)->countForCurrentUser($user),
```

Dua shared props ini harus dihindari jika `$user->aktif=false`; `active` hanya guard route, shared prop katalog tetap perlu aman. Condition `$user !== null && $user->aktif`.

Semua respons mutasi `back()` atau `to_route(...)`, Inertia mengambil shared `cartItems` + `cartItemCount` terbaru. Tidak perlu event `CART_UPDATED_EVENT`.

### Fase 3 — Backend CartController + routes

Pindahkan `GET /keranjang` keluar route publik dan letakkan di dalam grup:

```php
Route::middleware(['auth', 'active'])->group(function (): void {
    Route::get('/keranjang', [CartController::class, 'page'])
        ->name('keranjang');

    Route::post('/keranjang/items', [CartController::class, 'store'])
        ->name('keranjang.items.store');

    Route::patch('/keranjang/items/{keranjang_item}', [CartController::class, 'update'])
        ->name('keranjang.items.update');

    Route::patch('/keranjang/selected-all', [CartController::class, 'setAllSelected'])
        ->name('keranjang.selected-all');

    Route::delete('/keranjang/items/{keranjang_item}', [CartController::class, 'destroy'])
        ->name('keranjang.items.destroy');

    Route::delete('/keranjang/items', [CartController::class, 'destroyAll'])
        ->name('keranjang.items.destroy-all'); // opsional, hanya bila clear dipakai
});
```

`Route::inertia('/keranjang', 'keranjang')->name('keranjang')` public dihapus. Register `/keranjang/selected-all` **sebelum** `/keranjang/items/{id}` bila route matching memerlukan; keduanya prefix berbeda di sini, tetapi tetap jaga ordering. `/keranjang/items` `DELETE` di register sebelum `/{id}` bila route `DELETE items` dipakai.

`page()` `Inertia::render('keranjang')`; `cartItems` datang dari shared props, atau disertakan khusus halaman. Jangan render localStorage.

**Request `store`**

Pilih nama field project style:

```php
[
    'menu_id' => ['required', 'integer', Rule::exists(...), ...],
    'jumlah' => ['required', 'integer', 'min:1'],
    'additional_ids' => ['sometimes', 'array'],
    'additional_ids.*' => ['integer', 'distinct', 'exists:additional_item,additional_id'],
    'catatan_item' => ['nullable', 'string'],
    'dicentang' => ['sometimes', 'boolean'],
]
```

- `authorize()` hanya `$request->user() !== null`; middleware `active` menangani akun aktif. Backend tidak boleh bergantung frontend.
- `user_id` **tidak pernah diambil dari request**. `user_id = $request->user()->id`.
- `harga`, `product`, `productId` client snapshot, `nama_menu`, `harga_satuan`, `additional` snapshot tidak diterima sebagai sumber truth.
- Verify `menu_id` points to non-deleted menu and `menu.tersedia`.
- Verify `menu_additional_item`, `additional_item.aktif`, dan `menu_id` + `additional_id` matching.
- `additional_ids` di-`sync()` ke pivot.
- Create `KeranjangItem`, `jumlah`, `catatan_item`, `dicentang=true`.
- Secara default tambahkan baris baru, bukan merge quantity.
- Wrap create + pivot sync + reading response in `DB::transaction`.
- Validation failure tidak meninggalkan cart item kosong.

**Request `update`**

Ownership:

```php
$item = $request->user()
    ->keranjangItems()
    ->findOrFail($keranjang_item);
```

Jangan `KeranjangItem::findOrFail($id)`.

Optional fields:

```php
[
    'jumlah' => ['sometimes', 'integer', 'min:0'], // 0 = hapus
    'additional_ids' => ['sometimes', 'array', ...],
    'dicentang' => ['sometimes', 'boolean'],
    'catatan_item' => ['sometimes', 'nullable', 'string'],
]
```

Semantics:

- `jumlah=0`: panggil `destroy`, atau hapus dari `setQuantity`. Requirement hanya menyebut quantity; existing `useCart` menghapus baris ketika quantity 0. Jangan kirim `jumlah=0` ke kolom `min:1`; handle `0` sebagai delete di controller/frontend. Semua `jumlah >0` `min:1`.
- `jumlah` negative / non-integer ditolak.
- `additional_ids` `sync`, validasi terhadap `menu_id` milik item.
- `dicentang`, `catatan_item`, `jumlah` update hanya field yang `sometimes`.
- `setAllSelected(bool)` hanya mengubah `dicentang`, **tidak menyentuh harga/item**.
- `setSelected` bisa memakai `update` `{ dicentang }`.
- `setQuantity` memakai `update` `{ jumlah }`.
- `setAdditional` memakai `update` `{ additional_ids }`.
- `removeItem` `DELETE`.
- Semua respons `back()->with('success', ...)` atau `back()` tanpa flash. Flash tidak diperlukan.

**Race + integrity**

- Gunakan transaction + `lockForUpdate` untuk update sync.
- Unique constraint pivot.
- `jumlah` integer min 1.
- Untuk increment/decrement kuantitas, lebih aman request server-side `increment`/`decrement`, tetapi requirement hanya absolute `setQuantity`; jangan mengirim stale `item.quantity + delta` jika ada klik cepat. Pertimbangkan disable request berulang atau server `adjustQuantity`. Jika ini tidak discope, pertahankan absolute update + test.
- `CSRF` tetap Laravel + Inertia.

### Fase 4 — Frontend `useCart` + type + cart pure helpers

**Type**

Tambahkan `AddCartItemPayload`, atau ganti `addItem` input. Karena hanya `katalog.tsx` memanggil `addItem`, tidak perlu paksa pemanggil membuat `CartItem` lengkap.

Contoh shape hook:

```ts
export interface AddCartItemPayload {
    productId: string;
    quantity: number;
    additionalIds: number[];
    notes?: string;
    selected?: boolean;
}
```

Pemetaan ke backend:

```ts
{
    menu_id: Number(productId),
    jumlah: quantity,
    additional_ids: additionalIds,
    catatan_item: notes ?? null,
    dicentang: selected ?? true,
}
```

**`useCart`**

Rewrite `useCart`, tetap pertahankan output API yang sudah dipakai jika memungkinkan:

```ts
items;
cart;
isReady;
count;
selectedItems;
selectedCount;
setItems; // hapus jika tidak dipakai setelah audit, atau implementasi bulk
addItem; // POST keranjang.items.store
removeItem; // DELETE keranjang.items.{id}
setQuantity; // PATCH jumlah; 0 DELETE
setAdditional; // PATCH additional_ids
setSelected; // PATCH dicentang
setAllSelected; // PATCH selected-all
clear; // DELETE clear + respons Inertia
```

Detail:

- Source `items` dari `usePage<{ cartItems?: CartItem[] }>().props.cartItems ?? []`, bukan `useState` + `localStorage`.
- `recalculateCart(items)` tetap pure helper dan menghitung subtotal dari `item.product.price` + `additional.price` **nilai terkini dari server**.
- `selectedItems = items.filter(item => item.selected)`.
- `selectedCount`.
- `setQuantity(itemId, quantity)`:
    ```ts
    const safe = Math.max(0, Math.floor(quantity));
    if (safe === 0) {
        removeItem(itemId);
        return;
    }
    router.patch(url, { jumlah: safe }, { preserveScroll: true });
    ```
- `setAdditional(itemId, additional)` map `additionalId ?? Number(id)`, filter integer valid + distinct.
- `addItem(payload)` `router.post(..., {...}, { preserveScroll:true })`.
- `setItems` tidak perlu jika tidak ada consumer; jika dipertahankan, implementasi **bulk replace endpoint**, bukan hanya set state lokal. Saat ini tidak ada pemakai di `katalog`/`keranjang`, jadi bisa dihapus dari `UseCartResult`.
- Operation callbacks tetap stable `useCallback`, tetapi `item.quantity + delta` di `keranjang.tsx` tetap harus berasal dari props terbaru.
- `isReady` tetap `true` jika komponen hanya render server + Inertia; hapus `useEffect` + `window`.
- No `storage` event, no `CustomEvent`, no `window.localStorage`.
- Response `back()` mengupdate shared `cartItems`; no optimistic localStorage. Optimistic UI opsional tetapi **harus rekonsiliasi server**; tidak diperlukan.

**Simplify `lib/cart.ts`**

- Hapus persistence localStorage.
- Simpan hanya pure calculation:
  `additionalPerCake`, `lineSubtotal`, `recalculateCart`, `getCartCount`.
- `Cart`, `CartAdditional`, `CartItem` re-export type.
- Hapus `readCartSnapshot`, `updateCartItem`, `addCartItem`, `removeCartItem`, `setCartItem*`, `clearCart`, `writeCart`, `readCart`, `createCartItemId`, validation localStorage.
- Hapus `CART_STORAGE_KEY`, `CART_VERSION`, `CART_UPDATED_EVENT`.
- Jika perlu menghapus key lama, cleanup `localStorage.removeItem('pacotta_cart')` boleh dilakukan, tetapi **tidak membaca atau me-merge**; tidak wajib. Tidak ada cart data baru di localStorage.

### Fase 5 — Checkout `/pemesanan`

**Rekomendasi utama: server membaca `selected` dari DB, bukan percaya `items` dari browser.**

Ini sekaligus memenuhi cart DB, harga terbaru, dan ownership. Langkah:

#### Backend

1. `PesananController@create`

    ```php
    return Inertia::render('pemesanan', [
        'cartItems' => app(CartService::class)->selectedForCheckout($request->user()),
    ]);
    ```

    `create()` saat ini belum menerima `Request`; tambahkan `Request $request`, ambil `$request->user()`, pastikan non-null (middleware sudah auth).

    Source `selectedForCheckout` query `dicentang=true`, `user_id`, menu valid; serializer price dibaca current DB.

2. `OrderRequest`
    - `items` yang sekarang `required` dihapus atau diubah; checkout form hanya mengirim form fields.
    - `menu_id`, `jumlah`, `additional_items`, snapshot harga, `product`, `price`, `subtotal`, `id`, `productId`, `product`, `additional`, `notes` dari client **bukan sumber truth**.
    - `custom_karakter` dapat di-keep, tetapi source `item_id` harus dipetakan dari `keranjang_item_id`, bukan `$index + 1`. Frontend kirim `id` keranjang DB.
    - `authorize()` hanya check user + no `is_admin`, jika keputusan admin di atas dipilih. Middleware route menangani `active`.
    - Jika implementasi checkout **tidak** dipindahkan penuh ke server, minimal tetap validate `items`, `items.*.additional_items`, dan `custom_karakter`; tetapi ini lebih lemah daripada membaca DB.

3. `PesananController@store`
    - Di dalam `DB::transaction`, query selected `KeranjangItem` milik `$pembeli`, `lockForUpdate`, `with('menu', 'additionalItems...')`.
    - Jika kosong → `ValidationException` “Minimal satu item kue wajib dipilih.”
    - Bangun local `$items` internal:
        ```php
        [
          'menu_id' => $keranjang->menu_id,
          'jumlah' => $keranjang->jumlah,
          'catatan_item' => $keranjang->catatan_item,
          'additional_items' => $keranjang->additionalItems->map(fn($additional) => [
              'additional_id' => $additional->additional_id,
              'jumlah' => 1,
          ])->all(),
        ]
        ```
    - **Jangan membaca `items`, `menu_id`, `jumlah`, `harga`, `subtotal`, atau `additional` harga dari request.**
    - Reuse existing `foreach`, tetapi iterasi local `$items`, bukan `$validated['items']`.
    - `menu_id` existing `Menu::where(...)->whereNull(...)->firstOrFail`; pertahankan + perluas check `menu.tersedia`, dan `menu_additional_item`.
    - `harga_satuan` existing dari `(float) $menu->harga_dasar`; pertahankan query saat `store`, bukan mengambil harga keranjang/client.
    - Additional `harga_satuan_snapshot` existing dari `(float) $additional->harga_default`; pertahankan query saat `store`.
    - `nama_menu_snapshot`, `nama_item_snapshot` existing; pertahankan snapshot order.
    - `total_harga` existing dihitung base + additional; pertahankan.
    - `catatan_item`, `custom_karakter`, `foto_referensi_path`, `catatan`, `diedit_oleh_admin`, `harga_final` existing; pertahankan.
    - **Fix `custom_karakter.item_id`:**
      Currently `katalog`/`pemesanan` `item_id` perlu diarahkan ke `keranjang_item_id`; controller match harus membandingkan `item_id` request dengan `$keranjang_item_id`, lalu `CustomKarakter` `item_id` di-set `$itemPesanan->item_id`. Existing `$index + 1` tidak layak.
      Jika `custom_karakter` berasal dari kitchen note, pastikan `catatan_item` tetap `catatan_item`, `CustomKarakter` tetap menerima `catatan` mengikuti behavior current; jangan menghapus salah satu tanpa test.
    - `RiwayatStatusPesanan` existing; pertahankan.
    - Pada akhir transaction:
        ```php
        KeranjangItem::query()
            ->where('user_id', $pembeli->id)
            ->where('dicentang', true)
            ->delete();
        ```
        Child pivot cascade. Hanya selected `id` yang benar-benar diambil untuk order dihapus; karena query locked + transaction, hindari selected baris baru terhapus tanpa masuk order. Delete `whereIn('keranjang_item_id', $selectedIds)` lebih presisi daripada semua `selected=true`. **Rekomendasi:** delete `whereIn($selectedIds)`, bukan semua selected, agar tidak menghapus item yang tidak ikut order.
    - Unchecked item tidak ikut query dan tidak ikut delete.

4. `return back()` existing dipertahankan; `nomor_pesanan` flash existing; frontend `onSuccess`. Shared `cartItems` terupdate. Hindari `clearCart()` localStorage.

#### Frontend `Pemesanan`

- Ganti `readCart()` + `useEffect` + local `storedItems`.
- `items` langsung dari `page.props.cartItems` (server `create`) atau shared `cartItems`. Untuk halaman `/pemesanan`, source `create` sudah `selected`.
- `isCartReady` tidak perlu; server props ready.
- `cartItemCount` hitung dari `items`.
- `buildOrderPayload()`:
    - **Jangan kirim `items`, `menu_id`, `jumlah`, `additional_items`, harga, subtotal.** Backend membaca DB.
    - Kirim hanya `kontak_pembeli`, `metode_pengambilan`, `alamat_pengiriman`, `tanggal_pelaksanaan`, `nama_pembeli` bila perlu, `custom_karakter` bila di-keep.
    - `custom_karakter.item_id` = `Number(item.id)` (`keranjang_item_id`), `catatan`, `foto_referensi_path`, filter hanya field relevan.
    - Hapus `numericAdditionalId`/conversion localStorage.
- `OrderSummaryCard` receives `items` dari DB `cartItems`.
- `OrderSummaryCard` subtotal harus disebut sebagai **harga saat ini**, bukan harga terkunci; harga akhir order dari server memakai harga terbaru pada waktu `POST`, dan bisa berbeda bila admin mengubah menu setelah halaman dibuka. Requirement mewajibkan harga terbaru; untuk menghindari tampilan basi, `router.reload` sebelum submit atau reload halaman. Server order total tetap authoritative.
- `CustomizationPanel.subtotal` hanya preview harga saat panel dibuka; tidak dipakai server.
- `OrderConfirmationModal`, `whatsappUrl`, `orderNumber`, `dummyStore`, `formatRupiah` existing tetap; hanya source `items` berubah. `whatsappUrl` harga preview dibangun dari `items`; pastikan tidak konflik dengan `CustomKarakter`/WA. Kitchen note tetap `item.notes`.
- Success `onSuccess` existing `nomor_pesanan`, modal; `storedItems` tidak perlu di-clear manual karena server me-reload props; jika tetap memakai local snapshot, `setStoredItems([])`, tetapi reactive prop lebih bersih.
- `OrderConfirmationModal` “Go to tracking” existing `router.visit('/lacak-pesanan')`.

### Fase 6 — Katalog + Product Card + Keranjang

**ProductCard**

```tsx
import { router, usePage } from "@inertiajs/react";
import type { Auth } from "@/types";

const page = usePage<{ auth: Auth }>();

const handleSelect = () => {
    if (!page.props.auth?.user) {
        router.visit("/login");
        return;
    }
    onSelect(product);
};
```

- Hubungkan `onClick={handleSelect}`, bukan `onClick={() => onSelect(product)}`.
- Aria label existing `Pilih dan kustomisasi...` masih cocok; tidak perlu mengubah.
- `isSelected` unaffected.
- Button `disabled={!product.available}` existing; disabled button tidak memicu handler.

**Katalog**

- Remove `CartItem`, `CartAdditional`, `createCartItemId`, `numericAdditionalId`, local `product`, `id`, `productId`, `selectedOptions`, `selected`, etc.
- `handleAddToCart`:

    ```ts
    const isAuthenticated = Boolean(...auth.user);
    if (!isAuthenticated) {
        router.visit("/login");
        return;
    }

    addItem({
        productId: payload.product.id,
        quantity: payload.quantity,
        additionalIds: payload.selectedAdditionalItems
            .map((item) => Number(item.id))
            .filter(Number.isFinite), // perlu filter number valid + distinct
        notes: payload.kitchenNote?.trim() || undefined,
        selected: true,
    });

    router.visit("/keranjang"); // **pertahankan behavior existing katalog**, kecuali diputuskan ke /pemesanan
    ```

    `router.post` dari `addItem` async; `router.visit('/keranjang')` segera dapat meng-cancel request. **Tidak bisa memanggil `addItem` lalu `router.visit` tanpa menunggu.** `addItem` currently returns `void`. Perlu salah satu:
    - `addItem` returns `Promise<void>`, `await router.post(..., { preserveScroll:true })`, lalu `router.visit('/keranjang')`; `handleAddToCart` async.
    - atau `router.post(url, payload, { onSuccess: () => router.visit('/keranjang') })`.

    Karena requirement hanya mengubah klik plus ke login + penyimpanan DB, **pilih `router.post(..., { onSuccess: () => router.visit('/keranjang') })`**. `useCart.addItem` harus expose callback atau return promise. Jangan memanggil dua Inertia visit secara synchronous.

    Jika tujuan sebenarnya checkout, `onSuccess` `router.visit('/pemesanan')`; saat ini existing katalog menuju `/keranjang`, pertahankan kecuali dikonfirmasi.

    Karena `POST` `back()` response pertama sudah reload katalog + shared cart, `onSuccess` mengarah `/keranjang`; `/keranjang` memerlukan `auth` + `active`.

- `handleAddToCart` check login di frontend sebagai UX, **backend tetap check auth**.
- `selectedAdditionalItems` `AdditionalOption.id` numeric string; map `Number`, validate `Number.isInteger`, filter duplicates, hapus `0`, `NaN`.
- Kitchen note `payload.kitchenNote`.
- `referenceFile`, `enableCustomDesign` currently not persisted; pertahankan comment update “custom karakter dilanjutkan WA admin”, hapus comment “Persist ke localStorage”.
- `payload.subtotal`, `enableCustomDesign`, `referenceFile` tidak dikirim ke server; price tidak dihitung klien.
- `CustomizationPanel` hanya rendered after `handleSelectProduct`, yang hanya dipanggil ProductCard ketika login; `handleAddToCart` tetap defense in depth.

**Keranjang**

- `useCart` output server-backed; no UI rewrite jika serializer preserves `CartItem`.
- `handleCheckout`:
    ```ts
    if (selectedCakeCount === 0) return;
    router.visit("/pemesanan", { preserveScroll: true });
    ```
    Hapus `page`, `router.visit('/login')`, `Auth`, dan comment localStorage.
- `setQuantity`, `setAdditional`, `setSelected`, `setAllSelected`, `removeItem`, quantity 0 handling sudah diarahkan ke API.
- `handleAdditionalChange` map `CartAdditional` → `additionalIds`, jangan kirim `label`/`price`; server rehydrates current label/price.
- `CartItem` availableAdditional prefer `item.product.additionalItems`; hapus `defaultAdditional` dummy. Mapping `CartAdditional` vs `AdditionalOption` harus disesuaikan `id`, `label`, `price`; `additionalId` diisi. Pilihan existing harus cocok `id`.
- `CartSummary` `items`, `selected*`, `onCheckout` unchanged. Hapus komentar localStorage.
- Page auth guard server; no extra frontend `auth.user` check diperlukan, tetapi Inertia session expiry `401`/redirect `302` harus ditangani Inertia. Semua API response juga harus redirect `/login`, backend handles.

### Fase 7 — Login return ke katalog yang sama

1. `ProductCard` guest `router.visit('/login')`.
2. `GET /login` existing `Route::inertia` perlu diubah menjadi controller `showLogin`, atau closure:
    ```php
    Route::get('/login', [CustomerAuthController::class, 'showLogin'])->name('login');
    ```
3. `showLogin(Request $request): Inertia\Response`

    ```php
    $intended = $request->session()->get('url.intended')
        ?? url()->previous(route('katalog'));

    // Hanya simpan local same-origin URL; jangan open redirect.
    $intended = safeLocalUrl($intended, route('katalog'));

    // jangan kembali ke /login atau /admin/login
    $request->session()->put('url.intended', $intended);

    return Inertia::render('auth/login');
    ```

4. `CustomerAuthController@store` existing `redirect()->intended(route('katalog'))` memakai session `url.intended`.
5. Halaman katalog saat ini hanya `/`; filter kategori bersifat state React, bukan query param. Kembali ke `url()->previous()` `/` memenuhi “halaman katalog yang sama”. Jika nanti katalog memiliki query/pagination/kategori di URL, simpan URL penuh `/…?...`, tetap same-origin.
6. **Register** belum diubah. Jika guest memilih “Daftar sekarang”, requirement hanya setelah login; registration existing `register()` mengembalikan `route('katalog')`. Jika return ke katalog yang sama juga diinginkan untuk registrasi, ubah registration `redirect()->intended(route('katalog'))`, tetapi ini perlu scope tambahan.
7. **Admin login** terpisah `/admin/login`; `GET /login` customer hanya memproses `url.intended` customer. Jangan mengarahkan admin ke route katalog jika `url.intended` admin `/admin`. `safeLocalUrl` + prefer existing `url.intended` harus memfilter target `/admin`, atau `CustomerAuthController@store` `redirect()->intended(route('katalog'))` perlu hindari hijack session admin. Cek existing session flow saat implementasi.
8. `GET /keranjang` protected tetap menghasilkan `url.intended=/keranjang`; `GET /login` tidak mengosongkan `url.intended`.

### Fase 8 — Tests

**Feature tests backend — keranjang**

Buat `tests/Feature/KeranjangCartTest.php`, minimal test berikut:

- `guest_cannot_view_keranjang` → redirect `/login`, session `url.intended=/keranjang`.
- `guest_cannot_add_to_cart` → `POST /keranjang/items` redirect `/login`; assert database kosong.
- `guest_cannot_update_or_delete_cart` untuk `PATCH`, `DELETE`, `PATCH selected-all`.
- `inactive_user_cannot_access_or_mutate_cart` `aktif=false`.
- `authenticated_active_user_can_view_only_own_items`.
- `other_user_cannot_update_or_delete_item`.
- `store_cart_item_with_valid_menu_and_additional`.
- `store_applies_defaults_selected_true_quantity_valid_notes`.
- `store_rejects_invalid_quantity`, invalid `menu_id`, `menu.tersedia=false`, soft-deleted menu.
- `store_rejects_invalid_additional`, inactive additional, duplicate IDs, additional not attached `menu_additional_item`, additional attached to other menu.
- `server_ignores_client_user_id_price_product_snapshot`.
- `update_quantity`, `quantity_zero_removes_item`, reject negative.
- `update_additional_syncs_pivot`, rejects invalid + duplicate; existing selected + notes + product price unaffected.
- `update_selected`, `select_all`, `unselect_all`, `remove`.
- `items_are_grouped_per_user`, one per `user_id`, not session.
- `same_menu_with_different_additional_creates_separate_rows`.
- `database_cart_does_not_require_localstorage_payload`.

**Feature tests checkout**

Buat `tests/Feature/KeranjangCheckoutTest.php`, preserve existing `PesananController` tests jika ada dengan `items`. Since test list only LacakPesanan + others, search tests for `/pemesanan`. We should recommend **audit existing `/pemesanan` tests**; previous test list filtered didn't reveal `PemesananTest`. Search needed in implementation. Tests:

- `create_shows_only_selected_db_cart_items`, not shared all.
- `create_does_not_read_client_cart`, cartItems server.
- `store_uses_selected_db_items`, request **without** `items`, successful.
- `store_ignores_client_supplied_items`, client attempts tampered `menu_id`, `jumlah`, `additional`, `harga`, `menu`; server uses DB.
- `store_excludes_unchecked_items`.
- `store_includes_selected_menu`, `jumlah`, `catatan_item`, `additional_items`, `custom_karakter`; no silently dropped `additional_items`.
- `store_uses_current_menu_price`: add item `menu.harga_dasar=10000`; selected; change `menu.harga_dasar=15000`; checkout; assert `item_pesanan.harga_satuan=15000`, `total_harga=15000`, not price at add.
- `store_uses_current_additional_price`: add additional `harga_default=5000`; checkout; change `harga_default=7000`; order `harga_satuan_snapshot=7000`; total includes 7000; `nama_item_snapshot` current; `nama_menu_snapshot` current.
- `order_snapshot_not_changed_by_later_menu_price_changes`.
- `additional_items_are_not_dropped_by_order_request_validation`.
- `custom_karakter_item_id_matches_created_item_id`, `catatan`, `foto_referensi_path`, `harga_final=null`, `admin_id=null`, `ditetapkan_pada=null`.
- `kitchen_note_maps_to_catatan_item` + `custom_karakter` currently also receives `catatan`, test intended existing.
- `selected_items_are_removed_after_success`, pivot rows cascade, `selected=false` remains.
- `only_processed_selected_ids_are_removed`, no accidentally remove concurrently added selected rows.
- `failed_order_does_not_remove_cart`, transaction rollback; no partial `pesanan`, `item_pesanan`, `item_pesanan_additional_item`, `custom_karakter`, `riwayat`.
- `empty_selected_cart_rejected`.
- `menu_price_changed_after_cart_add_does_not_use_old_price`.
- `additional_price_changed_after_cart_add_does_not_use_old_price`.
- `order_total_updated`.
- `checkout_requires_auth_active`.
- `checkout_removes_selected_after_success_not_on_validation_failure`.
- Existing order date/metode/custom tests preserved.

**Feature tests katalog/login**

- `katalog_renders`.
- `login_return_intended_same_catalog_url`, safe local; reject external return; `login` returns intended katalog `/`.
- `guest_klik_plus_frontend` if no JS runner, add Vitest + React Testing Library; jika tidak, manual checklist + typecheck. Since project **tidak punya JS test script**, test backend + `npm run check` + `npm run types:check` + `npm run build`, plus manual browser checklist.

**Manual browser checklist**

```text
Guest /katalog
  klik Plus
  → /login
  → login
  → kembali ke / (halaman katalog yang sama)
  → klik Plus
  → CustomizationPanel
  → pilih additional + catatan + jumlah
  → Tambahkan ke keranjang
  → item tersimpan DB per user
  → /keranjang
  → localStorage pacotta_cart tidak dibuat/dibaca
  → checkbox, quantity, additional, hapus persist reload
  → unchecked item tetap
  → checkout selected → /pemesanan
  → harga checkout = harga menu/additional terbaru
  → order berhasil
  → checked keranjang terhapus; unchecked tetap
```

**Static verification**

```bash
php artisan test --filter=Keranjang
php artisan test --filter=Pemesanan
composer run test
npm run check
npm run types:check
npm run build
```

Cari regresi:

```text
pacotta_cart
localStorage.*keranjang
readCart(
writeCart(
addCartItem(
setCartItem...
clearCart(
```

Jangan edit generated `resources/js/actions`, `resources/js/routes`, `resources/js/wayfinder`; regenerate via artisan/Vite. Gunakan Inertia `router`, CSRF existing.

**Migration**
Jalankan `php artisan migrate`, **bukan** `mf.bat`, `migrate:fresh`, atau `migrate:fresh --seed`, karena destruktif. Tidak membutuhkan migrasi data localStorage.

### Fase 9 — Konflik + hal yang perlu verifikasi saat implementasi

1. **`OrderRequest::authorize()` admin**
   Existing `! $this->user()->is_admin`. Tentukan final bacaan klarifikasi admin. Route `auth+active` saja tidak otomatis menghapus restriction checkout ini. Perubahan hanya dilakukan jika admin memang harus diperlakukan sama dengan pembeli.

2. **`CustomKarakter`**
   Pemeriksaan current `item_id` `$index + 1` tidak cocok dengan matching `$itemPesanan->item_id`. Bagian checkout yang diubah harus mengganti source `item_id`, lalu test actual `CustomKarakter`, bukan hanya `validated()`. Kitchen note `catatan_item` + `custom_karakter.catatan` existing sama-sama diisi; verify tidak dobel atau hilang.

3. **`CartItem` `additionalItems`**
   Current `CartItem` membaca `product.additionalItems`, fallback `defaultAdditional`. Source DB + server serializer mengisi field ini; fallback dummy dihapus. Shape `AdditionalOption` vs `CartAdditional` harus diselaraskan tanpa `any`.

4. **Shared `cartItems` + `Pemesanan` `cartItems`**
   Nama prop `cartItems` yang di-pass `PesananController@create` dapat override shared `cartItems`. Source `Pemesanan` pilih satu. Untuk checkout hanya selected DB, `PesananController@create` paling eksplisit. Jangan biarkan `cartItems=[]` existing mengosongkan prop.

5. **Cart price**
   Pastikan tidak ada snapshot harga di `keranjang_item`, dan tidak ada pembacaan `product.price` dari client saat `PesananController@store`. Cart display memakai harga current. `OrderSummaryCard` preview bisa basi sampai reload; **order total server memakai harga checkout terkini**.

6. **Order `items` `additional_items`**
   Jika checkout server membaca DB, request `items` dihapus. Jika tetap memakai request `items`, tambahkan nested validation dan verifikasi `items` memang sama dengan selected DB. Pilihan rekomendasi di atas adalah **server reads DB selected**.

---

**Saya belum mengubah file apa pun.** Ini rencana implementasi berdasarkan kode existing; untuk mengimplementasikannya, Anda perlu berpindah dari **Plan mode** ke agent yang diizinkan mengedit. Klarifikasi inti yang tersisa hanya penafsiran poin admin dan target setelah “Tambahkan ke keranjang” (existing `/keranjang`, bukan `/pemesanan`); sisanya sudah cukup konkret untuk implementasi.
