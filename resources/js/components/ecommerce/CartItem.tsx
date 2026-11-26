import type { CartItem } from '@/types';
import { Button } from '@/components/ui/Button';

export interface CartItemProps {
    item: CartItem;
    onQuantityChange: (itemId: string, delta: number) => void;
    onRemove: (itemId: string) => void;
}

export function CartItem({ item, onQuantityChange, onRemove }: CartItemProps) {
    const itemTotal =
        item.product.price * item.quantity +
        Object.values(item.selectedOptions).reduce((sum, val) => {
            const option = item.product.options?.find((o) =>
                o.values.some((v) => v.label === val),
            );
            return sum + (option?.priceAdjustment ?? 0);
        }, 0);

    return (
        <div className="flex items-center gap-4 border-b border-[#D4C3B3] p-4 last:border-0">
            <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-[#F5E6D3]">
                <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="absolute inset-0 h-full w-full object-cover"
                />
            </div>
            <div className="min-w-0 flex-1">
                <h4 className="truncate font-semibold text-[#1B1B18]">
                    {item.product.name}
                </h4>
                {item.notes && (
                    <p className="mt-1 text-xs text-[#706F6C]">
                        Catatan: {item.notes}
                    </p>
                )}
                <div className="mt-2 flex items-center gap-2 text-sm">
                    <span className="font-medium text-[#8B4513]">
                        Rp {item.product.price.toLocaleString('id-ID')}
                    </span>
                    <div className="flex items-center gap-1">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onQuantityChange(item.id, -1)}
                            className="h-8 w-8 p-0"
                        >
                            −
                        </Button>
                        <span className="w-8 text-center">{item.quantity}</span>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onQuantityChange(item.id, 1)}
                            className="h-8 w-8 p-0"
                        >
                            +
                        </Button>
                    </div>
                    <span className="ml-2 font-medium text-[#1B1B18]">
                        Rp {itemTotal.toLocaleString('id-ID')}
                    </span>
                </div>
            </div>
            <button
                onClick={() => onRemove(item.id)}
                className="rounded-md p-1.5 text-[#706F6C] transition-colors hover:text-[#DC2626]"
                aria-label="Hapus item"
            >
                <span className="sr-only">Hapus item</span>
                <svg
                    className="h-4 w-4"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                    />
                </svg>
            </button>
        </div>
    );
}
