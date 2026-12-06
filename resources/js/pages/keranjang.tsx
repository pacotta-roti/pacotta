// src/pages/Keranjang.tsx
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { CartItem } from '@/components/ecommerce/CartItem';
import { CartSummary } from '@/components/ecommerce/CartSummary';
import { Checkbox } from '@/components/ui/Checkbox';
import { dummyCart } from '@/data/dummy';
import type { Cart, CartItem as CartItemType, CartAdditional } from '@/types';

function recalculateCart(items: CartItemType[]): Cart {
    const subtotal = items.reduce((sum, item) => {
        const additionalCost = item.additional.reduce(
            (aSum, a) => aSum + a.price,
            0,
        );
        return sum + (item.product.price + additionalCost) * item.quantity;
    }, 0);

    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

    return {
        items,
        subtotal,
        total: subtotal,
        itemCount,
    };
}

export default function Keranjang() {
    const [cart, setCart] = useState<Cart>(dummyCart);

    const selectedItems = useMemo(
        () => cart.items.filter((item) => item.selected),
        [cart.items],
    );

    const allSelected =
        cart.items.length > 0 && selectedItems.length === cart.items.length;
    const someSelected =
        selectedItems.length > 0 && selectedItems.length < cart.items.length;

    const selectedCakeCount = useMemo(
        () => selectedItems.reduce((sum, item) => sum + item.quantity, 0),
        [selectedItems],
    );

    const selectedBaseSubtotal = useMemo(
        () =>
            selectedItems.reduce(
                (sum, item) => sum + item.product.price * item.quantity,
                0,
            ),
        [selectedItems],
    );

    const selectedAdditionalSubtotal = useMemo(
        () =>
            selectedItems.reduce((sum, item) => {
                const perCake = item.additional.reduce(
                    (aSum, a) => aSum + a.price,
                    0,
                );
                return sum + perCake * item.quantity;
            }, 0),
        [selectedItems],
    );

    const handleToggleSelectAll = () => {
        const shouldSelectAll = !allSelected;
        setCart((prev) => ({
            ...prev,
            items: prev.items.map((item) => ({
                ...item,
                selected: shouldSelectAll,
            })),
        }));
    };

    const handleToggleItem = (itemId: string) => {
        setCart((prev) => ({
            ...prev,
            items: prev.items.map((item) =>
                item.id === itemId
                    ? { ...item, selected: !item.selected }
                    : item,
            ),
        }));
    };

    const handleQuantityChange = (itemId: string, delta: number) => {
        setCart((prev) => {
            const nextItems = prev.items
                .map((item) =>
                    item.id === itemId
                        ? {
                              ...item,
                              quantity: Math.max(0, item.quantity + delta),
                          }
                        : item,
                )
                .filter((item) => item.quantity > 0);
            return recalculateCart(nextItems);
        });
    };

    const handleAdditionalChange = (
        itemId: string,
        additional: CartAdditional[],
    ) => {
        setCart((prev) => {
            const nextItems = prev.items.map((item) =>
                item.id === itemId ? { ...item, additional } : item,
            );
            return recalculateCart(nextItems);
        });
    };

    const handleRemove = (itemId: string) => {
        setCart((prev) => {
            const nextItems = prev.items.filter((item) => item.id !== itemId);
            return recalculateCart(nextItems);
        });
    };

    const handleCheckout = () => {
        if (selectedCakeCount === 0) return;
        sessionStorage.setItem(
            'pacotta_checkout_cart',
            JSON.stringify(selectedItems),
        );
        router.visit('/pemesanan', {
            preserveScroll: true,
        });
    };

    return (
        <AppLayout cartItemCount={cart.itemCount} mobileBackHref="/" hideFooter>
            <Head title="Keranjang Belanja — pacotta" />

            <div className="mx-auto max-w-[1280px] px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:py-8">
                {/* Back Link (Desktop) */}
                <Link
                    href="/"
                    className="mb-4 hidden items-center gap-1.5 text-xs font-medium text-[#7A7275] transition-colors hover:text-[#D91B5C] md:inline-flex"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Tambah kue lainnya</span>
                </Link>

                {/* Eyebrow (Mobile) */}
                <p className="mb-2 text-[10px] font-bold tracking-[0.12em] text-[#D91B5C] uppercase md:hidden">
                    KERANJANG PESANAN
                </p>

                {/* Page Header */}
                <header className="mb-7 lg:mb-8">
                    <h1 className="text-[36px] leading-[1.12] font-normal tracking-tight text-[#1E1E1E] sm:text-[42px]">
                        Keranjang untuk
                        <br />
                        momen manismu.
                    </h1>
                    <p className="mt-3 text-sm text-[#7A7275]">
                        <span className="md:hidden">
                            Atur setiap kue, lalu checkout semua pilihanmu
                            sekaligus.
                        </span>
                        <span className="hidden md:inline">
                            Atur tiap kue, lalu centang kue yang ingin kamu
                            checkout.
                        </span>
                    </p>
                </header>

                {/* Main 2-Column Layout */}
                <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
                    {/* Kolom Kiri: Pilih Semua + Daftar Item / Empty State */}
                    <div className="min-w-0 flex-1 space-y-4">
                        {/* Bar Pilih Semua */}
                        <div className="rounded-2xl border border-[#F9E3EB] bg-white px-5 py-4 sm:px-6">
                            <div className="flex items-center justify-between gap-4">
                                <Checkbox
                                    id="select-all-cart"
                                    checked={allSelected}
                                    indeterminate={someSelected}
                                    disabled={cart.items.length === 0}
                                    onChange={handleToggleSelectAll}
                                    label="Pilih semua"
                                />
                                <span className="text-xs text-[#7A7275]">
                                    {selectedItems.length} dari{' '}
                                    {cart.items.length} item dipilih
                                </span>
                            </div>
                            <p className="mt-2.5 text-xs text-[#8A8A8E]">
                                Kue yang tidak dicentang tetap tersimpan di
                                keranjang.
                            </p>
                        </div>

                        {/* Daftar Item atau Empty State */}
                        {cart.items.length > 0 ? (
                            <div className="space-y-4">
                                {cart.items.map((item) => (
                                    <CartItem
                                        key={item.id}
                                        item={item}
                                        onToggleSelect={handleToggleItem}
                                        onQuantityChange={handleQuantityChange}
                                        onAdditionalChange={
                                            handleAdditionalChange
                                        }
                                        onRemove={handleRemove}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="rounded-2xl border border-[#F9E3EB] bg-white px-6 py-7">
                                <h2 className="text-base font-semibold text-[#1E1E1E]">
                                    Keranjangmu masih kosong.
                                </h2>
                                <p className="mt-1.5 text-xs text-[#7A7275]">
                                    Pilih kue dan atur additional untuk mulai
                                    memesan.
                                </p>
                                <Link
                                    href="/"
                                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#7A7275] transition-colors hover:text-[#D91B5C]"
                                >
                                    <span>Pilih kue</span>
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>
                        )}
                    </div>

                    {/* Kolom Kanan: Ringkasan Pesanan */}
                    <aside className="w-full shrink-0 lg:w-[360px] xl:w-[390px]">
                        <CartSummary
                            selectedCakeCount={selectedCakeCount}
                            selectedBaseSubtotal={selectedBaseSubtotal}
                            selectedAdditionalSubtotal={
                                selectedAdditionalSubtotal
                            }
                            onCheckout={handleCheckout}
                        />
                    </aside>
                </div>

                {/* Footnote Bawah (Desktop) */}
                <p className="mt-10 hidden text-xs text-[#8A8A8E] lg:block">
                    Pilihan additional tersimpan per item. Kue yang sama dengan
                    additional berbeda tetap menjadi item terpisah.
                </p>
            </div>
        </AppLayout>
    );
}
