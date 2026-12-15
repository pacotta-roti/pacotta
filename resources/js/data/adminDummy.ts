// src/data/adminDummy.ts
import { formatRupiah } from '@/data/dummy';

export type AdminMenuCategory =
    | 'Basque Burnt Cheesecake'
    | 'Cookies'
    | 'Fudgy Brownies'
    | 'Cookie Cake'
    | 'Fudgy Cake'
    | 'BBC Cake';

export const ADMIN_MENU_CATEGORIES: AdminMenuCategory[] = [
    'Basque Burnt Cheesecake',
    'Cookies',
    'Fudgy Brownies',
    'Cookie Cake',
    'Fudgy Cake',
    'BBC Cake',
];

export interface AdminMenuItem {
    id: string;
    name: string;
    category: AdminMenuCategory;
    price: number;
    description: string;
    image: string;
    isArchived: boolean;
    isRecommended: boolean;
}

export const initialAdminMenus: AdminMenuItem[] = [
    {
        id: 'menu-01',
        name: 'Strawberry Cheesecake',
        category: 'Basque Burnt Cheesecake',
        price: 45000,
        description: 'Cheesecake lembut dengan topping stroberi segar.',
        image: '/images/strawberry-shortcake.png',
        isArchived: true,
        isRecommended: true,
    },
    {
        id: 'menu-02',
        name: 'Original Cheesecake',
        category: 'Basque Burnt Cheesecake',
        price: 40000,
        description: 'Enak banget coy',
        image: '/images/vanilla-berry.png',
        isArchived: true,
        isRecommended: true,
    },
    {
        id: 'menu-03',
        name: 'Vanilla Cream Roll',
        category: 'Fudgy Cake',
        price: 65000,
        description: 'Sponge roll lembut dengan isian krim vanila.',
        image: '/images/vanilla-berry.png',
        isArchived: true,
        isRecommended: true,
    },
    {
        id: 'menu-04',
        name: 'Strawberry Cream Roll',
        category: 'Cookie Cake',
        price: 70000,
        description: 'Cake roll segar dengan krim vanila dan stroberi.',
        image: '/images/strawberry-shortcake.png',
        isArchived: false,
        isRecommended: true,
    },
    {
        id: 'menu-05',
        name: 'Mini Berry Cheesecake',
        category: 'Cookies',
        price: 25000,
        description: 'Ukuran mini praktis dengan topping buah beri.',
        image: '/images/chocolate-ganache.png',
        isArchived: true,
        isRecommended: false,
    },
    {
        id: 'menu-06',
        name: 'Mini Cheesecake Box',
        category: 'BBC Cake',
        price: 95000,
        description: 'Paket box mini cheesecake untuk berbagai momen.',
        image: '/images/strawberry-shortcake.png',
        isArchived: true,
        isRecommended: false,
    },
];

export type AdminOrderStatus =
    | 'Menunggu konfirmasi'
    | 'Menunggu pembayaran'
    | 'Diproses'
    | 'Dalam Pengiriman'
    | 'Siap Diambil'
    | 'Selesai'
    | 'Dibatalkan'
    | 'Lewat Tenggat';

export interface AdminOrderItem {
    id: string;
    name: string;
    variantLabel?: string; // Contoh: "16 cm" atau "1 box / 6 pcs"
    description: string;
    toppingLabel?: string; // Contoh: "Topping: stroberi segar"
    customLabel?: string; // Contoh: "Custom: krim putih, dekorasi stroberi, tanpa tulisan."
    customPrice?: number | null; // Harga custom per kue; 0 = gratis, null = belum ditetapkan.
    customReference?: CustomReferenceInfo;
    toppingsText?: string;
    additionalSubtotal?: number;
    quantity: number;
    unitPrice: number;
    image: string;
}

