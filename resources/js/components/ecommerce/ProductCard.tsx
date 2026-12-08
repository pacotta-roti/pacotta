// src/components/ecommerce/ProductCard.tsx
import { router, usePage } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { formatRupiah } from '@/lib/format';
import type { Auth } from '@/types';
import type { CatalogProduct } from '@/types/product';

export interface ProductCardProps {
    product: CatalogProduct;
    isSelected?: boolean;
    onSelect: (product: CatalogProduct) => void;
}

export function ProductCard({
    product,
    isSelected = false,
    onSelect,
}: ProductCardProps) {
    const page = usePage<{ auth: Auth }>();

    const handleSelect = () => {
        if (!page.props.auth?.user) {
            router.visit('/login');
            return;
        }

        onSelect(product);
    };

    return (
        <article
            className={`group flex flex-col rounded-2xl border bg-white p-2.5 transition-all duration-200 sm:p-3 ${
                isSelected
                    ? 'border-[#D91B5C]/40 shadow-sm ring-1 ring-[#D91B5C]/25'
                    : 'border-[#F0F0F0] hover:border-[#E2E2E2]'
            }`}
        >
            <div className="relative mb-3 aspect-square overflow-hidden rounded-xl bg-[#F7F4F3] sm:aspect-[4/3]">
                <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                />

                {!product.available && (
                    <span className="absolute top-2 left-2 rounded-full bg-black/70 px-3 py-1 text-[10px] font-medium text-white">
                        Belum tersedia
                    </span>
                )}
            </div>

            <div className="flex flex-1 flex-col px-0.5">
                <h3 className="text-[13px] leading-snug font-semibold text-[#1E1E1E] sm:text-sm">
                    {product.name}
                </h3>

                <p className="order-3 mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#8E8E93] sm:order-2">
                    {product.description}
                </p>

                <div className="order-2 mt-2 flex items-center justify-between sm:order-3 sm:mt-auto">
                    <span className="text-[13px] font-bold text-[#1E1E1E] sm:text-sm">
                        {product.price > 0
                            ? formatRupiah(product.price)
                            : 'Harga belum ditentukan'}
                    </span>

                    <button
                        type="button"
                        disabled={!product.available}
                        aria-label={`Pilih dan kustomisasi ${product.name}`}
                        aria-pressed={isSelected}
                        onClick={handleSelect}
                        className={`flex h-7 w-7 items-center justify-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                            isSelected
                                ? 'border-[#D91B5C] bg-[#D91B5C] text-white'
                                : 'border-[#F6E2E9] bg-[#FFF7FA] text-[#D91B5C] hover:bg-[#D91B5C] hover:text-white'
                        }`}
                    >
                        <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                    </button>
                </div>
            </div>
        </article>
    );
}
