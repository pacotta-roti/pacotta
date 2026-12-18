// src/pages/Katalog.tsx
import { Head, router, usePage } from '@inertiajs/react';
import React, { useRef, useState } from 'react';
import { ArrowRight, CirclePlay, Sparkles } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProductGrid } from '@/components/ecommerce/ProductGrid';
import {
    CustomizationPanel,
    type CustomOrderPayload,
} from '@/components/ecommerce/CustomizationPanel';
import { OrderingTutorialModal } from '@/components/popups/OrderingTutorialModal';
import { useCart } from '@/hooks/useCart';
import type { Auth } from '@/types';
import type { CatalogProduct } from '@/types/product';

interface KatalogProps {
    products: CatalogProduct[];
    categories: string[];
}

function newIdempotencyKey(): string {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
        return crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function Katalog({ products, categories }: KatalogProps) {
    const { flash, auth } = usePage<{
        auth: Auth;
        flash?: { success?: string | null };
    }>().props;

    const categoryOptions = ['Semua kue', ...categories];
    const [activeCategory, setActiveCategory] = useState<string>('Semua kue');
    const [selectedProduct, setSelectedProduct] =
        useState<CatalogProduct | null>(null);
    const { count: cartCount, addItem } = useCart();
    const [showAllMobile, setShowAllMobile] = useState<boolean>(false);
    const [isAddingToCart, setIsAddingToCart] = useState(false);
    const [addToCartError, setAddToCartError] = useState<string | null>(null);
    const [tutorialOpen, setTutorialOpen] = useState(false);
    const submissionRef = useRef<{ signature: string; key: string } | null>(
        null,
    );

    const filteredProducts =
        activeCategory === 'Semua kue'
            ? products
            : products.filter((product) => product.category === activeCategory);

    const visibleMobileProducts = showAllMobile
        ? filteredProducts
        : filteredProducts.slice(0, 4);

    const handleSelectProduct = (product: CatalogProduct) => {
        setSelectedProduct(product);
        setAddToCartError(null);

        // Tunggu render selesai sebelum scroll ke panel pada mobile
        if (window.innerWidth < 1024) {
            requestAnimationFrame(() => {
                document
                    .getElementById('panel-kustomisasi')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        }
    };

    const handleAddToCart = async (payload: CustomOrderPayload) => {
        if (!auth?.user) {
            router.visit('/login');
            return;
        }

        // Hanya "additional" (tidak ada topping). Kitchen note -> catatan kue.
        const selectedAdditionalIds = payload.selectedAdditionalItems
            .map((item) => Number(item.id))
            .filter((id): id is number => Number.isInteger(id) && id > 0);

        const kitchenNote = payload.kitchenNote?.trim();
        const referenceFile =
            payload.enableCustomDesign && payload.referenceFile
                ? payload.referenceFile
                : null;

        // Key yang sama dipakai ulang saat retry. Key baru hanya dibuat bila
        // isi niat submit berubah, sehingga request ganda tetap idempoten.
        const signature = JSON.stringify({
            productId: payload.product.id,
            quantity: payload.quantity,
            additionalIds: selectedAdditionalIds,
            notes: kitchenNote ?? '',
            customDesign: payload.enableCustomDesign,
            referenceFile: referenceFile
                ? {
                      name: referenceFile.name,
                      size: referenceFile.size,
                      lastModified: referenceFile.lastModified,
                  }
                : null,
        });

        if (submissionRef.current?.signature !== signature) {
            submissionRef.current = {
                signature,
                key: newIdempotencyKey(),
            };
        }

        setIsAddingToCart(true);
        setAddToCartError(null);

        try {
            await addItem({
                productId: payload.product.id,
                quantity: payload.quantity,
                additionalIds: Array.from(new Set(selectedAdditionalIds)),
                notes: kitchenNote || undefined,
                selected: true,
                customDesign: payload.enableCustomDesign,
                referenceFile,
                idempotencyKey: submissionRef.current.key,
            });
        } catch (error) {
            // Tetap di panel kustomisasi; jangan arahkan bila POST gagal.
            setAddToCartError(
                error instanceof Error
                    ? error.message
                    : 'Keranjang gagal disimpan. Coba lagi.',
            );
            return;
        } finally {
            setIsAddingToCart(false);
        }

        // POST sukses + keranjang di DB baru diarahkan ke halaman keranjang.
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
                        {/* Hero Section */}
                        <section className="relative overflow-hidden rounded-3xl bg-[#FDF2F5] lg:grid lg:grid-cols-12">
                            {/* Ornamen lembut agar hero terasa lebih hidup. */}
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -top-24 -left-16 h-56 w-56 rounded-full bg-[#F8DCE5]/70 blur-3xl"
                            />
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -right-16 -bottom-20 h-64 w-64 rounded-full bg-[#F3C9D8]/55 blur-3xl"
                            />

                            <div className="relative z-10 flex flex-col justify-between p-6 sm:p-8 lg:col-span-7 lg:p-10 xl:p-12">
                                <div>
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3 py-1 text-[9px] font-semibold tracking-[0.12em] text-[#D91B5C] uppercase ring-1 ring-white/80 backdrop-blur">
                                        <Sparkles className="h-3 w-3" />
                                        <span className="lg:hidden">
                                            Dari dapur, dengan cinta
                                        </span>
                                        <span className="hidden lg:inline">
                                            Dibuat dengan hati, dinikmati
                                            perlahan
                                        </span>
                                    </span>

                                    <h1 className="mt-4 text-[38px] leading-[1.05] font-normal tracking-tight text-[#1E1E1E] sm:text-[48px] lg:text-[52px] xl:text-[58px]">
                                        Sedikit manis,
                                        <br />
                                        banyak cerita.
                                    </h1>

                                    <p className="mt-4 text-sm leading-relaxed text-[#7A7275] lg:max-w-[360px]">
                                        <span className="lg:hidden">
                                            Kue artisan untuk momen kecilmu.
                                        </span>
                                        <span className="hidden lg:inline">
                                            Kue artisan untuk merayakan hal-hal
                                            kecil. Pilih favoritmu, beri
                                            sentuhan personal, lalu biarkan kami
                                            memanggangnya segar untukmu.
                                        </span>
                                    </p>

                                    <div className="mt-6 flex flex-wrap items-center gap-3">
                                        <a
                                            href="#katalog"
                                            className="inline-flex items-center gap-2 rounded-full bg-[#D91B5C] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(217,27,92,0.18)] transition-all hover:bg-[#BE164F] active:scale-[0.99]"
                                        >
                                            Jelajahi katalog
                                            <ArrowRight className="h-3.5 w-3.5" />
                                        </a>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setTutorialOpen(true)
                                            }
                                            aria-haspopup="dialog"
                                            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#F2D1DC] bg-white/75 px-5 py-2.5 text-xs font-semibold text-[#D91B5C] transition-all hover:border-[#D91B5C] hover:bg-[#FDF2F5] active:scale-[0.99]"
                                        >
                                            <CirclePlay
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                            />
                                            Tutorial pesan kue
                                        </button>
                                        <span className="inline-flex items-center gap-1.5 text-[10px] font-medium tracking-[0.06em] text-[#8E8588] uppercase">
                                            <span className="h-1.5 w-1.5 rounded-full bg-[#D91B5C]" />
                                            Dipanggang segar
                                        </span>
                                    </div>
                                </div>

                                <p className="mt-8 hidden text-[10px] font-medium tracking-[0.08em] text-[#8E8588] uppercase lg:block">
                                    DIPANGGANG SEGAR / DIBUAT SESUAI PESANAN
                                </p>
                            </div>

                            <div className="relative mt-1 overflow-hidden rounded-2xl bg-[#F4ECEA] lg:col-span-5 lg:mt-0 lg:rounded-none">
                                <img
                                    src="/images/strawberry-shortcake.png"
                                    alt="Kue artisan pacotta"
                                    className="aspect-[16/10] h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03] lg:aspect-auto lg:min-h-[340px]"
                                />

                                <div className="absolute bottom-4 left-4 rounded-2xl bg-white/90 px-4 py-3 shadow-[0_10px_30px_rgba(30,30,30,0.12)] backdrop-blur">
                                    <p className="text-[11px] font-semibold text-[#1E1E1E]">
                                        Dibuat sesuai pesanan
                                    </p>
                                    <p className="mt-0.5 text-[10px] text-[#7A7275]">
                                        Segar setiap hari, tanpa stok lama.
                                    </p>
                                </div>
                            </div>
                        </section>

                        {/* Header Katalog */}
                        <section
                            id="katalog"
                            className="mt-8 scroll-mt-24 lg:mt-10"
                        >
                            <div className="mb-4">
                                <h2 className="text-xl font-semibold tracking-tight text-[#1E1E1E]">
                                    Pilihan dari dapur kami
                                </h2>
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
                                isSubmitting={isAddingToCart}
                                submitError={addToCartError}
                            />
                        </aside>
                    )}
                </div>
            </div>

            <OrderingTutorialModal
                isOpen={tutorialOpen}
                onClose={() => setTutorialOpen(false)}
            />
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