export interface CustomReferenceInfo {
    title: string; // Contoh: "Gambar custom · Kue 1"
    /** Deskripsi khusus custom; catatan dapur tidak boleh dimasukkan ke sini. */
    description?: string;
    fileLabel: string; // Contoh: "referensi-dekorasi.jpg · contoh gambar"
    image?: string;
    /** False bila berkas referensi hilang/rusak. */
    tersedia?: boolean;
}

export interface AdminOrder {
    id: string;
    orderNumber: string;
    statusSubtitle?: string; // Contoh: "Dibuat · 24 November 2026"
    customerName: string;
    customerPhone: string;
    address: string;
    deliveryType: 'Delivery' | 'Pick-up';
    scheduleDateLabel: string;
    scheduleTimeSlot?: string;
    createdDateGroup: string;
    status: AdminOrderStatus;
    paymentBadge?: 'Lunas' | null;
    subtotal: number;
    shippingDisplay?: string; // Contoh: "Rp. 15.000" atau "Rp20.000"
    shippingCost?: number;
    customCost?: number;
    total: number;
    currentTotalLabel?: string; // Contoh: "Total saat ini Rp210.000"
    paymentProofUrl?: string | null;
    paymentProofIsPdf?: boolean;
    /** True bila bukti tercatat tetapi berkasnya hilang/rusak. */
    paymentProofUnavailable?: boolean;
    cancellationReason?: string | null;
    cancellationActor?: string | null;
    cancelledAt?: string | null;
    extraCost?: number;
    trackingLinkText?: string; // Contoh: "Diisi saat Kirim pesanan"
    customReference?: CustomReferenceInfo;
    notes?: string;
    items: AdminOrderItem[];
    isUrgentShipment?: boolean;
    trackingLink?: string;
}

export interface PaymentProofReview {
    id: string;
    orderNumber: string;
    customerName: string;
    statusLabel: string;
    fileName: string;
    fileMeta: string;
    billAmount: number;
    previewUrl: string;
}

