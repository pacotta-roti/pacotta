// src/data/dummy.ts
import type { Product, Order, Store, User, Cart, OrderStatus } from "@/types";

export interface CatalogProduct extends Product {
    sizeSpec?: string;
    detailedDescription?: string;
}

export interface ToppingOption {
    id: string;
    label: string;
    price: number;
}

export const defaultToppings: ToppingOption[] = [
    { id: "top-stroberi", label: "Stroberi ekstra", price: 15000 },
    { id: "top-lilin", label: "Lilin angka", price: 10000 },
    { id: "top-kartu", label: "Kartu ucapan", price: 0 },
];

export const catalogCategories = [
    "Semua kue",
    "Basque Burnt Cheesecake",
    "Cookies",
    "Cookie Cake",
    "Fudgy Brownies",
    "Fudgy Cake",
    "BBC Cake",
];

export const dummyProducts: CatalogProduct[] = [
    {
        id: "prod-001",
        name: "Strawberry Shortcake",
        description: "Sponge vanilla, krim ringan & stroberi.",
        detailedDescription:
            "Sponge vanilla lembut berlapis krim kocok ringan dan potongan stroberi segar pilihan.",
        sizeSpec: "Ø 16 cm · 6–8 potong",
        price: 185000,
        image: "/images/strawberry-shortcake.png",
        category: "BBC Cake",
        customizable: true,
    },
    {
        id: "prod-002",
        name: "Chocolate Ganache",
        description: "Cokelat pekat yang lembut dan kaya.",
        detailedDescription:
            "Dark chocolate sponge berlapis ganache cokelat Belgia pekat dengan serutan cokelat.",
        sizeSpec: "Ø 16 cm · 6–8 potong",
        price: 195000,
        image: "/images/chocolate-ganache.png",
        category: "Fudgy Cake",
        customizable: true,
    },
    {
        id: "prod-003",
        name: "Vanilla Berry",
        description: "Vanilla lembut, sentuhan buah beri.",
        detailedDescription:
            "Cake vanilla klasik dengan krim lembut dan topping stroberi serta raspberi segar.",
        sizeSpec: "Ø 16 cm · 6–8 potong",
        price: 175000,
        image: "/images/vanilla-berry.png",
        category: "Basque Burnt Cheesecake",
        customizable: true,
    },
    {
        id: "prod-004",
        name: "Cookie n berry",
        description: "Cookie renyah, krim berry segar.",
        detailedDescription:
            "Fudgy C&B ø15cm, fluffy berry cream, Biskuit cokelat renyah, remahan cookie, dan stroberi segar.",
        sizeSpec: "Ø 16 cm · 6–8 potong",
        price: 30000,
        image: "/images/strawberry-shortcake.png",
        category: "Cookie Cake",
        customizable: true,
    },
    {
        id: "prod-005",
        name: "Fudgy Dark Brownies",
        description: "Brownies panggang padat dengan kerak renyah.",
        detailedDescription:
            "Fudgy brownies cokelat hitam 70% dengan tekstur lembut di dalam dan shiny crust.",
        sizeSpec: "20 x 10 cm · 8 potong",
        price: 95000,
        image: "/images/chocolate-ganache.png",
        category: "Fudgy Brownies",
        customizable: true,
    },
    {
        id: "prod-006",
        name: "Soft Baked Cookies",
        description: "Cookies lembut dengan lelehan cokelat.",
        detailedDescription:
            "Soft-baked cookies mentega premium dengan potongan dark chocolate chunks.",
        sizeSpec: "Isi 6 pcs · 65g/pcs",
        price: 65000,
        image: "/images/vanilla-berry.png",
        category: "Cookies",
        customizable: true,
    },
];

export const dummyStore: Store = {
    id: "store-001",
    name: "pacotta",
    description: "Kue artisan untuk merayakan hal-hal kecil.",
    address: "Jl. Mawar No. 12, Jakarta Selatan",
    phone: "081234567890",
    email: "hello@pacotta.id",
    openingHours: "08:00 - 21:00 (Setiap hari)",
    logo: "/images/store/logo.png",
    isActive: true,
};

export const dummyOrders: Order[] = [];
export const dummyUser: User = {
    id: "user-001",
    name: "Pelanggan Demo",
    email: "pelanggan@example.com",
    phone: "081234567890",
    role: "customer",
};
export const dummyAdmin: User = {
    id: "user-002",
    name: "Admin Toko",
    email: "admin@pacotta.id",
    phone: "081234567891",
    role: "admin",
};
export const dummyCart: Cart = {
    items: [
        {
            id: "cart-001",
            productId: dummyProducts[0].id,
            product: dummyProducts[0], // Strawberry Shortcake
            quantity: 1,
            selected: false,
            toppings: [],
            selectedOptions: {},
        },
        {
            id: "cart-002",
            productId: dummyProducts[2].id,
            product: dummyProducts[2], // Vanilla Berry
            quantity: 1,
            selected: false,
            toppings: [defaultToppings[0]], // Stroberi ekstra (+Rp15.000)
            selectedOptions: {},
            notes: "Vanilla lembut, sentuhan buah beri.",
        },
    ],
    subtotal: 375000,
    total: 375000,
    itemCount: 2,
};
export const orderStatuses: OrderStatus[] = [
    "Dibuat",
    "Diterima",
    "Diproses",
    "Dikirim",
    "Diambil",
    "Selesai",
];

export function formatRupiah(amount: number): string {
    return `Rp${new Intl.NumberFormat("id-ID").format(amount)}`;
}
