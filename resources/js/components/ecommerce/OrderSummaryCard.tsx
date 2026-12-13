// src/components/ecommerce/OrderSummaryCard.tsx
import { ArrowRight } from 'lucide-react';
import { CustomCharacterPriceNote } from '@/components/ecommerce/CustomCharacterPriceNote';
import { formatRupiah } from '@/data/dummy';
import type { CartItem } from '@/types';

export interface OrderSummaryCardProps {
    items: CartItem[];
    deliveryType: 'delivery' | 'pick_up';
    formId: string;
    isSubmitting?: boolean;
}

export function OrderSummaryCard({
    items,
    formId,
    isSubmitting = false,
}: OrderSummaryCardProps) {
    const baseSubtotal = items.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0,
    );

    const additionalSubtotal = items.reduce((sum, item) => {
        const perCakeAdditional = item.additional.reduce(
            (aSum, a) => aSum + a.price,
            0,
        );
        return sum + perCakeAdditional * item.quantity;
    }, 0);

    const grandSubtotal = baseSubtotal + additionalSubtotal;
    const isEmpty = items.length === 0;
    const hasCustomCharacter = items.some(
        (item) => item.customReference != null || item.customDesign === true,
    );

    return (
        <div className="lg:sticky lg:top-24">
            {/* Blush Summary Card */}
            <div className="flex flex-col rounded-3xl bg-[#FDF2F5] p-6 sm:p-7">
                {/* Header Desktop */}
                <div className="hidden lg:block">
                    <h2 className="text-[26px] leading-[1.18] font-normal tracking-tight text-[#1E1E1E]">
                        Pesanan kecil,
                        <br />
                        kebahagiaan besar.
                    </h2>
                    <p className="mt-2 text-xs text-[#7A7275]">
                        Geser daftar untuk melihat item lainnya
                    </p>
                </div>

                {/* Header Mobile */}
                <div className="lg:hidden">
                    <h2 className="text-xl font-semibold tracking-tight text-[#1E1E1E]">
                        Ringkasan pesanan
                    </h2>
                    <p className="mt-1 text-xs text-[#7A7275]">
                        Geser daftar untuk melihat item lainnya
                    </p>
                </div>

                {/* Daftar Item Scrollable */}
                <div className="mt-5 max-h-[250px] [scrollbar-width:thin] [scrollbar-color:#EBCBD6_transparent] space-y-4 overflow-y-auto pr-1">
                    {items.length > 0 ? (
                        items.map((item) => {
                            const additionalPerCake = item.additional.reduce(
                                (sum, a) => sum + a.price,
                                0,
                            );
                            const itemSubtotal =
                                (item.product.price + additionalPerCake) *
                                item.quantity;
                            const additionalLabel = item.additional
                                .map((a) => a.label)
                                .join(', ');

                            return (
                                <div
                                    key={item.id}
                                    className="flex items-start gap-3.5 rounded-2xl bg-white/65 p-3"
                                >
                                    {/* Thumbnail + Jumlah */}
                                    <div className="flex w-14 shrink-0 flex-col items-center">
                                        <div className="h-14 w-14 overflow-hidden rounded-xl bg-[#F4ECEA]">
                                            <img
                                                src={item.product.image}
                                                alt={item.product.name}
                                                className="h-full w-full object-cover"
                                            />
                                        </div>
                                        <span className="mt-1.5 text-[11px] text-[#7A7275]">
                                            Jumlah{' '}
                                            <strong className="font-semibold text-[#1E1E1E]">
                                                {item.quantity}
                                            </strong>
                                        </span>
                                    </div>

                                    {/* Nama Kue & Additional */}
                                    <div className="min-w-0 flex-1 pt-0.5">
                                        <p className="text-[11px] text-[#8A7D81]">
                                            Nama Kue
                                        </p>
                                        <p className="truncate text-sm font-semibold text-[#1E1E1E]">
                                            {item.product.name}
                                        </p>
                                        {additionalLabel && (
                                            <p className="mt-0.5 line-clamp-1 text-[11px] text-[#7A7275]">
                                                + {additionalLabel}
                                            </p>
                                        )}
                                    </div>

                                    {/* Subtotal Item */}
                                    <div className="shrink-0 pt-0.5 text-right">
                                        <p className="text-[11px] text-[#8A7D81]">
                                            Subtotal
                                        </p>
                                        <p className="text-sm font-semibold text-[#1E1E1E]">
                                            {formatRupiah(itemSubtotal)}
                                        </p>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="rounded-2xl border border-dashed border-[#EBCBD6] py-8 text-center text-xs text-[#8A7D81]">
                            Belum ada kue di keranjang.
                        </div>
                    )}
                </div>

                {/* Rincian Biaya */}
                <div className="mt-6 space-y-3 border-t border-[#F3DCE4] pt-5">
                    <div className="flex items-baseline justify-between text-sm lg:text-xs">
                        <span className="text-[#7A7275]">
                            Subtotal seluruh kue
                        </span>
                        <span className="font-semibold text-[#1E1E1E] lg:font-medium">
                            {formatRupiah(baseSubtotal)}
                        </span>
                    </div>

                    <div className="flex items-baseline justify-between text-sm lg:text-xs">
                        <span className="text-[#7A7275]">Additional</span>
                        <span className="font-semibold text-[#1E1E1E] lg:font-medium">
                            {formatRupiah(additionalSubtotal)}
                        </span>
                    </div>

                    {hasCustomCharacter && <CustomCharacterPriceNote />}

                    {/* Baris Total sementara (Mobile) */}
                    <div className="flex items-baseline justify-between pt-1 text-sm lg:hidden">
                        <span className="text-[#7A7275]">Total sementara</span>
                        <span className="font-semibold text-[#1E1E1E]">
                            {formatRupiah(grandSubtotal)}
                        </span>
                    </div>

                    {/* Ongkir */}
                    <div className="flex items-baseline justify-between border-t border-[#F3DCE4] pt-4 text-sm lg:border-t-0 lg:pt-0 lg:text-xs">
                        <span className="text-[#7A7275]">Ongkir</span>
                        <span className="text-xs text-[#7A7275]">
                            Menunggu admin
                        </span>
                    </div>
                </div>

                {/* Subtotal Sementara (Desktop) */}
                <div className="mt-4 hidden items-baseline justify-between border-t border-[#F3DCE4] pt-4 lg:flex">
                    <span className="text-xs font-semibold text-[#1E1E1E]">
                        Subtotal sementara
                    </span>
                    <span className="text-xl font-bold tracking-tight text-[#1E1E1E]">
                        {formatRupiah(grandSubtotal)}
                    </span>
                </div>

                <p className="mt-4 text-[11px] leading-relaxed text-[#8A7D81] lg:mt-3">
                    <span className="lg:hidden">
                        Total akhir dikonfirmasi setelah review.
                    </span>
                    <span className="hidden lg:inline">
                        Belum termasuk ongkir. Total akhir akan dikonfirmasi
                        setelah pesanan ditinjau.
                    </span>
                </p>

                {/* CTA Button Desktop */}
                <button
                    type="submit"
                    form={formId}
                    disabled={isEmpty || isSubmitting}
                    className={`mt-6 hidden w-full items-center justify-between rounded-2xl px-5 py-3.5 text-xs font-semibold transition-all lg:flex ${
                        isEmpty || isSubmitting
                            ? 'cursor-not-allowed bg-[#E5DFDF] text-[#7A7275]'
                            : 'cursor-pointer bg-[#D91B5C] text-white shadow-sm hover:bg-[#BE164F] active:scale-[0.99]'
                    }`}
                >
                    <span>
                        {isSubmitting ? 'Mengirim...' : 'Konfirmasi Pesanan'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                </button>
            </div>

            {/* Area CTA Mobile (di luar kartu blush) */}
            <div className="mt-6 lg:hidden">
                <p className="text-xs leading-relaxed text-[#7A7275]">
                    Pembayaran belum diperlukan. Pesanan akan dikirim ke admin
                    untuk ditinjau.
                </p>

                <button
                    type="submit"
                    form={formId}
                    disabled={isEmpty || isSubmitting}
                    className={`mt-4 flex w-full items-center justify-between rounded-2xl px-5 py-4 text-sm font-semibold transition-all ${
                        isEmpty || isSubmitting
                            ? 'cursor-not-allowed bg-[#E5DFDF] text-[#7A7275]'
                            : 'cursor-pointer bg-[#D91B5C] text-white shadow-sm hover:bg-[#BE164F] active:scale-[0.99]'
                    }`}
                >
                    <span>
                        {isSubmitting ? 'Mengirim...' : 'Konfirmasi Pesanan'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                </button>

                <p className="mt-3 text-[11px] text-[#8A8A8E]">
                    02 / 03 · Selanjutnya: pantau pesanan
                </p>
            </div>
        </div>
    );
}
