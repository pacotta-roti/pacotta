import React, { useEffect, useState } from 'react';
import { PopupDialog } from '@/components/popups/PopupDialog';

export interface RejectOrderTarget {
    id: string;
    orderNumber: string;
    customerName: string;
}

export type RejectOrderModalMode = 'order' | 'payment';

export interface RejectOrderModalProps {
    order: RejectOrderTarget | null;
    onClose: () => void;
    onReject: (orderId: string, reason: string) => void;
    mode?: RejectOrderModalMode;
}

export function RejectOrderModal({
    order,
    onClose,
    onReject,
    mode = 'order',
}: RejectOrderModalProps) {
    const [reason, setReason] = useState('');
    const [error, setError] = useState('');
    const isPayment = mode === 'payment';

    useEffect(() => {
        if (!order) return;
        setReason('');
        setError('');
    }, [order, mode]);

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
                    {isPayment ? 'PENOLAKAN BUKTI BAYAR' : 'PENOLAKAN PESANAN'}
                </p>

                <h2
                    id="reject-order-title"
                    className="mt-2 text-2xl font-semibold tracking-tight text-[#1E1E1E]"
                >
                    {isPayment
                        ? 'Masukkan alasan penolakan bukti'
                        : 'Tambahkan alasan penolakan'}
                </h2>

                <p className="mt-1 text-xs text-[#8A8A8E]">
                    {order.orderNumber} · {order.customerName}
                </p>

                <div className="mt-5">
                    <label
                        htmlFor="reject-reason-input"
                        className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                    >
                        {isPayment
                            ? 'Alasan penolakan bukti pembayaran'
                            : 'Alasan penolakan'}{' '}
                        <span className="text-[#D91B5C]">*</span>
                    </label>
                    <textarea
                        id="reject-reason-input"
                        rows={5}
                        maxLength={isPayment ? 1000 : 255}
                        placeholder={
                            isPayment
                                ? 'Tuliskan alasan bukti pembayaran ditolak...'
                                : 'Tuliskan alasan pesanan ditolak...'
                        }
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
                        {isPayment
                            ? 'Catatan ini ditampilkan kepada pembeli; pembeli dapat upload ulang jika masih sebelum deadline.'
                            : 'Catatan ini akan disampaikan kepada pembeli.'}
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
                        {isPayment ? 'Tolak bukti' : 'Tolak pesanan'}
                    </button>
                </div>
            </form>
        </PopupDialog>
    );
}
