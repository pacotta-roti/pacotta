// src/types/cart.ts
import type { Product } from './product';

/**
 * Pilihan additional pada satu baris kue di keranjang.
 * (Sebelumnya disebut "topping"; di proyek ini hanya ada "additional".)
 */
export type CartAdditional = {
    id: string;
    label: string;
    price: number;
    /** ID numeric `additional_item.additional_id` jika berasal dari database. */
    additionalId?: number;
};

export type CartReference = {
    /** URL private yang hanya dapat diakses pemilik keranjang. */
    url: string;
    name: string;
    isImage: boolean;
    /** False bila berkas hilang/rusak; UI wajib menampilkan pesan. */
    tersedia?: boolean;
};

export type CartItem = {
    id: string;
    productId: string;
    product: Product;
    quantity: number;
    selected: boolean;
    additional: CartAdditional[];
    selectedOptions: Record<string, string>;
    notes?: string | null;
    customReference?: CartReference | null;
    /** Alias compatibility incoming; tidak render jika `customReference` ada. */
    customDesign?: boolean;
    /** URL private legacy; render hanya sebagai fallback. */
    referenceFileUrl?: string | null;
};

export type Cart = {
    items: CartItem[];
    subtotal: number;
    total: number;
    itemCount: number;
};
