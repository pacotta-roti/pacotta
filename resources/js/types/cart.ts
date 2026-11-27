// src/types/cart.ts
import type { Product } from "./product";

export type CartTopping = {
    id: string;
    label: string;
    price: number;
};

export type CartItem = {
    id: string;
    productId: string;
    product: Product;
    quantity: number;
    selected: boolean;
    toppings: CartTopping[];
    selectedOptions: Record<string, string>;
    notes?: string;
};

export type Cart = {
    items: CartItem[];
    subtotal: number;
    total: number;
    itemCount: number;
};
