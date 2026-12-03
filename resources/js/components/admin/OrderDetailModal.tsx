// src/components/admin/OrderDetailModal.tsx
import React, { useEffect } from "react";
import {
    formatRpNoSpace,
    formatRupiah,
    type AdminOrder,
} from "@/data/adminDummy";

export interface OrderDetailModalProps {
    order: AdminOrder | null;
    onClose: () => void;
}

export function OrderDetailModal({ order, onClose }: OrderDetailModalProps) {
    useEffect(() => {
        if (!order) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [order, onClose]);

    if (!order) return null;

    const scheduleText = order.scheduleTimeSlot
        ? `${order.scheduleDateLabel} · ${order.scheduleTimeSlot}`
        : order.scheduleDateLabel;

    const shippingLabel =
        order.shippingDisplay ??
        (order.shippingCost !== undefined
            ? formatRupiah(order.shippingCost)
            : "Rp. 0");

    const currentTotalText =
        order.currentTotalLabel ??
        `Total saat ini ${formatRpNoSpace(order.total)}`;

    const statusDateText =
        order.statusSubtitle ?? `Dibuat · ${order.createdDateGroup}`;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-detail-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[1px]"
            onClick={onClose}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="max-h-[92vh] w-full max-w-[540px] overflow-y-auto rounded-[24px] border border-[#F5E3EA] bg-white p-6 shadow-xl sm:p-7"
            >
                {/* Header */}
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="text-[10px] font-bold tracking-[0.12em] text-[#D91B5C] uppercase">
                            DETAIL PESANAN
                        </p>
                        <h2
                            id="order-detail-modal-title"
                            className="mt-1.5 text-[28px] leading-tight font-bold tracking-tight text-[#1E1E1E] sm:text-[30px]"
                        >
                            {order.orderNumber}
                        </h2>
                        <p className="mt-1 text-xs text-[#8A8A8E]">
                            {statusDateText}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer rounded-xl border border-[#F3DCE4] bg-white px-4 py-2 text-xs font-semibold text-[#D91B5C] transition-colors hover:bg-[#FDF2F5]"
                    >
                        Tutup
                    </button>
                </div>

                {/* Informasi Pembeli & Pengiriman */}
                <div className="mt-6 space-y-4 border-b border-[#F8EEF1] pb-5">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <p className="text-[11px] text-[#9A9497]">
                                Nama lengkap
                            </p>
                            <p className="mt-1 text-xs font-bold text-[#1E1E1E] sm:text-sm">
                                {order.customerName}
                            </p>
                        </div>

                        <div>
                            <p className="text-[11px] text-[#9A9497]">
                                Nomor WhatsApp
                            </p>
                            <p className="mt-1 text-xs font-bold text-[#1E1E1E] sm:text-sm">
                                {order.customerPhone}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <p className="text-[11px] text-[#9A9497]">
                                Cara menerima pesanan
                            </p>
                            <p className="mt-1 text-xs font-bold text-[#1E1E1E] sm:text-sm">
                                {order.deliveryType}
                            </p>
                        </div>

                        <div>
                            <p className="text-[11px] text-[#9A9497]">
                                Jadwal pengiriman
                            </p>
                            <p className="mt-1 text-xs font-bold text-[#1E1E1E] sm:text-sm">
                                {scheduleText}
                            </p>
                        </div>
                    </div>

                    <div>
                        <p className="text-[11px] text-[#9A9497]">
                            Alamat pengiriman
                        </p>
                        <p className="mt-1 text-xs font-bold text-[#1E1E1E] sm:text-sm">
                            {order.address}
                        </p>
                    </div>
                </div>

                {/* Rincian Pesanan */}
                <div className="mt-5">
                    <h3 className="text-sm font-bold text-[#1E1E1E]">
                        Rincian pesanan · {order.items.length} jenis kue
                    </h3>

                    <div className="mt-3.5 space-y-3">
                        {order.items.map((item) => {
                            const itemSubtotal = item.unitPrice * item.quantity;
                            const titleText = item.variantLabel
                                ? `${item.quantity} × ${item.name} · ${item.variantLabel}`
                                : `${item.quantity} × ${item.name}`;

                            return (
                                <div
                                    key={item.id}
                                    className="rounded-2xl border border-[#F5E3EA] bg-white p-4"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <p className="text-xs font-bold text-[#1E1E1E] sm:text-sm">
                                            {titleText}
                                        </p>
                                        <span className="shrink-0 text-xs font-semibold text-[#1E1E1E] sm:text-sm">
                                            {formatRpNoSpace(itemSubtotal)}
                                        </span>
                                    </div>

                                    {item.toppingLabel && (
                                        <p className="mt-1.5 text-xs text-[#7A7275]">
                                            {item.toppingLabel}
                                        </p>
                                    )}

                                    {item.customLabel && (
                                        <p className="mt-1 text-xs text-[#7A7275]">
                                            {item.customLabel}
                                        </p>
                                    )}

                                    {!item.toppingLabel &&
                                        !item.customLabel &&
                                        item.toppingsText && (
                                            <p className="mt-1.5 text-xs text-[#7A7275]">
                                                {item.toppingsText}
                                            </p>
                                        )}
                                </div>
                            );
                        })}

                        {/* Referensi Gambar Custom */}
                        {order.customReference && (
                            <div className="flex items-start gap-4 rounded-2xl bg-[#FDF2F5] p-4">
                                <img
                                    src={order.customReference.image}
                                    alt={order.customReference.title}
                                    className="h-20 w-20 shrink-0 rounded-xl object-cover sm:h-24 sm:w-24"
                                />

                                <div className="min-w-0 flex-1">
                                    <p className="text-xs font-bold text-[#1E1E1E] sm:text-sm">
                                        {order.customReference.title}
                                    </p>
                                    <p className="mt-1 text-xs leading-relaxed whitespace-pre-line text-[#7A7275]">
                                        {order.customReference.description}
                                    </p>
                                    <p className="mt-2.5 text-[11px] text-[#8E8588]">
                                        {order.customReference.fileLabel}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Ringkasan Subtotal, Ongkir & Total Saat Ini */}
                <div className="mt-4 rounded-2xl bg-[#FDF2F5] px-4 py-3.5 text-xs">
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-[#7A7275]">Subtotal pesanan</span>
                        <span className="text-sm font-bold text-[#1E1E1E]">
                            {formatRpNoSpace(order.subtotal)}
                        </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-3">
                        <span className="text-[#8E8588]">
                            Ongkir: {shippingLabel}
                        </span>
                        <span className="font-bold text-[#1E1E1E]">
                            {currentTotalText}
                        </span>
                    </div>
                </div>

                {/* Bukti Pembayaran */}
                <div className="mt-4 rounded-2xl border border-[#F5E3EA] bg-white p-4">
                    <h3 className="text-xs font-bold text-[#1E1E1E] sm:text-sm">
                        Bukti pembayaran
                    </h3>

                    {order.paymentProofUrl ? (
                        <div className="mt-2.5 overflow-hidden rounded-xl border border-[#F5ECEF]">
                            <img
                                src={order.paymentProofUrl}
                                alt={`Bukti pembayaran ${order.orderNumber}`}
                                className="max-h-48 w-full object-contain bg-[#FFFAFC]"
                            />
                        </div>
                    ) : (
                        <div className="mt-2">
                            <p className="text-xs text-[#7A7275]">
                                Belum ada bukti pembayaran
                            </p>
                            <p className="mt-1 text-[11px] text-[#9A9497]">
                                Bukti yang diunggah pembeli akan tampil di sini.
                            </p>
                        </div>
                    )}
                </div>

                {/* Link Jasa Pengiriman */}
                <div className="mt-5 flex items-center justify-between gap-4 border-b border-[#F8EEF1] pb-4 text-xs">
                    <span className="text-[#8E8588]">Link jasa pengiriman</span>
                    <span className="font-medium text-[#1E1E1E]">
                        {order.trackingLink ??
                            order.trackingLinkText ??
                            "Diisi saat Kirim pesanan"}
                    </span>
                </div>

                {/* Catatan Kaki */}
                <p className="mt-3.5 text-[11px] text-[#9A9497]">
                    Data kontak, rincian kue, dan referensi custom adalah
                    contoh.
                </p>
            </div>
        </div>
    );
}
