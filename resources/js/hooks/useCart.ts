// Keranjang server-backed per `user_id`; tidak memakai localStorage.
import { router, usePage } from '@inertiajs/react';
import { useCallback, useMemo } from 'react';
import { recalculateCart } from '@/lib/cart';
import type { Cart, CartAdditional, CartItem } from '@/types';

export interface AddCartItemPayload {
    productId: string;
    quantity: number;
    additionalIds: number[];
    notes?: string;
    selected?: boolean;
    customDesign?: boolean;
    referenceFile?: File | null;
    /** Satu key per niat submit; dipakai ulang saat retry agar idempoten. */
    idempotencyKey?: string;
}

function firstErrorMessage(
    errors: Record<string, string | string[]>,
): string | null {
    for (const value of Object.values(errors)) {
        if (typeof value === 'string' && value) return value;
        if (Array.isArray(value) && typeof value[0] === 'string') {
            return value[0];
        }
    }

    return null;
}

export interface UseCartResult {
    items: CartItem[];
    cart: Cart;
    isReady: boolean;
    count: number;
    /** Item yang dicentang untuk checkout. */
    selectedItems: CartItem[];
    selectedCount: number;
    addItem: (item: AddCartItemPayload) => Promise<void>;
    removeItem: (itemId: string) => void;
    setQuantity: (itemId: string, quantity: number) => void;
    setAdditional: (itemId: string, additional: CartAdditional[]) => void;
    setReference: (itemId: string, referenceFile: File) => void;
    clearReference: (itemId: string) => void;
    setSelected: (itemId: string, selected: boolean) => void;
    setAllSelected: (selected: boolean) => void;
    clear: () => void;
}

const PRESERVE_SCROLL = { preserveScroll: true };

function itemUrl(itemId: string): string {
    return `/keranjang/items/${encodeURIComponent(itemId)}`;
}

function referenceUrl(itemId: string): string {
    return `${itemUrl(itemId)}/reference`;
}

function additionalIds(additional: CartAdditional[]): number[] {
    const ids = additional
        .map((item) => item.additionalId ?? Number(item.id))
        .filter((id): id is number => Number.isInteger(id) && id > 0);

    return Array.from(new Set(ids));
}

/**
 * Sinkronkan state React dengan keranjang database.
 * Shared Inertia `cartItems` diisi `CartService` backend.
 */
export function useCart(): UseCartResult {
    const page = usePage<{ cartItems?: CartItem[] }>();
    const items = page.props.cartItems ?? [];

    const addItem = useCallback((item: AddCartItemPayload): Promise<void> => {
        return new Promise<void>((resolve, reject) => {
            try {
                router.post(
                    '/keranjang/items',
                    {
                        menu_id: Number(item.productId),
                        jumlah: item.quantity,
                        additional_ids: item.additionalIds,
                        catatan_item: item.notes ?? null,
                        dicentang: item.selected ?? true,
                        custom_design: item.customDesign ?? false,
                        idempotency_key: item.idempotencyKey,
                        ...(item.customDesign && item.referenceFile
                            ? { reference_file: item.referenceFile }
                            : {}),
                    },
                    {
                        ...PRESERVE_SCROLL,
                        forceFormData: true,
                        onSuccess: () => resolve(),
                        onError: (errors) =>
                            reject(
                                new Error(
                                    firstErrorMessage(errors) ??
                                        'Item keranjang tidak dapat disimpan.',
                                ),
                            ),
                        onHttpException: () =>
                            reject(
                                new Error('Server gagal menyimpan keranjang.'),
                            ),
                        onNetworkError: () =>
                            reject(
                                new Error(
                                    'Koneksi gagal saat menyimpan keranjang.',
                                ),
                            ),
                        onCancel: () =>
                            reject(
                                new Error('Penyimpanan keranjang dibatalkan.'),
                            ),
                    },
                );
            } catch (error) {
                reject(error);
            }
        });
    }, []);

    const removeItem = useCallback((itemId: string): void => {
        router.delete(itemUrl(itemId), PRESERVE_SCROLL);
    }, []);

    const setQuantity = useCallback(
        (itemId: string, quantity: number): void => {
            if (!Number.isFinite(quantity)) return;

            const safe = Math.max(0, Math.floor(quantity));

            if (safe === 0) {
                router.delete(itemUrl(itemId), PRESERVE_SCROLL);
                return;
            }

            router.patch(itemUrl(itemId), { jumlah: safe }, PRESERVE_SCROLL);
        },
        [],
    );

    const setAdditional = useCallback(
        (itemId: string, additional: CartAdditional[]): void => {
            router.patch(
                itemUrl(itemId),
                { additional_ids: additionalIds(additional) },
                PRESERVE_SCROLL,
            );
        },
        [],
    );

    const setReference = useCallback(
        (itemId: string, referenceFile: File): void => {
            router.post(
                referenceUrl(itemId),
                { reference_file: referenceFile },
                {
                    ...PRESERVE_SCROLL,
                    forceFormData: true,
                },
            );
        },
        [],
    );

    const clearReference = useCallback((itemId: string): void => {
        router.delete(referenceUrl(itemId), PRESERVE_SCROLL);
    }, []);

    const setSelected = useCallback(
        (itemId: string, selected: boolean): void => {
            router.patch(
                itemUrl(itemId),
                { dicentang: selected },
                PRESERVE_SCROLL,
            );
        },
        [],
    );

    const setAllSelected = useCallback((selected: boolean): void => {
        router.patch(
            '/keranjang/selected-all',
            { dicentang: selected },
            PRESERVE_SCROLL,
        );
    }, []);

    const clear = useCallback((): void => {
        router.delete('/keranjang/items', PRESERVE_SCROLL);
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
        isReady: true,
        count: cart.itemCount,
        selectedItems,
        selectedCount,
        addItem,
        removeItem,
        setQuantity,
        setAdditional,
        setReference,
        clearReference,
        setSelected,
        setAllSelected,
        clear,
    };
}
