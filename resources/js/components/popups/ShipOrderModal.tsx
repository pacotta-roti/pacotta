import React, { useEffect, useState } from 'react';
import { PopupDialog } from '@/components/popups/PopupDialog';
import type { AdminOrder } from '@/data/adminDummy';

export interface ShipOrderModalProps {
    order: AdminOrder | null;
    onClose: () => void;
    onShip: (orderId: string, trackingLink: string) => void;
    /** Pesan validasi dari server agar tampil di dalam modal. */
    serverError?: string | null;
    /** Membersihkan pesan server saat admin mengubah tautan. */
    onLinkChange?: () => void;
    submitting?: boolean;
}

export function ShipOrderModal({
    order,
    onClose,
    onShip,
    serverError = null,
    onLinkChange,
    submitting = false,
}: ShipOrderModalProps) {
    const [link, setLink] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (!order) return;
        setLink(order.trackingLink ?? '');
        setError('');
    }, [order]);

    if (!order) return null;

    const pickUp = order.deliveryType === 'Pick-up';

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (submitting) return;

        if (pickUp) {
            onShip(order.id, '');
            return;
        }

        const trackingLink = link.trim();
        if (!trackingLink) {
            setError('Masukkan link jasa pengiriman Shopee Instant.');
            return;
        }

        onShip(order.id, trackingLink);
    };

    const displayedError = error || serverError;

    return (
        <PopupDialog
            isOpen={Boolean(order)}
            onClose={onClose}
            labelledBy="ship-order-title"
        >
            <form
                onSubmit={handleSubmit}
                className="w-full rounded-[24px] border border-[#F5E3EA] bg-white p-6 shadow-xl sm:p-7"
            >
                <p className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
                    PENGIRIMAN PESANAN
                </p>
                <h2
                    id="ship-order-title"
                    className="mt-2 text-2xl font-semibold tracking-tight text-[#1E1E1E]"
                >
                    Kirim pesanan
                </h2>
                <p className="mt-1 text-xs text-[#8A8A8E]">
                    {order.orderNumber} · {order.customerName}
                </p>

                {pickUp ? (
                    <div className="mt-5 rounded-2xl border border-[#F3DCE4] bg-[#FDF2F5] px-4 py-4">
                        <p className="text-xs font-semibold text-[#1E1E1E]">
                            Metode pengambilan
                        </p>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#52524E]">
                            Kue akan ditandai{' '}
                            <strong className="font-semibold text-[#D91B5C]">
                                Siap Diambil
                            </strong>
                            . Pesanan selesai hanya setelah diserahkan kepada
                            pembeli.
                        </p>
                    </div>
                ) : (
                    <div className="mt-5">
                        <p className="mb-2 block text-xs font-semibold text-[#1E1E1E]">
                            Jasa pengiriman: Shopee Instant
                        </p>
                        <label
                            htmlFor="shopee-tracking-link"
                            className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                        >
                            Link jasa pengiriman Shopee Instant{' '}
                            <span className="text-[#D91B5C]">*</span>
                        </label>
                        <input
                            id="shopee-tracking-link"
                            type="url"
                            required
                            placeholder="https://s.shopee.co.id/..."
                            value={link}
                            onChange={(e) => {
                                setLink(e.target.value);
                                if (error) setError('');
                                onLinkChange?.();
                            }}
                            className="w-full rounded-2xl border border-[#F3DCE4] bg-white px-4 py-3 text-sm text-[#1E1E1E] placeholder:text-[#A39B9E] focus:border-[#D91B5C] focus:outline-none"
                        />
                        {displayedError && (
                            <p
                                role="alert"
                                className="mt-1.5 text-[11px] text-[#D91B5C]"
                            >
                                {displayedError}
                            </p>
                        )}
                    </div>
                )}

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
                        disabled={submitting}
                        className="cursor-pointer rounded-xl bg-[#D91B5C] py-3 text-xs font-semibold text-white transition-colors hover:bg-[#BE164F] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {submitting ? 'Mengirim...' : 'Kirim sekarang'}
                    </button>
                </div>
            </form>
        </PopupDialog>
    );
}
