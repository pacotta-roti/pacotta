// src/components/admin/AdminOrderModals.tsx
import React, { useEffect, useState } from "react";
import { formatRpNoSpace, type AdminOrder } from "@/data/adminDummy";

interface ConfirmFinalBillModalProps {
    order: AdminOrder | null;
    onClose: () => void;
    onConfirm: (
        orderId: string,
        shippingCost: number,
        customCost: number,
    ) => void;
}

export function ConfirmFinalBillModal({
    order,
    onClose,
    onConfirm,
}: ConfirmFinalBillModalProps) {
    const [shippingInput, setShippingInput] = useState("Rp20.000");
    const [customInput, setCustomInput] = useState("Rp20.000");

    useEffect(() => {
        if (!order) return;
        setShippingInput(
            order.shippingCost !== undefined
                ? formatRpNoSpace(order.shippingCost)
                : "Rp20.000",
        );
        setCustomInput(
            order.customCost !== undefined
                ? formatRpNoSpace(order.customCost)
                : "Rp20.000",
        );
    }, [order]);

    useEffect(() => {
        if (!order) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [order, onClose]);

    if (!order) return null;

    const parseAmount = (raw: string): number => {
        const digits = raw.replace(/\D/g, "");
        return digits ? Number.parseInt(digits, 10) : 0;
    };

    const shippingCost = parseAmount(shippingInput);
    const customCost = parseAmount(customInput);
    const finalTotal = order.subtotal + shippingCost + customCost;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onConfirm(order.id, shippingCost, customCost);
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="final-bill-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[1px]"
            onClick={onClose}
        >
            <form
                onSubmit={handleSubmit}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[440px] rounded-[24px] border border-[#F5E3EA] bg-white p-6 shadow-xl sm:p-7"
            >
                <p className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
                    KONFIRMASI PESANAN
                </p>

                <h2
                    id="final-bill-title"
                    className="mt-2 text-2xl font-semibold tracking-tight text-[#1E1E1E]"
                >
                    Tentukan tagihan akhir
                </h2>

                <p className="mt-1 text-xs text-[#8A8A8E]">
                    {order.orderNumber} · {order.customerName}
                </p>

                {/* Subtotal Pesanan */}
                <div className="mt-5 flex items-center justify-between rounded-2xl border border-[#F6E6EC] bg-white px-4 py-3.5">
                    <span className="text-xs text-[#8A8A8E]">
                        Subtotal pesanan
                    </span>
                    <span className="text-lg font-semibold text-[#1E1E1E]">
                        {formatRpNoSpace(order.subtotal)}
                    </span>
                </div>

                {/* Harga Ongkir */}
                <div className="mt-4">
                    <label
                        htmlFor="modal-shipping-cost"
                        className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                    >
                        Harga ongkir <span className="text-[#D91B5C]">*</span>
                    </label>
                    <input
                        id="modal-shipping-cost"
                        type="text"
                        value={shippingInput}
                        onChange={(e) => setShippingInput(e.target.value)}
                        onBlur={() =>
                            setShippingInput(formatRpNoSpace(shippingCost))
                        }
                        className="w-full rounded-2xl border border-[#F3DCE4] bg-white px-4 py-3 text-sm font-medium text-[#1E1E1E] focus:border-[#D91B5C] focus:outline-none"
                    />
                    <p className="mt-1.5 text-[11px] text-[#8A8A8E]">
                        Dihitung manual via Shopee Instan.
                    </p>
                </div>

                {/* Harga Custom */}
                <div className="mt-4">
                    <label
                        htmlFor="modal-custom-cost"
                        className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                    >
                        Harga custom <span className="text-[#D91B5C]">*</span>
                    </label>
                    <input
                        id="modal-custom-cost"
                        type="text"
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                        onBlur={() =>
                            setCustomInput(formatRpNoSpace(customCost))
                        }
                        className="w-full rounded-2xl border border-[#F3DCE4] bg-white px-4 py-3 text-sm font-medium text-[#1E1E1E] focus:border-[#D91B5C] focus:outline-none"
                    />
                </div>

                {/* Total Tagihan Akhir */}
                <div className="mt-5 flex items-center justify-between rounded-2xl bg-[#FDF2F5] px-4 py-3.5">
                    <span className="text-xs font-semibold text-[#1E1E1E]">
                        Total tagihan akhir
                    </span>
                    <span className="text-lg font-bold text-[#1E1E1E]">
                        {formatRpNoSpace(finalTotal)}
                    </span>
                </div>

                <p className="mt-3 text-[11px] leading-relaxed text-[#8A8A8E]">
                    Setelah konfirmasi, pesanan masuk ke Daftar pesanan dengan
                    status Menunggu pembayaran.
                </p>

                {/* Tombol Batal & Konfirmasi */}
                <div className="mt-6 grid grid-cols-2 gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer rounded-xl border border-[#F3DCE4] bg-white py-3 text-xs font-semibold text-[#D91B5C] transition-colors hover:bg-[#FDF2F5]"
                    >
                        Batal
                    </button>
                    <button
                        type="submit"
                        className="cursor-pointer rounded-xl bg-[#D91B5C] py-3 text-xs font-semibold text-white transition-colors hover:bg-[#BE164F]"
                    >
                        Konfirmasi
                    </button>
                </div>
            </form>
        </div>
    );
}

interface RejectOrderModalProps {
    order: AdminOrder | null;
    onClose: () => void;
    onReject: (orderId: string, reason: string) => void;
}

export function RejectOrderModal({
    order,
    onClose,
    onReject,
}: RejectOrderModalProps) {
    const [reason, setReason] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        if (!order) return;
        setReason("");
        setError("");
    }, [order]);

    useEffect(() => {
        if (!order) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [order, onClose]);

    if (!order) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!reason.trim()) {
            setError("Alasan penolakan wajib diisi.");
            return;
        }
        onReject(order.id, reason.trim());
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-order-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[1px]"
            onClick={onClose}
        >
            <form
                onSubmit={handleSubmit}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[440px] rounded-[24px] border border-[#F5E3EA] bg-white p-6 shadow-xl sm:p-7"
            >
                <p className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
                    PENOLAKAN PESANAN
                </p>

                <h2
                    id="reject-order-title"
                    className="mt-2 text-2xl font-semibold tracking-tight text-[#1E1E1E]"
                >
                    Tambahkan alasan penolakan
                </h2>

                <p className="mt-1 text-xs text-[#8A8A8E]">
                    {order.orderNumber} · {order.customerName}
                </p>

                <div className="mt-5">
                    <label
                        htmlFor="reject-reason-input"
                        className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                    >
                        Alasan penolakan{" "}
                        <span className="text-[#D91B5C]">*</span>
                    </label>
                    <textarea
                        id="reject-reason-input"
                        rows={5}
                        placeholder="Tuliskan alasan pesanan ditolak..."
                        value={reason}
                        onChange={(e) => {
                            setReason(e.target.value);
                            if (error) setError("");
                        }}
                        className="w-full resize-none rounded-2xl border border-[#F3DCE4] bg-white p-4 text-sm text-[#1E1E1E] placeholder:text-[#A39B9E] focus:border-[#D91B5C] focus:outline-none"
                    />
                    {error && (
                        <p className="mt-1.5 text-[11px] text-[#D91B5C]">
                            {error}
                        </p>
                    )}
                    <p className="mt-2.5 text-[11px] text-[#8A8A8E]">
                        Catatan ini akan disampaikan kepada pembeli.
                    </p>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer rounded-xl border border-[#F3DCE4] bg-white py-3 text-xs font-semibold text-[#D91B5C] transition-colors hover:bg-[#FDF2F5]"
                    >
                        Batal
                    </button>
                    <button
                        type="submit"
                        className="cursor-pointer rounded-xl bg-[#D91B5C] py-3 text-xs font-semibold text-white transition-colors hover:bg-[#BE164F]"
                    >
                        Tolak pesanan
                    </button>
                </div>
            </form>
        </div>
    );
}

