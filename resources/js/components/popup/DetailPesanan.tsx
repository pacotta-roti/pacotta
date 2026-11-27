import React from "react";

export interface DetailOrderItem {
    name: string;
    sizeOrVariant: string;
    toppingOrDetail: string;
    customNote?: string;
    price: number;
    qty: number;
}

export interface DetailPesananData {
    id: string;
    orderNumber: string;
    status: string;
    createdDate: string;
    customerName: string;
    customerPhone: string;
    deliveryMethod: string;
    deliverySchedule: string;
    deliveryAddress: string;
    items: DetailOrderItem[];
    customReference?: {
        title: string;
        description: string;
        subDescription?: string;
        fileName: string;
        imageUrl: string;
    };
    subtotal: number;
    shippingFee: number;
    currentTotal: number;
    paymentProofUrl?: string | null;
    shippingLink?: string | null;
}

interface DetailPesananProps {
    isOpen: boolean;
    order: DetailPesananData | null;
    onClose: () => void;
}

export function DetailPesanan({ isOpen, order, onClose }: DetailPesananProps) {
    if (!isOpen || !order) return null;

    const formatRupiah = (amount: number) =>
        `Rp${amount.toLocaleString("id-ID")}`;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 backdrop-blur-[1px] sm:p-4">
            <div className="max-h-[92vh] w-full max-w-[600px] overflow-y-auto rounded-3xl border border-[#F3E8EC] bg-white p-5 shadow-xl sm:p-8">
                {/* Header */}
                <div className="flex items-start justify-between gap-4 border-b border-[#F3E8EC] pb-5">
                    <div>
                        <p className="text-[11px] font-bold tracking-wider text-[#E11D48] uppercase">
                            DETAIL PESANAN
                        </p>
                        <h2 className="mt-1.5 text-2xl font-bold text-[#1B1B18] sm:text-[28px]">
                            {order.orderNumber}
                        </h2>
                        <p className="mt-1 text-xs text-[#706F6C] sm:text-sm">
                            {order.status} · {order.createdDate}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-[#F3E8EC] bg-white px-4 py-2 text-xs font-semibold text-[#E11D48] transition hover:bg-[#FDF2F5]"
                    >
                        Tutup
                    </button>
                </div>

                {/* Informasi Pembeli & Pengiriman */}
                <div className="mt-5 space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <p className="text-[11px] text-[#706F6C]">
                                Nama lengkap
                            </p>
                            <p className="mt-0.5 text-xs font-bold text-[#1B1B18] sm:text-sm">
                                {order.customerName}
                            </p>
                        </div>
                        <div>
                            <p className="text-[11px] text-[#706F6C]">
                                Nomor WhatsApp
                            </p>
                            <p className="mt-0.5 text-xs font-bold text-[#1B1B18] sm:text-sm">
                                {order.customerPhone}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <p className="text-[11px] text-[#706F6C]">
                                Cara menerima pesanan
                            </p>
                            <p className="mt-0.5 text-xs font-bold text-[#1B1B18] sm:text-sm">
                                {order.deliveryMethod}
                            </p>
                        </div>
                        <div>
                            <p className="text-[11px] text-[#706F6C]">
                                Jadwal pengiriman
                            </p>
                            <p className="mt-0.5 text-xs font-bold text-[#1B1B18] sm:text-sm">
                                {order.deliverySchedule}
                            </p>
                        </div>
                    </div>

                    <div>
                        <p className="text-[11px] text-[#706F6C]">
                            Alamat pengiriman
                        </p>
                        <p className="mt-0.5 text-xs font-bold text-[#1B1B18] sm:text-sm">
                            {order.deliveryAddress}
                        </p>
                    </div>
                </div>

                {/* Rincian Pesanan */}
                <div className="mt-6">
                    <h3 className="text-sm font-bold text-[#1B1B18]">
                        Rincian pesanan · {order.items.length} jenis kue
                    </h3>

                    <div className="mt-3 space-y-3">
                        {order.items.map((item, idx) => (
                            <div
                                key={idx}
                                className="rounded-2xl border border-[#F3E8EC] bg-white p-4"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <p className="text-xs font-bold text-[#1B1B18] sm:text-sm">
                                        {item.qty} x {item.name} ·{" "}
                                        {item.sizeOrVariant}
                                    </p>
                                    <span className="shrink-0 text-xs font-bold text-[#1B1B18] sm:text-sm">
                                        Rp{item.price * item.qty}
                                    </span>
                                </div>
                                <p className="mt-1.5 text-xs text-[#706F6C]">
                                    {item.toppingOrDetail}
                                </p>
                                {item.customNote && (
                                    <p className="mt-1 text-xs text-[#706F6C]">
                                        {item.customNote}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Gambar Custom (Jika Ada) */}
                {order.customReference && (
                    <div className="mt-4 flex flex-col gap-3.5 rounded-2xl border border-[#F5DCE3] bg-[#FDF2F5] p-4 sm:flex-row sm:items-center">
                        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-white">
                            <img
                                src={order.customReference.imageUrl}
                                alt={order.customReference.title}
                                className="h-full w-full object-cover"
                            />
                        </div>
                        <div className="flex-1">
                            <p className="text-xs font-bold text-[#1B1B18] sm:text-sm">
                                {order.customReference.title}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[#706F6C]">
                                {order.customReference.description}
                                {order.customReference.subDescription && (
                                    <>
                                        <br />
                                        {order.customReference.subDescription}
                                    </>
                                )}
                            </p>
                            <p className="mt-2 text-[11px] text-[#706F6C]">
                                {order.customReference.fileName} · contoh gambar
                            </p>
                        </div>
                    </div>
                )}

                {/* Ringkasan Subtotal & Total */}
                <div className="mt-4 space-y-2 rounded-2xl border border-[#F5DCE3] bg-[#FDF2F5] px-4 py-3.5 sm:px-5 sm:py-4">
                    <div className="flex items-center justify-between">
                        <span className="text-xs text-[#706F6C]">
                            Subtotal pesanan
                        </span>
                        <span className="text-sm font-bold text-[#1B1B18] sm:text-base">
                            {formatRupiah(order.subtotal)}
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-[#706F6C]">
                            Ongkir: Rp.{" "}
                            {order.shippingFee.toLocaleString("id-ID")}
                        </span>
                        <span className="font-bold text-[#1B1B18]">
                            Total saat ini {formatRupiah(order.currentTotal)}
                        </span>
                    </div>
                </div>

                {/* Bukti Pembayaran */}
                <div className="mt-4 rounded-2xl border border-[#F3E8EC] bg-white p-4">
                    <p className="text-xs font-bold text-[#1B1B18] sm:text-sm">
                        Bukti pembayaran
                    </p>
                    {order.paymentProofUrl ? (
                        <img
                            src={order.paymentProofUrl}
                            alt="Bukti pembayaran"
                            className="mt-2 max-h-48 rounded-xl object-contain"
                        />
                    ) : (
                        <>
                            <p className="mt-1.5 text-xs text-[#706F6C]">
                                Belum ada bukti pembayaran
                            </p>
                            <p className="mt-1 text-[11px] text-[#A1A09C]">
                                Bukti yang diunggah pembeli akan tampil di sini.
                            </p>
                        </>
                    )}
                </div>

                {/* Footer Link Jasa Pengiriman & Catatan */}
                <div className="mt-4 flex flex-col justify-between gap-1 text-xs sm:flex-row sm:items-center">
                    <span className="text-[#706F6C]">Link jasa pengiriman</span>
                    <span className="font-semibold text-[#1B1B18]">
                        {order.shippingLink || "Diisi saat Kirim pesanan"}
                    </span>
                </div>

                <p className="mt-4 text-[11px] text-[#706F6C]">
                    Data kontak, rincian kue, dan referensi custom adalah
                    contoh.
                </p>
            </div>
        </div>
    );
}
