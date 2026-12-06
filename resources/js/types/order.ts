export type OrderStatus =
    | "Dibuat"
    | "Diterima"
    | "Diproses"
    | "Dikirim"
    | "Diambil"
    | "Selesai"
    | "Ditolak"
    | "Dibatalkan";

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
    paymentMethod: "tunai" | "transfer" | "e-wallet";
    paymentStatus: "pending" | "paid" | "failed";
    notes?: string;
};

import type { CartItem } from "./cart";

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
    hargaFinal: number | null;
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
    orderNumber: string;
    nomorPesanan: string;
    customerName: string;
    customerPhone: string;
    status: OrderStatus;
    total: number;
    createdAt: string;
    updatedAt: string;
    deliveryAddress: string | null;
    metodePengambilan: "delivery" | "pick_up";
    tanggalPelaksanaan: string;
    batasPembayaranPada: string | null;
    biayaPengiriman: number;
    items: TrackedOrderItem[];

    dibatalkanOleh?:
        | "Pembeli"
        | "Sistem"
        | "Admin"
        | "pembeli"
        | "sistem"
        | "admin"
        | null;
    alasanPembatalan?: string | null;
    catatanPenolakan?: string | null;
};
