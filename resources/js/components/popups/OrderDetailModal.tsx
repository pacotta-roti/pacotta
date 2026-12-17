import { PopupDialog } from '@/components/popups/PopupDialog';
import { formatRpNoSpace, type AdminOrder } from '@/data/adminDummy';

export interface OrderDetailModalProps {
    order: AdminOrder | null;
    onClose: () => void;
}

function safeTrackingLink(value: string | null | undefined): string | null {
    if (!value?.trim()) return null;

    try {
        const url = new URL(value.trim());
        if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
        return value.trim();
    } catch {
        return null;
    }
}

export function OrderDetailModal({ order, onClose }: OrderDetailModalProps) {
    if (!order) return null;

    const scheduleText = order.scheduleTimeSlot
        ? `${order.scheduleDateLabel} · ${order.scheduleTimeSlot}`
        : order.scheduleDateLabel;

    const shippingLabel =
        order.shippingDisplay ?? formatRpNoSpace(order.shippingCost ?? 0);

    const statusDateText =
        order.statusSubtitle ?? `Dibuat · ${order.createdDateGroup}`;
    const trackingLink = safeTrackingLink(order.trackingLink);

    return (
        <PopupDialog
            isOpen={Boolean(order)}
            onClose={onClose}
            labelledBy="order-detail-modal-title"
            maxWidthClassName="max-w-[540px]"
        >
            <div className="max-h-[92vh] w-full overflow-y-auto rounded-[24px] border border-[#F5E3EA] bg-white p-6 shadow-xl sm:p-7">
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
                            const itemAdditionalSubtotal =
                                item.additionalSubtotal ?? 0;
                            const itemCustomSubtotal =
                                (item.customPrice ?? 0) * item.quantity;
                            const itemSubtotal =
                                item.unitPrice * item.quantity +
                                itemAdditionalSubtotal +
                                itemCustomSubtotal;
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

                                    {item.description && (
                                        <p className="mt-1.5 text-xs text-[#7A7275]">
                                            <span className="font-semibold text-[#1E1E1E]">
                                                Catatan dapur:
                                            </span>{' '}
                                            {item.description}
                                        </p>
                                    )}

                                    {itemAdditionalSubtotal > 0 && (
                                        <p className="mt-1 text-xs text-[#7A7275]">
                                            Additional:{' '}
                                            {formatRpNoSpace(
                                                itemAdditionalSubtotal,
                                            )}
                                        </p>
                                    )}

                                    {item.customLabel && (
                                        <p className="mt-1 text-xs text-[#7A7275]">
                                            Catatan custom: {item.customLabel}
                                        </p>
                                    )}

                                    {item.customPrice !== undefined && (
                                        <p className="mt-1 text-xs text-[#7A7275]">
                                            {item.customPrice === null
                                                ? 'Custom per kue belum ditetapkan'
                                                : item.customPrice === 0 &&
                                                    (order.extraCost ?? 0) > 0
                                                  ? 'Custom termasuk harga tambahan'
                                                  : `Custom per kue ${formatRpNoSpace(item.customPrice)} · total ${formatRpNoSpace(itemCustomSubtotal)}`}
                                        </p>
                                    )}

                                    {!item.toppingLabel &&
                                        !item.customLabel &&
                                        item.customPrice === undefined &&
                                        item.toppingsText && (
                                            <p className="mt-1.5 text-xs text-[#7A7275]">
                                                {item.toppingsText}
                                            </p>
                                        )}

                                    {/* Referensi Gambar Custom */}
                                    {item.customReference && (
                                        <div className="mt-3 flex items-start gap-4 rounded-2xl bg-[#FDF2F5] p-4">
                                            {item.customReference.image && (
                                                <img
                                                    src={
                                                        item.customReference
                                                            .image
                                                    }
                                                    alt={
                                                        item.customReference
                                                            .title
                                                    }
                                                    className="h-20 w-20 shrink-0 rounded-xl object-cover sm:h-24 sm:w-24"
                                                />
                                            )}

                                            <div className="min-w-0 flex-1">
                                                <p className="text-xs font-bold text-[#1E1E1E] sm:text-sm">
                                                    {item.customReference.title}
                                                </p>
                                                {item.customReference
                                                    .description && (
                                                    <p className="mt-1 text-xs leading-relaxed whitespace-pre-line text-[#7A7275]">
                                                        {
                                                            item.customReference
                                                                .description
                                                        }
                                                    </p>
                                                )}
                                                <p className="mt-2.5 text-[11px] text-[#8E8588]">
                                                    {
                                                        item.customReference
                                                            .fileLabel
                                                    }
                                                </p>
                                                {item.customReference.image && (
                                                    <a
                                                        href={
                                                            item.customReference
                                                                .image
                                                        }
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="mt-1.5 inline-flex text-[11px] font-semibold text-[#D91B5C] hover:underline"
                                                    >
                                                        Lihat gambar
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        {/* Referensi Gambar Custom */}
                        {order.customReference &&
                            !order.items.some(
                                (item) => item.customReference !== undefined,
                            ) && (
                                <div className="flex items-start gap-4 rounded-2xl bg-[#FDF2F5] p-4">
                                    {order.customReference.image && (
                                        <img
                                            src={order.customReference.image}
                                            alt={order.customReference.title}
                                            className="h-20 w-20 shrink-0 rounded-xl object-cover sm:h-24 sm:w-24"
                                        />
                                    )}

                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-bold text-[#1E1E1E] sm:text-sm">
                                            {order.customReference.title}
                                        </p>
                                        {order.customReference.description && (
                                            <p className="mt-1 text-xs leading-relaxed whitespace-pre-line text-[#7A7275]">
                                                {
                                                    order.customReference
                                                        .description
                                                }
                                            </p>
                                        )}
                                        <p className="mt-2.5 text-[11px] text-[#8E8588]">
                                            {order.customReference.fileLabel}
                                        </p>
                                        {order.customReference.image && (
                                            <a
                                                href={
                                                    order.customReference.image
                                                }
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="mt-1.5 inline-flex text-[11px] font-semibold text-[#D91B5C] hover:underline"
                                            >
                                                Lihat gambar
                                            </a>
                                        )}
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
                        <span className="text-[#8E8588]">Custom</span>
                        <span className="font-bold text-[#1E1E1E]">
                            {order.customCost === undefined
                                ? 'Belum ditetapkan'
                                : order.customCost === 0 &&
                                    (order.extraCost ?? 0) > 0
                                  ? 'Termasuk harga tambahan'
                                  : formatRpNoSpace(order.customCost)}
                        </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-3">
                        <span className="text-[#8E8588]">Tambahan</span>
                        <span className="font-bold text-[#1E1E1E]">
                            {formatRpNoSpace(order.extraCost ?? 0)}
                        </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-3">
                        <span className="text-[#8E8588]">Ongkir</span>
                        <span className="font-bold text-[#1E1E1E]">
                            {shippingLabel}
                        </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-3 border-t border-[#F3DCE4] pt-2">
                        <span className="text-[#8E8588]">
                            {order.customCost === undefined
                                ? 'Subtotal sementara'
                                : 'Total pembayaran'}
                        </span>
                        <span className="font-bold text-[#1E1E1E]">
                            {formatRpNoSpace(order.total)}
                        </span>
                    </div>
                </div>

                {/* Bukti Pembayaran: berkas tercatat tetapi tidak dapat dibaca. */}
                {order.paymentProofUnavailable && !order.paymentProofUrl && (
                    <div className="mt-4 rounded-2xl border border-[#F5E3EA] bg-white p-4">
                        <h3 className="text-xs font-bold text-[#1E1E1E] sm:text-sm">
                            Bukti pembayaran
                        </h3>
                        <p className="mt-2 rounded-xl border border-[#F3DCE4] bg-[#FDF2F5] px-3 py-2 text-[11px] font-medium text-[#D91B5C]">
                            Berkas bukti pembayaran tidak tersedia atau rusak.
                            Minta pembeli mengunggah ulang.
                        </p>
                    </div>
                )}

                {/* Bukti Pembayaran: hanya tampil bila memang sudah ada. */}
                {order.paymentProofUrl && (
                    <div className="mt-4 rounded-2xl border border-[#F5E3EA] bg-white p-4">
                        <h3 className="text-xs font-bold text-[#1E1E1E] sm:text-sm">
                            Bukti pembayaran
                        </h3>

                        <div className="mt-2.5 space-y-2.5">
                            <a
                                href={order.paymentProofUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center rounded-xl border border-[#F3DCE4] bg-white px-4 py-2 text-xs font-semibold text-[#D91B5C] transition hover:bg-[#FDF2F5]"
                            >
                                Lihat Bukti Bayar
                            </a>
                            {order.paymentProofIsPdf ? (
                                <p className="text-xs text-[#7A7275]">
                                    Bukti format PDF dibuka di tab baru.
                                </p>
                            ) : (
                                <div className="overflow-hidden rounded-xl border border-[#F5ECEF]">
                                    <img
                                        src={order.paymentProofUrl}
                                        alt={`Bukti pembayaran ${order.orderNumber}`}
                                        className="max-h-48 w-full bg-[#FFFAFC] object-contain"
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Alasan pembatalan (pembeli/sistem) */}
                {(order.cancellationReason || order.cancellationActor) && (
                    <div className="mt-4 rounded-2xl border border-[#F5E3EA] bg-white p-4">
                        <h3 className="text-xs font-bold text-[#1E1E1E] sm:text-sm">
                            Pembatalan pesanan
                        </h3>
                        <p className="mt-2 rounded-xl border border-[#F3DCE4] bg-[#FDF2F5] px-3 py-2 text-[11px] font-medium text-[#D91B5C]">
                            {order.cancellationReason ||
                                'Pesanan dibatalkan tanpa alasan tertulis.'}
                        </p>
                        {(order.cancellationActor || order.cancelledAt) && (
                            <p className="mt-2 text-[11px] text-[#8A8A8E]">
                                {order.cancellationActor
                                    ? `Dibatalkan oleh ${order.cancellationActor}`
                                    : 'Dibatalkan'}
                                {order.cancelledAt
                                    ? ` · ${order.cancelledAt}`
                                    : ''}
                            </p>
                        )}
                    </div>
                )}

                {/* Link Jasa Pengiriman */}
                <div className="mt-5 flex items-center justify-between gap-4 border-b border-[#F8EEF1] pb-4 text-xs">
                    <span className="text-[#8E8588]">Link jasa pengiriman</span>
                    {trackingLink ? (
                        <a
                            href={trackingLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#D91B5C] hover:underline"
                        >
                            Lacak Pengiriman Kue mu di sini!
                        </a>
                    ) : (
                        <span className="font-medium text-[#1E1E1E]">
                            Belum ada tautan pengiriman
                        </span>
                    )}
                </div>

                {/* Catatan Kaki */}
                <p className="mt-3.5 text-[11px] text-[#9A9497]">
                    Data kontak, rincian kue, dan referensi custom diambil dari
                    pesanan.
                </p>
            </div>
        </PopupDialog>
    );
}
