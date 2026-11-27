# Frontend — Panduan Pengembangan

## Gambaran Umum

Frontend pacotta dibangun dengan **React 19**, **Inertia.js**, **TypeScript**, dan **Tailwind CSS 4**.
Semua halaman menggunakan data dummy statis dari `resources/js/data/dummy.ts` (belum terhubung database).

## Struktur Folder

```
resources/js/
├── components/
│   ├── ui/          # Komponen UI dasar (Button, Input, Select, Badge, Card, Modal, Avatar)
│   ├── layout/      # Layout (AppLayout, GuestLayout, AdminLayout, Navbar, Footer, AdminSidebar, AdminHeader)
│   ├── ecommerce/   # Komponen e-commerce (ProductCard, ProductGrid, CartItem, CartSummary, OrderStatusBadge, OrderTimeline)
│   └── admin/       # Komponen admin (AdminTable, AdminStatCard, AdminSearchInput, AdminPagination, AdminOrderDetailModal)
├── pages/
│   ├── (root)/      # Halaman customer (katalog, keranjang, pemesanan, lacak-pesanan)
│   └── admin/       # Halaman admin (index, pesanan, kelola-toko)
├── data/
│   └── dummy.ts     # Data dummy statis (produk, pesanan, toko, user, keranjang)
├── types/           # TypeScript type definitions
└── lib/
    └── utils.ts     # Utility (cn() = clsx + tailwind-merge)
```

## Routes

### Customer

| Route            | Halaman               | File                      |
| ---------------- | --------------------- | ------------------------- |
| `/`              | Katalog & Kustomisasi | `pages/katalog.tsx`       |
| `/keranjang`     | Keranjang Belanja     | `pages/keranjang.tsx`     |
| `/pemesanan`     | Form Pemesanan        | `pages/pemesanan.tsx`     |
| `/lacak-pesanan` | Lacak Pesanan         | `pages/lacak-pesanan.tsx` |

### Admin (prefix: `/admin`)

| Route            | Halaman         | File                          |
| ---------------- | --------------- | ----------------------------- |
| `/admin`         | Dashboard Admin | `pages/admin/index.tsx`       |
| `/admin/pesanan` | Daftar Pesanan  | `pages/admin/pesanan.tsx`     |
| `/admin/toko`    | Kelola Toko     | `pages/admin/kelola-toko.tsx` |

## Komponen Reusable

### UI Dasar (`components/ui/`)

- **Button** — variant: primary, secondary, outline, ghost, danger
- **Input** — dengan label, error, helperText
- **Select** — dropdown dengan opsi
- **Badge** — variant: default, success, warning, error, info, + status pesanan (dibuat, diterima, diproses, dikirim, diambil, selesai)
- **Card** — dengan CardHeader, CardTitle, CardDescription, CardContent, CardFooter
- **Modal** — dialog dengan overlay
- **Avatar** — dengan fallback icon

### E-commerce (`components/ecommerce/`)

- **ProductCard** — kartu produk dengan tombol tambah ke keranjang
- **ProductGrid** — grid produk responsif
- **CartItem** — item keranjang dengan pengaturan kuantitas
- **CartSummary** — ringkasan biaya + tombol checkout
- **OrderStatusBadge** — badge status pesanan
- **OrderTimeline** — timeline visual 6 status

### Admin (`components/admin/`)

- **AdminStatCard** — kartu statistik dengan trend
- **AdminTable** — tabel data dengan kolom dinamis & row actions
- **AdminSearchInput** — input pencarian
- **AdminPagination** — paginasi
- **AdminOrderDetailModal** — modal detail pesanan dengan aksi ubah status

## Data Dummy

Semua data dummy berada di `resources/js/data/dummy.ts`:

| Export          | Tipe            | Deskripsi                                                                     |
| --------------- | --------------- | ----------------------------------------------------------------------------- |
| `dummyProducts` | `Product[]`     | 6 produk kue (lapis legit, brownies, bolu pandan, nastar, castella, macarons) |
| `dummyOrders`   | `Order[]`       | 3 pesanan dengan status berbeda                                               |
| `dummyStore`    | `Store`         | Informasi toko                                                                |
| `dummyUser`     | `User`          | Pelanggan demo                                                                |
| `dummyAdmin`    | `User`          | Admin demo                                                                    |
| `dummyCart`     | `Cart`          | Keranjang kosong (itemCount: 0)                                               |
| `orderStatuses` | `OrderStatus[]` | 6 status: Dibuat → Diterima → Diproses → Dikirim → Diambil → Selesai          |

## Mengganti Dummy dengan Data Asli

Untuk mengganti data dummy dengan data dari database:

1. **Buat Controller Laravel** yang mengembalikan data dari database via Inertia:

    ```php
    Route::get('/katalog', [KatalogController::class, 'index'])->name('katalog');
    ```

2. **Ganti import dummy** dengan props dari Inertia:

    ```tsx
    // Sebelum (dummy):
    import { dummyProducts } from '@/data/dummy';
    // Sesudah (Inertia props):
    interface Props {
        products: Product[];
    }
    export default function Katalog({ products }: Props) { ... }
    ```

3. **Hapus file dummy** `resources/js/data/dummy.ts` setelah semua halaman menggunakan data asli.

4. **Update types** jika struktur data dari database berbeda dengan type dummy.

## Verifikasi

Jalankan perintah berikut untuk memastikan semua lolos:

```bash
# Type check
npm run types:check

# Format + lint (JS/TS)
npm run check

# Format check (PHP)
composer run lint:check

# Build produksi
npm run build

# Build SSR
npm run build:ssr
```

Atau gunakan pipeline lengkap:

```bash
composer run ci:check
```

## Konvensi Kode

- **4 spasi indentasi** (sesuai .editorconfig & pint/vp config)
- **Single quotes** untuk string
- **Semicolons** wajib
- **Tailwind classes** diurutkan otomatis via `vp check --fix`
- **Path alias** `@/*` → `resources/js/*`
- **Komponen** menggunakan `cn()` untuk merge classes
- **Halaman admin** harus di `resources/js/pages/admin/`
- **Data dummy** dari `resources/js/data/dummy.ts` (belum database)
- **Mode gelap** dinonaktifkan (hanya light mode)
