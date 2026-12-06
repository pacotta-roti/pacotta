// src/hooks/useCart.ts
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    addCartItem,
    CART_STORAGE_KEY,
    CART_UPDATED_EVENT,
    clearCart,
    readCart,
    recalculateCart,
    removeCartItem,
    setAllCartSelected,
    setCartItemAdditional,
    setCartItemQuantity,
    setCartItemSelected,
    writeCart,
} from '@/lib/cart';
import type { Cart, CartAdditional, CartItem } from '@/types';

export interface UseCartResult {
    items: CartItem[];
    cart: Cart;
    isReady: boolean;
    count: number;
    /** Item yang dicentang untuk checkout. */
    selectedItems: CartItem[];
    selectedCount: number;
    setItems: (next: CartItem[] | ((prev: CartItem[]) => CartItem[])) => void;
    addItem: (item: CartItem) => void;
    removeItem: (itemId: string) => void;
    setQuantity: (itemId: string, quantity: number) => void;
    setAdditional: (itemId: string, additional: CartAdditional[]) => void;
    setSelected: (itemId: string, selected: boolean) => void;
    setAllSelected: (selected: boolean) => void;
    clear: () => void;
}

/**
 * Sinkronkan state React dengan keranjang localStorage.
 * Baca hanya setelah mount (aman SSR). Mengikuti event `storage` + custom event.
 */
export function useCart(): UseCartResult {
    const [items, setItemsState] = useState<CartItem[]>([]);
    const [isReady, setIsReady] = useState(false);

    useEffect(() => {
        setItemsState(readCart());
        setIsReady(true);

        const sync = () => setItemsState(readCart());

        const handleStorage = (event: StorageEvent) => {
            if (event.key === null || event.key === CART_STORAGE_KEY) sync();
        };

        window.addEventListener('storage', handleStorage);
        window.addEventListener(CART_UPDATED_EVENT, sync);

        return () => {
            window.removeEventListener('storage', handleStorage);
            window.removeEventListener(CART_UPDATED_EVENT, sync);
        };
    }, []);

    const setItems = useCallback(
        (next: CartItem[] | ((prev: CartItem[]) => CartItem[])) => {
            setItemsState((prev) => {
                const resolved =
                    typeof next === 'function'
                        ? (next as (p: CartItem[]) => CartItem[])(prev)
                        : next;
                writeCart(resolved);
                return resolved;
            });
        },
        [],
    );

    const addItem = useCallback((item: CartItem) => {
        setItemsState((prev) => {
            const next = [...prev, item];
            writeCart(next);
            return next;
        });
    }, []);

    const removeItem = useCallback((itemId: string) => {
        setItemsState((prev) => {
            const next = prev.filter((item) => item.id !== itemId);
            writeCart(next);
            return next;
        });
    }, []);

    const setQuantity = useCallback((itemId: string, quantity: number) => {
        setItemsState((prev) => {
            const safe = Math.max(0, Math.floor(quantity));
            const next = prev
                .map((item) =>
                    item.id === itemId ? { ...item, quantity: safe } : item,
                )
                .filter((item) => item.quantity > 0);
            writeCart(next);
            return next;
        });
    }, []);

    const setAdditional = useCallback(
        (itemId: string, additional: CartAdditional[]) => {
            setItemsState((prev) => {
                const next = prev.map((item) =>
                    item.id === itemId ? { ...item, additional } : item,
                );
                writeCart(next);
                return next;
            });
        },
        [],
    );

    const setSelected = useCallback((itemId: string, selected: boolean) => {
        setItemsState((prev) => {
            const next = prev.map((item) =>
                item.id === itemId ? { ...item, selected } : item,
            );
            writeCart(next);
            return next;
        });
    }, []);

    const setAllSelected = useCallback((selected: boolean) => {
        setItemsState((prev) => {
            const next = prev.map((item) => ({ ...item, selected }));
            writeCart(next);
            return next;
        });
    }, []);

    const clear = useCallback(() => {
        clearCart();
        setItemsState([]);
    }, []);

    const cart = useMemo(() => recalculateCart(items), [items]);
    const selectedItems = useMemo(
        () => items.filter((item) => item.selected),
        [items],
    );
    const selectedCount = useMemo(
        () => selectedItems.reduce((sum, item) => sum + item.quantity, 0),
        [selectedItems],
    );

    return {
        items,
        cart,
        isReady,
        count: cart.itemCount,
        selectedItems,
        selectedCount,
        setItems,
        addItem,
        removeItem,
        setQuantity,
        setAdditional,
        setSelected,
        setAllSelected,
        clear,
    };
}

// Re-export helper untuk dipakai di event handler non-hook (mis. katalog).
export {
    addCartItem,
    clearCart,
    readCart,
    removeCartItem,
    setAllCartSelected,
    setCartItemAdditional,
    setCartItemQuantity,
    setCartItemSelected,
    writeCart,
};
