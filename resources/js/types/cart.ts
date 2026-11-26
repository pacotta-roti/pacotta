export type CartItem = {
    id: string;
    productId: string;
    product: Product;
    quantity: number;
    selectedOptions: Record<string, string>;
    notes?: string;
};

import type { Product } from './product';

export type Cart = {
    items: CartItem[];
    subtotal: number;
    total: number;
    itemCount: number;
};
