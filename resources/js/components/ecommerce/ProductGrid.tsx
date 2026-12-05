// src/components/ecommerce/ProductGrid.tsx
import type { CatalogProduct } from "@/types/product";
import { ProductCard } from "@/components/ecommerce/ProductCard";

export interface ProductGridProps {
    products: CatalogProduct[];
    selectedProductId?: string | null;
    isPanelOpen?: boolean;
    onSelectProduct: (product: CatalogProduct) => void;
}

export function ProductGrid({
    products,
    selectedProductId,
    isPanelOpen = false,
    onSelectProduct,
}: ProductGridProps) {
    return (
        <div
            className={`grid grid-cols-2 gap-3.5 sm:gap-5 ${
                isPanelOpen ? "xl:grid-cols-3" : "md:grid-cols-3 xl:grid-cols-4"
            }`}
        >
            {products.map((product) => (
                <ProductCard
                    key={product.id}
                    product={product}
                    isSelected={selectedProductId === product.id}
                    onSelect={onSelectProduct}
                />
            ))}
        </div>
    );
}
