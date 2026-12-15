export type OrderStatus =
    | 'Dibuat'
    | 'Diterima'
    | 'Diproses'
    | 'Dikirim'
    | 'Diambil'
    | 'Selesai'
    | 'Ditolak'
    | 'Dibatalkan';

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

/**
 * Fase 5 — `/lacak-pesanan` (`PesananController@lacak`).
 * Pesanan milik `auth.user`, sudah diserialisasi backend.
 */
export type TrackedAdditionalItem = {
    additionalId: string;
    namaItem: string;
    jumlah: number;
    hargaSatuan: number;
};

export type TrackedCustomKarakter = {
    catatan: string | null;
    fotoReferensiPath: string | null;
    /** URL tampilan foto referensi (file privat, hanya pemilik pesanan). */
    fotoReferensiUrl: string | null;
    hargaFinal: number | null;
};

export type TrackedPaymentAttempt = {
    pembayaranId: string;
    metodeBayar: 'QRIS' | 'BCA_TRANSFER';
    statusValidasi: 'Menunggu' | 'Tidak Valid' | 'Valid';
    diunggahPada: string | null;
    divalidasiPada: string | null;
    catatanValidasi: string | null;
};

export type TrackedOrderItem = {
    itemId: string;
    menuId: string;
    namaMenu: string;
    jumlah: number;
    hargaSatuan: number;
    catatanItem: string | null;
    subtotal: number;
    imageUrl: string;
    additionalItems: TrackedAdditionalItem[];
    customKarakter: TrackedCustomKarakter | null;
};

export type TrackedOrder = {
    id: string;
    orderNumber: string;
    nomorPesanan: string;
    customerName: string;
    customerPhone: string;
    status: OrderStatus;
    total: number;
    createdAt: string;
    updatedAt: string;
    deliveryAddress: string | null;
    metodePengambilan: 'delivery' | 'pick_up';
    tanggalPelaksanaan: string;
    batasPembayaranPada: string | null;
    biayaPengiriman: number;
    biayaTambahan: number;
    paymentAttempts?: TrackedPaymentAttempt[];
    canCancel?: boolean;
    tautanPengiriman?: string | null;
    dibatalkanOleh?: string | null;
    catatanPenolakan?: string | null;
    alasanPembatalan?: string | null;
    items: TrackedOrderItem[];
};