export const initialIncomingOrders: AdminOrder[] = [
    {
        id: 'adm-inc-01',
        orderNumber: 'PC-261124–018',
        statusSubtitle: 'Dibuat · 24 November 2026',
        customerName: 'Naya Putri',
        customerPhone: '0812 0000 0018',
        address: 'Jl. Ketintang Madya No. 12, Surabaya',
        deliveryType: 'Delivery',
        scheduleDateLabel: '27 Nov 2026',
        scheduleTimeSlot: '10.00–12.00',
        createdDateGroup: '24 November 2026',
        status: 'Menunggu konfirmasi',
        subtotal: 210000,
        shippingDisplay: 'Rp. 15.000',
        shippingCost: 15000,
        total: 210000,
        currentTotalLabel: 'Total saat ini Rp210.000',
        paymentProofUrl: null,
        trackingLinkText: 'Diisi saat Kirim pesanan',
        customReference: {
            title: 'Gambar custom · Kue 1',
            description:
                'Referensi dekorasi krim putih dan stroberi.\nTanpa karakter atau tulisan tambahan.',
            fileLabel: 'referensi-dekorasi.jpg · contoh gambar',
            image: '/images/strawberry-shortcake.png',
        },
        items: [
            {
                id: 'item-101',
                name: 'BBC Cake',
                variantLabel: '16 cm',
                description: 'Sponge vanilla, krim ringan & stroberi.',
                toppingLabel: 'Topping: stroberi segar',
                customLabel:
                    'Custom: krim putih, dekorasi stroberi, tanpa tulisan.',
                quantity: 1,
                unitPrice: 150000,
                image: '/images/strawberry-shortcake.png',
            },
            {
                id: 'item-101b',
                name: 'Cookies',
                variantLabel: '1 box / 6 pcs',
                description: 'Cookies renyah hangat dengan isian cokelat.',
                customLabel: 'Varian: chocolate chip · Tanpa custom',
                quantity: 1,
                unitPrice: 60000,
                image: '/images/chocolate-ganache.png',
            },
        ],
    },
    {
        id: 'adm-inc-02',
        orderNumber: 'PC-261124–019',
        statusSubtitle: 'Dibuat · 24 November 2026',
        customerName: 'Aulia Putri',
        customerPhone: '0812 3456 7890',
        address: 'Jl. Ketintang Baru No. 18, Surabaya',
        deliveryType: 'Delivery',
        scheduleDateLabel: '27 Nov 2026',
        scheduleTimeSlot: '10.00–12.00',
        createdDateGroup: '24 November 2026',
        status: 'Menunggu konfirmasi',
        subtotal: 430000,
        shippingDisplay: 'Rp. 15.000',
        shippingCost: 15000,
        total: 430000,
        currentTotalLabel: 'Total saat ini Rp430.000',
        paymentProofUrl: null,
        trackingLinkText: 'Diisi saat Kirim pesanan',
        items: [
            {
                id: 'item-102',
                name: 'Strawberry Shortcake',
                variantLabel: '16 cm',
                description: 'Sponge vanilla, krim ringan & stroberi.',
                toppingLabel: 'Topping: stroberi ekstra',
                quantity: 2,
                unitPrice: 200000,
                image: '/images/strawberry-shortcake.png',
            },
            {
                id: 'item-103',
                name: 'Cookie n berry',
                variantLabel: '1 box',
                description:
                    'Fudgy OG d10cm, tutty frutty cream, Nextar Noir biscuits, Nextar Noir crumbs and strawberry',
                customLabel: 'Gift package',
                quantity: 1,
                unitPrice: 30000,
                image: '/images/chocolate-ganache.png',
            },
        ],
    },
    {
        id: 'adm-inc-03',
        orderNumber: '#PC-0240',
        statusSubtitle: 'Dibuat · 23 November 2026',
        customerName: 'Aulia Putri',
        customerPhone: '0812 3456 7891',
        address: 'Jl. Ketintang Baru No. 18, Surabaya',
        deliveryType: 'Pick-up',
        scheduleDateLabel: '27 Nov 2026',
        scheduleTimeSlot: '13.00–15.00',
        createdDateGroup: '23 November 2026',
        status: 'Menunggu konfirmasi',
        subtotal: 225000,
        total: 225000,
        items: [
            {
                id: 'item-104',
                name: 'Vanilla Berry',
                description: 'Vanilla lembut, sentuhan buah beri.',
                quantity: 1,
                unitPrice: 225000,
                image: '/images/vanilla-berry.png',
            },
        ],
    },
    {
        id: 'adm-inc-04',
        orderNumber: '#PC-0239',
        statusSubtitle: 'Dibuat · 23 November 2026',
        customerName: 'Rani Pramesti',
        customerPhone: '0812 3456 7892',
        address: 'Jl. Dharmawangsa No. 41, Surabaya',
        deliveryType: 'Delivery',
        scheduleDateLabel: '26 Nov 2026',
        scheduleTimeSlot: '11.00–13.00',
        createdDateGroup: '23 November 2026',
        status: 'Menunggu konfirmasi',
        subtotal: 195000,
        total: 195000,
        items: [
            {
                id: 'item-105',
                name: 'Chocolate Ganache',
                description: 'Cokelat pekat yang lembut dan kaya.',
                quantity: 1,
                unitPrice: 195000,
                image: '/images/chocolate-ganache.png',
            },
        ],
    },
];

