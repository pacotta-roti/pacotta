export type OrderStatus =
    | 'Dibuat'
    | 'Diterima'
    | 'Diproses'
    | 'Dikirim'
    | 'Diambil'
    | 'Selesai';

export type Order = {
    id: string;
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    status: OrderStatus;
    total: number;
    createdAt: string;
    updatedAt: string;
    items: CartItem[];
    pickup: boolean;
    pickupDate?: string;
    pickupTime?: string;
    deliveryAddress?: string;
    paymentMethod: 'tunai' | 'transfer' | 'e-wallet';
    paymentStatus: 'pending' | 'paid' | 'failed';
    notes?: string;
};

import type { CartItem } from './cart';
