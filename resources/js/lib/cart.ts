// Keranjang hanya menyimpan pilihan per baris; harga & produk dihidrasi server.
import type { Cart, CartAdditional, CartItem } from '@/types';

/** Nama field sebelumnya ("topping") sudah diganti menjadi "additional". */
export type { CartAdditional, CartItem };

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

/** Jumlah kue (sum quantity) di keranjang. */
export function getCartCount(items: CartItem[] = []): number {
    return items.reduce((sum, item) => sum + item.quantity, 0);
}
