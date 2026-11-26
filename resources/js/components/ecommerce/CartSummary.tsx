import type { Cart } from '@/types';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export interface CartSummaryProps {
    cart: Cart;
    onCheckout: () => void;
}

export function CartSummary({ cart, onCheckout }: CartSummaryProps) {
    return (
        <div className="rounded-xl border border-[#D4C3B3] bg-[#FFFFFF] p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold text-[#1B1B18]">Ringkasan</h3>
                <Badge variant="default">{cart.itemCount} item</Badge>
            </div>

            <div className="mb-6 space-y-3">
                <div className="flex justify-between text-sm">
                    <span className="text-[#706F6C]">Subtotal</span>
                    <span className="font-medium text-[#1B1B18]">
                        Rp {cart.subtotal.toLocaleString('id-ID')}
                    </span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-[#706F6C]">Biaya pengiriman</span>
                    <span className="font-medium text-[#1B1B18]">Gratis</span>
                </div>
                <div className="flex justify-between border-t pt-2 text-sm font-bold">
                    <span className="text-[#1B1B18]">Total</span>
                    <span className="text-[#8B4513]">
                        Rp {cart.total.toLocaleString('id-ID')}
                    </span>
                </div>
            </div>

            <Button
                variant="primary"
                onClick={onCheckout}
                className="w-full py-2"
                disabled={cart.itemCount === 0}
            >
                {cart.itemCount === 0
                    ? 'Keranjang kosong'
                    : 'Lanjutkan ke Pemesanan'}
            </Button>
        </div>
    );
}
