import React, { useEffect, useState } from 'react';
import { PopupDialog } from '@/components/popups/PopupDialog';
import type { AdminOrder } from '@/data/adminDummy';

export interface RejectOrderModalProps {
    order: AdminOrder | null;
    onClose: () => void;
    onReject: (orderId: string, reason: string) => void;
}

export function RejectOrderModal({
    order,
    onClose,
    onReject,
}: RejectOrderModalProps) {
    const [reason, setReason] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (!order) return;
        setReason('');
        setError('');
    }, [order]);

    if (!order) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!reason.trim()) {
            setError('Alasan penolakan wajib diisi.');
            return;
        }
        onReject(order.id, reason.trim());
    };

    return (
        <PopupDialog
            isOpen={Boolean(order)}
            onClose={onClose}
            labelledBy="reject-order-title"
        >
            <form
                onSubmit={handleSubmit}
                className="w-full rounded-[24px] border border-[#F5E3EA] bg-white p-6 shadow-xl sm:p-7"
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
                        Alasan penolakan{' '}
                        <span className="text-[#D91B5C]">*</span>
                    </label>
                    <textarea
                        id="reject-reason-input"
                        rows={5}
                        placeholder="Tuliskan alasan pesanan ditolak..."
                        value={reason}
                        onChange={(e) => {
                            setReason(e.target.value);
                            if (error) setError('');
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
        </PopupDialog>
    );
}
