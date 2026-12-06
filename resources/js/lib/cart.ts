// src/lib/cart.ts
// Keranjang disimpan di localStorage (bukan sessionStorage).
// Sumber kebenaran keranjang ada di sisi klien; backend hanya menerima
// snapshot saat checkout.

import type { Cart, CartAdditional, CartItem } from '@/types';

export const CART_STORAGE_KEY = 'pacotta_cart';
export const CART_VERSION = 1;
export const CART_UPDATED_EVENT = 'pacotta:cart-updated';

/** Nama field sebelumnya ("topping") sudah diganti menjadi "additional". */
export type { CartAdditional, CartItem };

function isBrowser(): boolean {
    return typeof window !== 'undefined' && !!window.localStorage;
}

function isCartAdditional(value: unknown): value is CartAdditional {
    if (typeof value !== 'object' || value === null) return false;
    const candidate = value as Record<string, unknown>;
    return (
        typeof candidate.id === 'string' &&
        typeof candidate.label === 'string' &&
        typeof candidate.price === 'number'
    );
}

function isCartItem(value: unknown): value is CartItem {
    if (typeof value !== 'object' || value === null) return false;
    const candidate = value as Record<string, unknown>;
    return (
        typeof candidate.id === 'string' &&
        typeof candidate.productId === 'string' &&
        typeof candidate.quantity === 'number' &&
        typeof candidate.selected === 'boolean' &&
        Array.isArray(candidate.additional) &&
        candidate.additional.every(isCartAdditional) &&
        typeof candidate.product === 'object' &&
        candidate.product !== null
    );
}

/** Baca keranjang dari localStorage. Aman dipakai saat SSR. */
export function readCart(): CartItem[] {
    if (!isBrowser()) return [];

    try {
        const raw = window.localStorage.getItem(CART_STORAGE_KEY);
        if (!raw) return [];

        const parsed: unknown = JSON.parse(raw);

        // Mendukung bentuk lama `CartItem[]` dan `{ version, items }`.
        const items: unknown = Array.isArray(parsed)
            ? parsed
            : typeof parsed === 'object' &&
                parsed !== null &&
                Array.isArray((parsed as { items?: unknown }).items)
              ? (parsed as { items: unknown[] }).items
              : [];

        return Array.isArray(items) ? items.filter(isCartItem) : [];
    } catch {
        return [];
    }
}

/** Tulis keranjang ke localStorage + broadcast event untuk komponen lain. */
export function writeCart(items: CartItem[]): void {
    if (!isBrowser()) return;

    try {
        window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
        // Abaikan jika localStorage penuh / diblokir.
    }

    window.dispatchEvent(
        new CustomEvent(CART_UPDATED_EVENT, { detail: { items } }),
    );
}

export function clearCart(): void {
    if (isBrowser()) {
        try {
            window.localStorage.removeItem(CART_STORAGE_KEY);
        } catch {
            // ignore
        }
    }
    if (isBrowser()) {
        window.dispatchEvent(
            new CustomEvent(CART_UPDATED_EVENT, { detail: { items: [] } }),
        );
    }
}

/** Harga additional per kue (satu baris kue). */
export function additionalPerCake(item: CartItem): number {
    return item.additional.reduce((sum, add) => sum + add.price, 0);
}

/** Subtotal satu baris kue = (harga dasar + additional per kue) * jumlah. */
export function lineSubtotal(item: CartItem): number {
    return (item.product.price + additionalPerCake(item)) * item.quantity;
}

export function recalculateCart(items: CartItem[]): Cart {
    const subtotal = items.reduce((sum, item) => sum + lineSubtotal(item), 0);
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

    return {
        items,
        subtotal,
        total: subtotal, // ongkir belum ditambahkan; menunggu admin
        itemCount,
    };
}

export function readCartSnapshot(): Cart {
    return recalculateCart(readCart());
}

/** Jumlah kue (sum quantity) di keranjang. */
export function getCartCount(items: CartItem[] = readCart()): number {
    return items.reduce((sum, item) => sum + item.quantity, 0);
}

/** Tambah satu baris kue baru. Selalu append; kue sama + additional berbeda tetap terpisah. */
export function addCartItem(item: CartItem): CartItem[] {
    const next = [...readCart(), item];
    writeCart(next);
    return next;
}

export function updateCartItem(
    itemId: string,
    updater: (item: CartItem) => CartItem,
): CartItem[] {
    const next = readCart().map((item) =>
        item.id === itemId ? updater(item) : item,
    );
    writeCart(next);
    return next;
}

export function removeCartItem(itemId: string): CartItem[] {
    const next = readCart().filter((item) => item.id !== itemId);
    writeCart(next);
    return next;
}

export function setCartItemSelected(
    itemId: string,
    selected: boolean,
): CartItem[] {
    return updateCartItem(itemId, (item) => ({ ...item, selected }));
}

export function setAllCartSelected(selected: boolean): CartItem[] {
    const next = readCart().map((item) => ({ ...item, selected }));
    writeCart(next);
    return next;
}

export function setCartItemQuantity(
    itemId: string,
    quantity: number,
): CartItem[] {
    const safeQuantity = Math.max(0, Math.floor(quantity));
    let next = readCart().map((item) =>
        item.id === itemId ? { ...item, quantity: safeQuantity } : item,
    );
    next = next.filter((item) => item.quantity > 0);
    writeCart(next);
    return next;
}

export function setCartItemAdditional(
    itemId: string,
    additional: CartAdditional[],
): CartItem[] {
    return updateCartItem(itemId, (item) => ({ ...item, additional }));
}

/** Generate ID unik per baris kue. */
export function createCartItemId(): string {
    if (isBrowser() && typeof window.crypto?.randomUUID === 'function') {
        return `cart-${window.crypto.randomUUID()}`;
    }
    return `cart-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 10)}`;
}
