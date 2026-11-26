import { Head } from '@inertiajs/react';
import React from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { CartItem } from '@/components/ecommerce/CartItem';
import { CartSummary } from '@/components/ecommerce/CartSummary';
import { dummyCart } from '@/data/dummy';

export default function Keranjang() {
    const [cart, setCart] = React.useState(dummyCart);

    const handleQuantityChange = (itemId: string, delta: number) => {
        setCart((prev) => {
            const newItems = prev.items
                .map((item) => {
                    if (item.id === itemId) {
                        return {
                            ...item,
                            quantity: Math.max(0, item.quantity + delta),
                        };
                    }
                    return item;
                })
                .filter((item) => item.quantity > 0);

            const subtotal = newItems.reduce(
                (sum, item) => sum + item.product.price * item.quantity,
                0,
            );

            return {
                ...prev,
                items: newItems,
                subtotal,
                total: subtotal,
                itemCount: newItems.reduce(
                    (sum, item) => sum + item.quantity,
                    0,
                ),
            };
        });
    };

    const handleRemove = (itemId: string) => {
        setCart((prev) => {
            const newItems = prev.items.filter((item) => item.id !== itemId);
            const subtotal = newItems.reduce(
                (sum, item) => sum + item.product.price * item.quantity,
                0,
            );
            return {
                ...prev,
                items: newItems,
                subtotal,
                total: subtotal,
                itemCount: newItems.reduce(
                    (sum, item) => sum + item.quantity,
                    0,
                ),
            };
        });
    };

    const handleCheckout = () => {
        if (cart.itemCount === 0) return;
        alert('Lanjut ke halaman pemesanan (data dummy)');
    };

    return (
        <AppLayout>
            <Head title="Keranjang Belanja" />
            <div className="space-y-8">
                <div className="flex flex-col gap-8 sm:flex-row">
                    <div className="flex-1 lg:w-3/4">
                        <h1 className="mb-2 text-3xl font-bold text-[#1B1B18]">
                            Keranjang Belanja
                        </h1>
                        <p className="text-[#706F6C]">
                            Periksa pesanan Anda sebelum melanjutkan ke
                            pembayaran.
                        </p>

                        {cart.items.length > 0 ? (
                            <div className="mt-6 space-y-0">
                                {cart.items.map((item) => (
                                    <CartItem
                                        key={item.id}
                                        item={item}
                                        onQuantityChange={handleQuantityChange}
                                        onRemove={handleRemove}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="mt-12 text-center">
                                <div className="flex flex-col items-center gap-3">
                                    <svg
                                        className="h-16 w-16 text-[#D4C3B3]"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={1}
                                            d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 8a2 2 0 100 4 2 2 0 000-4z"
                                        />
                                    </svg>
                                    <h3 className="text-xl font-semibold text-[#1B1B18]">
                                        Keranjang kosong
                                    </h3>
                                    <p className="text-[#706F6C]">
                                        Belum ada item di keranjang Anda.
                                    </p>
                                    <button
                                        onClick={() => {
                                            window.location.href = '/';
                                        }}
                                        className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#8B4513] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A0522D]"
                                    >
                                        Lihat Katalog
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="lg:w-1/4">
                        <CartSummary cart={cart} onCheckout={handleCheckout} />
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
