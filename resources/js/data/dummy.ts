import type { Product, Order, Store, User, Cart, OrderStatus } from '@/types';

export const dummyProducts: Product[] = [
    {
        id: 'prod-001',
        name: 'Kue Lapis Legit',
        description:
            'Kue lapis tradisional dengan tekstur padat dan rasa gurih yang khas.',
        price: 150000,
        image: '/images/products/kue-lapis.jpg',
        category: 'Kue Tradisional',
        customizable: true,
        options: [
            {
                id: 'opt-001',
                name: 'Ukuran',
                type: 'select',
                required: true,
                values: [
                    {
                        id: 'val-001',
                        label: 'Kecil (500g)',
                        priceAdjustment: 0,
                    },
                    {
                        id: 'val-002',
                        label: 'Sedang (1kg)',
                        priceAdjustment: 50000,
                    },
                    {
                        id: 'val-003',
                        label: 'Besar (2kg)',
                        priceAdjustment: 100000,
                    },
                ],
                priceAdjustment: 0,
            },
        ],
    },
    {
        id: 'prod-002',
        name: 'Brownies Kukus',
        description:
            'Brownies kukus lembut dengan cokelat premium yang meleleh di mulut.',
        price: 45000,
        image: '/images/products/brownies-kukus.jpg',
        category: 'Kue Modern',
        customizable: true,
        options: [
            {
                id: 'opt-002',
                name: 'Topping',
                type: 'checkbox',
                required: false,
                values: [
                    { id: 'val-004', label: 'Keju', priceAdjustment: 10000 },
                    {
                        id: 'val-005',
                        label: 'Kacang Almond',
                        priceAdjustment: 12000,
                    },
                    {
                        id: 'val-006',
                        label: 'Ceres Cokelat',
                        priceAdjustment: 8000,
                    },
                ],
                priceAdjustment: 0,
            },
        ],
    },
    {
        id: 'prod-003',
        name: 'Bolu Pandan',
        description:
            'Bolu pandan empuk dengan aroma daun pandan asli yang segar.',
        price: 35000,
        image: '/images/products/bolu-pandan.jpg',
        category: 'Kue Basah',
        customizable: false,
    },
    {
        id: 'prod-004',
        name: 'Nastar',
        description:
            'Kue nastar dengan selai nanas homemade yang manis dan asam segar.',
        price: 120000,
        image: '/images/products/nastar.jpg',
        category: 'Kue Kering',
        customizable: true,
        options: [
            {
                id: 'opt-003',
                name: 'Kemasan',
                type: 'radio',
                required: true,
                values: [
                    { id: 'val-007', label: 'Kotak 500g', priceAdjustment: 0 },
                    {
                        id: 'val-008',
                        label: 'Kotak 1kg',
                        priceAdjustment: 80000,
                    },
                ],
                priceAdjustment: 0,
            },
        ],
    },
    {
        id: 'prod-005',
        name: 'Castella Japan',
        description:
            'Kue castela Jepang yang lembut, mengembang sempurna, dan tidak terlalu manis.',
        price: 65000,
        image: '/images/products/castella.jpg',
        category: 'Kue Modern',
        customizable: false,
    },
    {
        id: 'prod-006',
        name: 'Macarons',
        description:
            'Macarons warna-warni dengan isian krim yang lembut di antara dua kulit kue.',
        price: 35000,
        image: '/images/products/macarons.jpg',
        category: 'Kue Modern',
        customizable: true,
        options: [
            {
                id: 'opt-004',
                name: 'Rasa',
                type: 'select',
                required: true,
                values: [
                    { id: 'val-009', label: 'Strawberry', priceAdjustment: 0 },
                    { id: 'val-010', label: 'Chocolate', priceAdjustment: 0 },
                    {
                        id: 'val-011',
                        label: 'Pistachio',
                        priceAdjustment: 5000,
                    },
                    { id: 'val-012', label: 'Vanilla', priceAdjustment: 0 },
                ],
                priceAdjustment: 0,
            },
        ],
    },
];

export const dummyOrders: Order[] = [
    {
        id: 'order-001',
        orderNumber: 'PC-261124-018',
        customerName: 'Budi Santoso',
        customerPhone: '081234567890',
        customerEmail: 'budi@example.com',
        status: 'Dibuat',
        total: 195000,
        createdAt: '2024-11-24T08:30:00Z',
        updatedAt: '2024-11-24T08:30:00Z',
        items: [],
        pickup: true,
        pickupDate: '2024-11-26',
        pickupTime: '10:00',
        paymentMethod: 'transfer',
        paymentStatus: 'pending',
    },
    {
        id: 'order-002',
        orderNumber: 'PC-261124-019',
        customerName: 'Siti Rahayu',
        customerPhone: '081234567891',
        customerEmail: 'siti@example.com',
        status: 'Diproses',
        total: 320000,
        createdAt: '2024-11-24T10:15:00Z',
        updatedAt: '2024-11-24T14:00:00Z',
        items: [],
        pickup: false,
        deliveryAddress: 'Jl. Mawar No. 12, Jakarta',
        paymentMethod: 'e-wallet',
        paymentStatus: 'paid',
    },
    {
        id: 'order-003',
        orderNumber: 'PC-261124-020',
        customerName: 'Ahmad Hidayat',
        customerPhone: '081234567892',
        customerEmail: 'ahmad@example.com',
        status: 'Dikirim',
        total: 85000,
        createdAt: '2024-11-24T12:00:00Z',
        updatedAt: '2024-11-24T15:30:00Z',
        items: [],
        pickup: false,
        deliveryAddress: 'Jl. Melati No. 5, Jakarta',
        paymentMethod: 'tunai',
        paymentStatus: 'paid',
    },
];

export const dummyStore: Store = {
    id: 'store-001',
    name: 'Toko Kue Manis',
    description:
        'Toko kue homemade dengan resep tradisional dan modern yang paling enak di kota.',
    address: 'Jl. Mawar No. 12, Jakarta Selatan',
    phone: '081234567890',
    email: 'hello@tokokuemanis.com',
    openingHours: '08:00 - 21:00 (Setiap hari)',
    logo: '/images/store/logo.png',
    isActive: true,
};

export const dummyUser: User = {
    id: 'user-001',
    name: 'Pelanggan Demo',
    email: 'pelanggan@example.com',
    phone: '081234567890',
    role: 'customer',
};

export const dummyAdmin: User = {
    id: 'user-002',
    name: 'Admin Toko',
    email: 'admin@tokokuemanis.com',
    phone: '081234567891',
    role: 'admin',
};

export const dummyCart: Cart = {
    items: [],
    subtotal: 0,
    total: 0,
    itemCount: 0,
};

export const orderStatuses: OrderStatus[] = [
    'Dibuat',
    'Diterima',
    'Diproses',
    'Dikirim',
    'Diambil',
    'Selesai',
];
