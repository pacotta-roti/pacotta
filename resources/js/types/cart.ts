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

export type CartItem = {
    id: string;
    productId: string;
    product: Product;
    quantity: number;
    selected: boolean;
    additional: CartAdditional[];
    selectedOptions: Record<string, string>;
    notes?: string | null;
    /** True bila baris ini memakai custom karakter/design. */
    customDesign?: boolean;
    /** URL tampilan foto referensi custom (file privat, butuh login). */
    referenceFileUrl?: string | null;
};

export type Cart = {
    items: CartItem[];
    subtotal: number;
    total: number;
    itemCount: number;
};