export const initialConfirmedOrders: AdminOrder[] = [
    {
        id: 'adm-ord-01',
        orderNumber: 'PC-261124–016',
        customerName: 'Alya Rahma',
        customerPhone: '081298765432',
        address: 'Jl. Ketintang III No 25',
        deliveryType: 'Delivery',
        scheduleDateLabel: '27 November 2026',
        createdDateGroup: '24 November 2026',
        status: 'Diproses',
        paymentBadge: 'Lunas',
        subtotal: 230000,
        total: 230000,
        isUrgentShipment: true,
        items: [
            {
                id: 'item-201',
                name: 'Strawberry Shortcake',
                description: 'Sponge vanilla, krim ringan & stroberi.',
                quantity: 1,
                unitPrice: 230000,
                image: '/images/strawberry-shortcake.png',
            },
        ],
    },
    {
        id: 'adm-ord-02',
        orderNumber: 'PC-261124–017',
        customerName: 'Dimas Pratama',
        customerPhone: '081345678901',
        address: 'Jl. Gubeng Kertajaya No. 10, Surabaya',
        deliveryType: 'Delivery',
        scheduleDateLabel: 'Belum dikirim',
        createdDateGroup: '24 November 2026',
        status: 'Menunggu pembayaran',
        subtotal: 195000,
        total: 195000,
        items: [
            {
                id: 'item-202',
                name: 'Chocolate Ganache',
                description: 'Cokelat pekat yang lembut dan kaya.',
                quantity: 1,
                unitPrice: 195000,
                image: '/images/chocolate-ganache.png',
            },
        ],
    },
    {
        id: 'adm-ord-03',
        orderNumber: 'PC-261123–015',
        customerName: 'Raka Aditya',
        customerPhone: '081567890123',
        address: 'Jl. Ngagel Jaya Selatan No. 8, Surabaya',
        deliveryType: 'Delivery',
        scheduleDateLabel: '24 Nov 2026',
        createdDateGroup: '23 November 2026',
        status: 'Dalam Pengiriman',
        subtotal: 205000,
        total: 205000,
        items: [
            {
                id: 'item-203',
                name: 'Vanilla Berry',
                description: 'Vanilla lembut, sentuhan buah beri.',
                quantity: 1,
                unitPrice: 205000,
                image: '/images/vanilla-berry.png',
            },
        ],
    },
    {
        id: 'adm-ord-04',
        orderNumber: 'PC-261123–014',
        customerName: 'Sinta Dewi',
        customerPhone: '081678901234',
        address: 'Diambil di toko',
        deliveryType: 'Pick-up',
        scheduleDateLabel: 'Diambil di toko',
        createdDateGroup: '23 November 2026',
        status: 'Siap Diambil',
        subtotal: 175000,
        total: 175000,
        items: [
            {
                id: 'item-204',
                name: 'Vanilla Berry',
                description: 'Vanilla lembut, sentuhan buah beri.',
                quantity: 1,
                unitPrice: 175000,
                image: '/images/vanilla-berry.png',
            },
        ],
    },
    {
        id: 'adm-ord-05',
        orderNumber: 'PC-261123–013',
        customerName: 'Bima Saputra',
        customerPhone: '081789012345',
        address: 'Diambil di toko',
        deliveryType: 'Pick-up',
        scheduleDateLabel: 'Diambil di toko',
        createdDateGroup: '23 November 2026',
        status: 'Selesai',
        subtotal: 185000,
        total: 185000,
        items: [
            {
                id: 'item-205',
                name: 'Strawberry Shortcake',
                description: 'Sponge vanilla, krim ringan & stroberi.',
                quantity: 1,
                unitPrice: 185000,
                image: '/images/strawberry-shortcake.png',
            },
        ],
    },
];

export const initialPaymentProofs: PaymentProofReview[] = [
    {
        id: 'proof-01',
        orderNumber: '#PC-0238',
        customerName: 'Dinda Ayu',
        statusLabel: 'Diterima',
        fileName: 'bukti-0238.jpg',
        fileMeta: '09.32 · 1,2 MB · Lihat ↗',
        billAmount: 175000,
        previewUrl: '/images/qris.png',
    },
];

export function formatRpNoSpace(amount: number): string {
    return `Rp${new Intl.NumberFormat('id-ID').format(amount)}`;
}

export { formatRupiah };
