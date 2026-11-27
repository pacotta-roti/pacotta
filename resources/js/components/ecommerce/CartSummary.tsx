// src/components/ecommerce/CartSummary.tsx
import { Link } from "@inertiajs/react";
import { ArrowRight, Plus } from "lucide-react";
import { formatRupiah } from "@/data/dummy";

export interface CartSummaryProps {
    selectedCakeCount: number;
    selectedBaseSubtotal: number;
    selectedToppingSubtotal: number;
    onCheckout: () => void;
}

export function CartSummary({
    selectedCakeCount,
    selectedBaseSubtotal,
    selectedToppingSubtotal,
    onCheckout,
}: CartSummaryProps) {
    const selectedTotal = selectedBaseSubtotal + selectedToppingSubtotal;
    const canCheckout = selectedCakeCount > 0;

    return (
        <div className="lg:sticky lg:top-24">
            {/* Blush Summary Card */}
            <div className="flex flex-col rounded-3xl bg-[#FDF2F5] p-6 sm:p-7 lg:min-h-[500px] lg:justify-between">
                {/* Header Desktop */}
                <div className="hidden lg:block">
                    <h2 className="text-[26px] leading-[1.2] font-normal tracking-tight text-[#1E1E1E]">
                        Pesanan kecil,
                        <br />
                        kebahagiaan besar.
                    </h2>
                    <p className="mt-3 text-xs leading-relaxed text-[#7A7275]">
                        Hanya kue yang dicentang yang akan diproses.
                    </p>
                    <Link
                        href="/"
                        className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#7A7275] transition-colors hover:text-[#D91B5C]"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Tambah kue lainnya</span>
                    </Link>
                </div>

                {/* Header Mobile */}
                <h2 className="mb-5 text-xl font-semibold tracking-tight text-[#1E1E1E] lg:hidden">
                    Ringkasan pesanan
                </h2>

                {/* Rincian Biaya */}
                <div className="lg:mt-16">
                    <div className="space-y-3 border-[#F3DCE4] lg:border-t lg:pt-5">
                        <div className="flex items-baseline justify-between text-sm lg:text-xs">
                            <span className="text-[#7A7275]">
                                <span className="lg:hidden">
                                    Subtotal seluruh kue
                                </span>
                                <span className="hidden lg:inline">
                                    Subtotal kue terpilih
                                </span>
                            </span>
                            <span className="font-semibold text-[#1E1E1E] lg:font-medium">
                                {formatRupiah(selectedBaseSubtotal)}
                            </span>
                        </div>

                        <div className="flex items-baseline justify-between text-sm lg:text-xs">
                            <span className="text-[#7A7275]">
                                <span className="lg:hidden">Additional</span>
                                <span className="hidden lg:inline">
                                    Topping kue terpilih
                                </span>
                            </span>
                            <span className="font-semibold text-[#1E1E1E] lg:font-medium">
                                {formatRupiah(selectedToppingSubtotal)}
                            </span>
                        </div>

                        {/* Baris Total sementara (Mobile) */}
                        <div className="flex items-baseline justify-between pt-1 text-sm lg:hidden">
                            <span className="text-[#7A7275]">
                                Total sementara
                            </span>
                            <span className="font-semibold text-[#1E1E1E]">
                                {formatRupiah(selectedTotal)}
                            </span>
                        </div>

                        {/* Baris Ongkir (Desktop di atas divider, Mobile di bawah divider) */}
                        <div className="flex items-baseline justify-between border-t border-[#F3DCE4] pt-4 text-sm lg:border-t-0 lg:pt-0 lg:text-xs">
                            <span className="text-[#7A7275]">Ongkir</span>
                            <span className="text-xs text-[#7A7275]">
                                Menunggu admin
                            </span>
                        </div>
                    </div>

                    {/* Total Pilihanmu (Desktop) */}
                    <div className="mt-4 hidden items-baseline justify-between border-t border-[#F3DCE4] pt-4 lg:flex">
                        <span className="text-xs font-semibold text-[#1E1E1E]">
                            Total pilihanmu
                        </span>
                        <span className="text-xl font-bold tracking-tight text-[#1E1E1E]">
                            {formatRupiah(selectedTotal)}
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
                        type="button"
                        disabled={!canCheckout}
                        onClick={onCheckout}
                        className={`mt-6 hidden w-full items-center justify-between rounded-2xl px-5 py-3.5 text-xs font-semibold transition-all lg:flex ${
                            canCheckout
                                ? "cursor-pointer bg-[#D91B5C] text-white shadow-sm hover:bg-[#BE164F] active:scale-[0.99]"
                                : "cursor-not-allowed bg-[#E5DFDF] text-[#7A7275]"
                        }`}
                    >
                        <span>
                            {canCheckout
                                ? `Checkout (${selectedCakeCount} kue)`
                                : "Pilih kue untuk checkout"}
                        </span>
                        {canCheckout && <ArrowRight className="h-4 w-4" />}
                    </button>
                </div>
            </div>

            {/* Area CTA Mobile (Di luar kartu blush sesuai mockup) */}
            <div className="mt-6 lg:hidden">
                <p className="text-xs leading-relaxed text-[#7A7275]">
                    Semua item yang dicentang dan topping-nya akan masuk ke satu
                    proses checkout.
                </p>

                <button
                    type="button"
                    disabled={!canCheckout}
                    onClick={onCheckout}
                    className={`mt-4 flex w-full items-center justify-between rounded-2xl px-5 py-4 text-sm font-semibold transition-all ${
                        canCheckout
                            ? "cursor-pointer bg-[#D91B5C] text-white shadow-sm hover:bg-[#BE164F] active:scale-[0.99]"
                            : "cursor-not-allowed bg-[#E5DFDF] text-[#7A7275]"
                    }`}
                >
                    <span>
                        {canCheckout
                            ? `Checkout (${selectedCakeCount} kue)`
                            : "Pilih kue untuk checkout"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                </button>

                <p className="mt-3 text-[11px] text-[#8A8A8E]">
                    Selanjutnya: lengkapi detail pemesanan
                </p>
            </div>
        </div>
    );
}
