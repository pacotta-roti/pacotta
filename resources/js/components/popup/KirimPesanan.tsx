import React from "react";
import type { PopupOrderSummary } from "./KonfirmasiPesanan";

interface KirimPesananProps {
    isOpen: boolean;
    order: PopupOrderSummary | null;
    onClose: () => void;
    onConfirm: (payload: { orderId: string; trackingLink: string }) => void;
}

const SAMPLE_SHOPEE_LINK = "https://spx.co.id/track?PC-261124-016";

export function KirimPesanan({
    isOpen,
    order,
    onClose,
    onConfirm,
}: KirimPesananProps) {
    const [trackingLink, setTrackingLink] = React.useState("");

    React.useEffect(() => {
        if (isOpen) {
            setTrackingLink("");
        }
    }, [isOpen, order]);

    if (!isOpen || !order) return null;

    const handleFillExample = () => {
        if (!trackingLink.trim()) {
            setTrackingLink(SAMPLE_SHOPEE_LINK);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!trackingLink.trim()) return;
        onConfirm({
            orderId: order.id,
            trackingLink: trackingLink.trim(),
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
            <div className="w-full max-w-[460px] rounded-3xl border border-[#F3E8EC] bg-white p-6 shadow-xl sm:p-8">
                <p className="text-[11px] font-bold tracking-wider text-[#E11D48] uppercase">
                    PENGIRIMAN PESANAN
                </p>
                <h2 className="mt-1.5 text-2xl font-bold text-[#1B1B18] sm:text-[26px]">
                    Masukkan link jasa pengiriman Shopee
                </h2>
                <p className="mt-1 text-xs text-[#706F6C] sm:text-sm">
                    {order.orderNumber} · {order.customerName}
                </p>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-[#1B1B18] sm:text-sm">
                            Link jasa pengiriman Shopee *
                        </label>
                        <input
                            type="url"
                            value={trackingLink}
                            onClick={handleFillExample}
                            onChange={(e) => setTrackingLink(e.target.value)}
                            placeholder="Tempel link jasa pengiriman di sini"
                            className="mt-2 w-full rounded-2xl border border-[#F3E8EC] bg-white px-4 py-3 text-sm text-[#1B1B18] placeholder-[#A1A09C] transition focus:border-[#E11D48] focus:outline-none"
                            required
                        />
                        <p className="mt-2 text-xs text-[#706F6C]">
                            Prototipe: klik kolom untuk mengisi link contoh.
                        </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-1/3 rounded-xl border border-[#F3E8EC] bg-white px-5 py-3 text-xs font-semibold text-[#E11D48] transition hover:bg-[#FDF2F5]"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            className="flex-1 rounded-xl bg-[#E11D48] px-6 py-3 text-xs font-semibold text-white transition hover:bg-[#BE123C]"
                        >
                            Kirim
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
