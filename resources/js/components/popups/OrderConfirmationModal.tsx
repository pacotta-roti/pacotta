// src/components/popups/OrderConfirmationModal.tsx
import { X } from "lucide-react";
import React, { useEffect } from "react";

export interface OrderConfirmationModalProps {
    isOpen: boolean;
    whatsappUrl: string;
    onClose: () => void;
    onGoToTracking: () => void;
}

export function OrderConfirmationModal({
    isOpen,
    whatsappUrl,
    onClose,
    onGoToTracking,
}: OrderConfirmationModalProps) {
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };

        document.addEventListener("keydown", handleKeyDown);
        document.body.style.overflow = "hidden";

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "";
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-confirm-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
            onClick={onClose}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="relative flex w-full max-w-[400px] flex-col justify-between rounded-3xl bg-white px-6 pt-16 pb-7 shadow-2xl sm:min-h-[420px] sm:px-8"
            >
                {/* Tombol Tutup Bulat Pink */}
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup pop-up konfirmasi"
                    className="absolute top-5 right-5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#D91B5C] text-white transition-colors hover:bg-[#BE164F]"
                >
                    <X className="h-5 w-5" strokeWidth={2.5} />
                </button>

                {/* Pesan Utama */}
                <div className="px-1 text-center">
                    <h2
                        id="order-confirm-title"
                        className="text-[22px] leading-[1.35] font-bold tracking-tight text-[#1E1E1E]"
                    >
                        Untuk konfirmasi lebih lanjut terkait kustomisasi,
                        silakan klik tombol diskusi via WhatsApp.
                    </h2>
                </div>

                {/* Tombol Aksi */}
                <div className="mt-14 space-y-3.5">
                    <button
                        type="button"
                        onClick={onGoToTracking}
                        className="w-full cursor-pointer rounded-2xl bg-[#262321] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#171514] active:scale-[0.99]"
                    >
                        Lanjut ke lacak pesanan
                    </button>

                    <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block w-full rounded-2xl bg-[#D91B5C] px-5 py-3.5 text-center text-sm font-semibold text-white transition-colors hover:bg-[#BE164F] active:scale-[0.99]"
                    >
                        Diskusi Via WhatsApp
                    </a>
                </div>
            </div>
        </div>
    );
}
