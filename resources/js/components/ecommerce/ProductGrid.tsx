import type { Product } from '@/types';
import { ProductCard } from '@/components/ecommerce/ProductCard';

export interface ProductGridProps {
    products: Product[];
    onAddToCart: (product: Product) => void;
    onCustomize?: (product: Product) => void;
}

export function ProductGrid({
    products,
    onAddToCart,
    onCustomize,
}: ProductGridProps) {
    return (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
                <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={onAddToCart}
                    onCustomize={onCustomize}
                />
            ))}
        </div>
    );
}
