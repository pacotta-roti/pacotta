import type { Product } from '@/types';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';

export interface ProductCardProps {
    product: Product;
    onAddToCart: (product: Product) => void;
    onCustomize?: (product: Product) => void;
}

export function ProductCard({
    product,
    onAddToCart,
    onCustomize,
}: ProductCardProps) {
    return (
        <Card className="flex h-full flex-col border-[#D4C3B3]">
            <div className="relative h-48 overflow-hidden rounded-t-lg bg-[#F5E6D3]">
                <img
                    src={product.image}
                    alt={product.name}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                />
                {product.customizable && (
                    <Badge variant="success" className="absolute top-3 left-3">
                        Dapat Disesuaikan
                    </Badge>
                )}
            </div>
            <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between">
                    <div>
                        <h3 className="font-semibold text-[#1B1B18]">
                            {product.name}
                        </h3>
                        <p className="text-sm text-[#706F6C]">
                            {product.category}
                        </p>
                    </div>
                    <span className="font-bold text-[#8B4513]">
                        Rp {product.price.toLocaleString('id-ID')}
                    </span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-[#706F6C]">
                    {product.description}
                </p>
                <div className="mt-4 flex gap-2">
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={() => onAddToCart(product)}
                        className="flex-1"
                    >
                        Tambah ke Keranjang
                    </Button>
                    {product.customizable && onCustomize && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onCustomize(product)}
                        >
                            Sesuaikan
                        </Button>
                    )}
                </div>
            </div>
        </Card>
    );
}