interface ShipOrderModalProps {
    order: AdminOrder | null;
    onClose: () => void;
    onShip: (orderId: string, trackingLink: string) => void;
}

export function ShipOrderModal({
    order,
    onClose,
    onShip,
}: ShipOrderModalProps) {
    const [link, setLink] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        if (!order) return;
        setLink(order.trackingLink ?? "");
        setError("");
    }, [order]);

    if (!order) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!link.trim()) {
            setError("Masukkan link jasa pengiriman Shopee.");
            return;
        }
        onShip(order.id, link.trim());
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[1px]"
            onClick={onClose}
        >
            <form
                onSubmit={handleSubmit}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[440px] rounded-[24px] border border-[#F5E3EA] bg-white p-6 shadow-xl sm:p-7"
            >
                <p className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
                    PENGIRIMAN PESANAN
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1E1E1E]">
                    Kirim pesanan
                </h2>
                <p className="mt-1 text-xs text-[#8A8A8E]">
                    {order.orderNumber} · {order.customerName}
                </p>

                <div className="mt-5">
                    <label
                        htmlFor="shopee-tracking-link"
                        className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                    >
                        Link jasa pengiriman Shopee{" "}
                        <span className="text-[#D91B5C]">*</span>
                    </label>
                    <input
                        id="shopee-tracking-link"
                        type="url"
                        placeholder="https://s.shopee.co.id/..."
                        value={link}
                        onChange={(e) => {
                            setLink(e.target.value);
                            if (error) setError("");
                        }}
                        className="w-full rounded-2xl border border-[#F3DCE4] bg-white px-4 py-3 text-sm text-[#1E1E1E] placeholder:text-[#A39B9E] focus:border-[#D91B5C] focus:outline-none"
                    />
                    {error && (
                        <p className="mt-1.5 text-[11px] text-[#D91B5C]">
                            {error}
                        </p>
                    )}
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer rounded-xl border border-[#F3DCE4] bg-white py-3 text-xs font-semibold text-[#D91B5C] transition-colors hover:bg-[#FDF2F5]"
                    >
                        Batal
                    </button>
                    <button
                        type="submit"
                        className="cursor-pointer rounded-xl bg-[#D91B5C] py-3 text-xs font-semibold text-white transition-colors hover:bg-[#BE164F]"
                    >
                        Kirim sekarang
                    </button>
                </div>
            </form>
        </div>
    );
}
