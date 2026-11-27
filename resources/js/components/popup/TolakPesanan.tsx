import React from "react";
import type { PopupOrderSummary } from "./KonfirmasiPesanan";

interface TolakPesananProps {
    isOpen: boolean;
    order: PopupOrderSummary | null;
    onClose: () => void;
    onConfirm: (payload: { orderId: string; reason: string }) => void;
}

export function TolakPesanan({
    isOpen,
    order,
    onClose,
    onConfirm,
}: TolakPesananProps) {
    const [reason, setReason] = React.useState("");

    React.useEffect(() => {
        if (isOpen) {
            setReason("");
        }
    }, [isOpen, order]);

    if (!isOpen || !order) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!reason.trim()) return;
        onConfirm({
            orderId: order.id,
            reason: reason.trim(),
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
            <div className="w-full max-w-[460px] rounded-3xl border border-[#F3E8EC] bg-white p-6 shadow-xl sm:p-8">
                <p className="text-[11px] font-bold tracking-wider text-[#E11D48] uppercase">
                    PENOLAKAN PESANAN
                </p>
                <h2 className="mt-1.5 text-2xl font-bold text-[#1B1B18] sm:text-[26px]">
                    Tambahkan alasan penolakan
                </h2>
                <p className="mt-1 text-xs text-[#706F6C] sm:text-sm">
                    {order.orderNumber} · {order.customerName}
                </p>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-[#1B1B18] sm:text-sm">
                            Alasan penolakan *
                        </label>
                        <textarea
                            rows={4}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Tuliskan alasan pesanan ditolak..."
                            className="mt-2 w-full resize-none rounded-2xl border border-[#F3E8EC] bg-white p-4 text-sm leading-relaxed text-[#1B1B18] placeholder-[#A1A09C] transition focus:border-[#E11D48] focus:outline-none"
                            required
                        />
                        <p className="mt-2 text-xs text-[#706F6C]">
                            Catatan ini akan disampaikan kepada pembeli.
                        </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center justify-between gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-1/2 rounded-xl border border-[#F3E8EC] bg-white px-5 py-3 text-xs font-semibold text-[#E11D48] transition hover:bg-[#FDF2F5] sm:w-auto sm:min-w-[110px]"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            className="w-1/2 rounded-xl bg-[#E11D48] px-6 py-3 text-xs font-semibold text-white transition hover:bg-[#BE123C] sm:w-auto sm:min-w-[160px]"
                        >
                            Tolak pesanan
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
