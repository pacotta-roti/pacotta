// src/pages/Katalog.tsx
import { Head, router, usePage } from '@inertiajs/react';
import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProductGrid } from '@/components/ecommerce/ProductGrid';
import {
    CustomizationPanel,
    type CustomOrderPayload,
} from '@/components/ecommerce/CustomizationPanel';
import { useCart } from '@/hooks/useCart';
import { createCartItemId } from '@/lib/cart';
import type { CartAdditional, CartItem } from '@/types';
import type { CatalogProduct } from '@/types/product';

interface KatalogProps {
    products: CatalogProduct[];
    categories: string[];
}

function numericAdditionalId(id: string): number | undefined {
    const parsed = Number(id);
    return Number.isFinite(parsed) ? parsed : undefined;
}

export default function Katalog({ products, categories }: KatalogProps) {
    const { flash } = usePage<{
        flash?: { success?: string | null };
    }>().props;

    const categoryOptions = ['Semua kue', ...categories];
    const [activeCategory, setActiveCategory] = useState<string>('Semua kue');
    const [selectedProduct, setSelectedProduct] =
        useState<CatalogProduct | null>(null);
    const { count: cartCount, addItem } = useCart();
    const [showAllMobile, setShowAllMobile] = useState<boolean>(false);

    const filteredProducts =
        activeCategory === 'Semua kue'
            ? products
            : products.filter((product) => product.category === activeCategory);

    const visibleMobileProducts = showAllMobile
        ? filteredProducts
        : filteredProducts.slice(0, 4);

    const handleSelectProduct = (product: CatalogProduct) => {
        setSelectedProduct(product);

        // Tunggu render selesai sebelum scroll ke panel pada mobile
        if (window.innerWidth < 1024) {
            requestAnimationFrame(() => {
                document
                    .getElementById('panel-kustomisasi')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        }
    };

    const handleAddToCart = (payload: CustomOrderPayload) => {
        // Hanya "additional" (tidak ada topping). Kitchen note -> catatan kue.
        const additional: CartAdditional[] =
            payload.selectedAdditionalItems.map((item) => ({
                id: item.id,
                label: item.label,
                price: item.price,
                additionalId: numericAdditionalId(item.id),
            }));

        const kitchenNote = payload.kitchenNote?.trim();

        const cartItem: CartItem = {
            id: createCartItemId(),
            productId: payload.product.id,
            product: payload.product,
            quantity: payload.quantity,
            selected: true,
            additional,
            selectedOptions: {},
            notes: kitchenNote || undefined,
        };

        // Persist ke localStorage. `referenceFile`/`enableCustomDesign`
        // tidak disimpan; kustomisasi dilanjutkan via WhatsApp admin.
        addItem(cartItem);

        // Setiap klik "Tambahkan ke keranjang" langsung ke halaman keranjang.
        router.visit('/keranjang');
    };

    const isPanelOpen = selectedProduct !== null;

    return (
        <AppLayout cartItemCount={cartCount}>
            <Head title="Katalog & Kustomisasi — pacotta" />

            <div className="mx-auto max-w-[1280px] px-4 pt-5 pb-8 sm:px-6 lg:px-10 lg:py-8">
                {flash?.success && (
                    <div className="mb-5 rounded-2xl bg-[#FDF2F5] px-4 py-3 text-xs leading-relaxed font-medium text-[#D91B5C]">
                        {flash.success}
                    </div>
                )}

                <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
                    {/* Kolom Kiri: Hero + Katalog */}
                    <div className="min-w-0 flex-1">
                        {/* Eyebrow */}
                        <p className="mb-2.5 text-[10px] font-semibold tracking-[0.12em] text-[#D91B5C] uppercase">
                            <span className="lg:hidden">
                                DARI DAPUR, DENGAN CINTA
                            </span>
                            <span className="hidden lg:inline">
                                DIBUAT DENGAN HATI, DINIKMATI PERLAHAN.
                            </span>
                        </p>

                        {/* Hero Section */}
                        <section className="lg:grid lg:grid-cols-12 lg:overflow-hidden lg:rounded-2xl lg:bg-[#FDF2F5]">
                            <div className="lg:col-span-7 lg:flex lg:flex-col lg:justify-between lg:p-9 xl:p-11">
                                <div>
                                    <h1 className="text-[36px] leading-[1.12] font-normal tracking-tight text-[#1E1E1E] sm:text-[42px]">
                                        Sedikit manis,
                                        <br />
                                        banyak cerita.
                                    </h1>

                                    <p className="mt-3 text-sm leading-relaxed text-[#7A7275] lg:mt-4 lg:max-w-[300px]">
                                        <span className="lg:hidden">
                                            Kue artisan untuk momen kecilmu.
                                        </span>
                                        <span className="hidden lg:inline">
                                            Kue artisan untuk merayakan hal-hal
                                            kecil. Pilih favoritmu, beri
                                            sentuhan personal.
                                        </span>
                                    </p>
                                </div>

                                <p className="mt-10 hidden text-[10px] font-medium tracking-[0.08em] text-[#8E8588] uppercase lg:block">
                                    DIPANGGANG SEGAR / DIBUAT SESUAI PESANAN
                                </p>
                            </div>

                            <div className="mt-5 overflow-hidden rounded-2xl bg-[#F4ECEA] lg:col-span-5 lg:mt-0 lg:rounded-none">
                                <img
                                    src="/images/strawberry-shortcake.png"
                                    alt="Kue artisan pacotta"
                                    className="aspect-[16/10] h-full w-full object-cover lg:aspect-auto lg:min-h-[270px]"
                                />
                            </div>
                        </section>

                        {/* Header Katalog */}
                        <section className="mt-8 lg:mt-10">
                            <div className="mb-4 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
                                <h2 className="text-xl font-semibold tracking-tight text-[#1E1E1E]">
                                    Pilihan dari dapur kami
                                </h2>
                                <span className="text-xs text-[#9A9A9A]">
                                    Menu &amp; harga katalog
                                </span>
                            </div>

                            {/* Category Pills */}
                            <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
                                {categoryOptions.map((category) => {
                                    const active = activeCategory === category;
                                    return (
                                        <button
                                            key={category}
                                            type="button"
                                            onClick={() => {
                                                setActiveCategory(category);
                                                setShowAllMobile(false);
                                            }}
                                            className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                                                active
                                                    ? 'bg-[#222222] text-white'
                                                    : 'border border-[#EFEFEF] bg-[#FAFAFA] text-[#787880] hover:border-[#DCDCDC] hover:text-[#1E1E1E]'
                                            }`}
                                        >
                                            {category}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Product Grid Desktop */}
                            <div className="hidden lg:block">
                                {filteredProducts.length > 0 ? (
                                    <ProductGrid
                                        products={filteredProducts}
                                        selectedProductId={selectedProduct?.id}
                                        isPanelOpen={isPanelOpen}
                                        onSelectProduct={handleSelectProduct}
                                    />
                                ) : (
                                    <EmptyCatalogState
                                        onReset={() =>
                                            setActiveCategory('Semua kue')
                                        }
                                    />
                                )}
                            </div>

                            {/* Product Grid Mobile */}
                            <div className="lg:hidden">
                                {visibleMobileProducts.length > 0 ? (
                                    <>
                                        <ProductGrid
                                            products={visibleMobileProducts}
                                            selectedProductId={
                                                selectedProduct?.id
                                            }
                                            isPanelOpen={isPanelOpen}
                                            onSelectProduct={
                                                handleSelectProduct
                                            }
                                        />
                                        {!showAllMobile &&
                                            filteredProducts.length > 4 && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setShowAllMobile(true)
                                                    }
                                                    className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#D91B5C] underline-offset-4 hover:underline"
                                                >
                                                    <span>Lihat semua kue</span>
                                                    <ArrowRight className="h-3.5 w-3.5" />
                                                </button>
                                            )}
                                    </>
                                ) : (
                                    <EmptyCatalogState
                                        onReset={() =>
                                            setActiveCategory('Semua kue')
                                        }
                                    />
                                )}
                            </div>
                        </section>
                    </div>

                    {/* Panel Kustomisasi: Hanya muncul setelah user klik ikon (+) pada produk */}
                    {selectedProduct && (
                        <aside className="w-full shrink-0 lg:sticky lg:top-24 lg:z-20 lg:w-[340px] xl:w-[360px]">
                            <CustomizationPanel
                                key={selectedProduct.id}
                                product={selectedProduct}
                                onAddToCart={handleAddToCart}
                                onClose={() => setSelectedProduct(null)}
                            />
                        </aside>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}

function EmptyCatalogState({ onReset }: { onReset: () => void }) {
    return (
        <div className="rounded-2xl border border-dashed border-[#EAEAEA] py-12 text-center">
            <p className="text-sm font-medium text-[#1E1E1E]">
                Belum ada kue di kategori ini.
            </p>
            <button
                type="button"
                onClick={onReset}
                className="mt-3 rounded-full bg-[#222222] px-4 py-1.5 text-xs font-medium text-white"
            >
                Tampilkan semua kue
            </button>
        </div>
    );
}
