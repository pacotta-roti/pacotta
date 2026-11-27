// src/components/ecommerce/ProductCard.tsx
import { Plus } from "lucide-react";
import { formatRupiah, type CatalogProduct } from "@/data/dummy";

export interface ProductCardProps {
    product: CatalogProduct;
    isSelected?: boolean;
    onSelect: (product: CatalogProduct) => void;
    onQuickAdd?: (product: CatalogProduct) => void;
}

export function ProductCard({
    product,
    isSelected = false,
    onSelect,
    onQuickAdd,
}: ProductCardProps) {
    return (
        <article
            onClick={() => onSelect(product)}
            className={`group flex cursor-pointer flex-col rounded-2xl border bg-white p-2.5 transition-all duration-200 sm:p-3 ${
                isSelected
                    ? "border-[#D91B5C]/40 ring-1 ring-[#D91B5C]/25 shadow-sm"
                    : "border-[#F0F0F0] hover:border-[#E2E2E2] hover:shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
            }`}
        >
            {/* Image */}
            <div className="relative mb-3 aspect-square overflow-hidden rounded-xl bg-[#F7F4F3] sm:aspect-[4/3]">
                <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
            </div>

            {/* Content */}
            <div className="flex flex-1 flex-col px-0.5">
                <h3 className="text-[13px] font-semibold leading-snug text-[#1E1E1E] sm:text-sm">
                    {product.name}
                </h3>

                {/* Deskripsi: di bawah harga saat mobile (order-3), di atas harga saat desktop (sm:order-2) */}
                <p className="order-3 mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#8E8E93] sm:order-2 sm:mt-1 sm:mb-4">
                    {product.description}
                </p>

                {/* Baris Harga & Tombol Plus: di atas deskripsi saat mobile (order-2), paling bawah saat desktop (sm:order-3) */}
                <div className="order-2 mt-2 flex items-center justify-between sm:order-3 sm:mt-auto">
                    <span className="text-[13px] font-bold text-[#1E1E1E] sm:text-sm">
                        {formatRupiah(product.price)}
                    </span>

                    <button
                        type="button"
                        aria-label={`Pilih dan kustomisasi ${product.name}`}
                        onClick={(e) => {
                            e.stopPropagation();
                            onSelect(product);
                            onQuickAdd?.(product);
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-[#F6E2E9] bg-[#FFF7FA] text-[#D91B5C] transition-colors hover:border-[#D91B5C] hover:bg-[#D91B5C] hover:text-white"
                    >
                        <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                    </button>
                </div>
            </div>
        </article>
    );
}
