import { X } from 'lucide-react';
import { PopupDialog } from '@/components/popups/PopupDialog';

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
    return (
        <PopupDialog
            isOpen={isOpen}
            onClose={onClose}
            labelledBy="order-confirm-title"
            maxWidthClassName="max-w-[400px]"
        >
            <div className="relative flex w-full flex-col justify-between rounded-3xl bg-white px-6 pt-16 pb-7 shadow-2xl sm:min-h-[420px] sm:px-8">
                {/* Tombol Tutup Bulat Pink */}
                <button
                    type="button"
                    onClick={onGoToTracking}
                    aria-label="Lanjut ke halaman lacak pesanan"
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
                        Untuk konfirmasi lebih lanjut terkait kostumisasi,
                        silahkan klik tombol diskusi via whatsapp.
                    </h2>
                </div>

                {/* Tombol Aksi */}
                <div className="mt-14 space-y-3.5">
                    <button
                        type="button"
                        onClick={onGoToTracking}
                        className="w-full cursor-pointer rounded-2xl bg-[#262321] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#171514] active:scale-[0.99]"
                    >
                        Lanjut ke Lacak Pesanan
                    </button>

                    <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block w-full rounded-2xl bg-[#D91B5C] px-5 py-3.5 text-center text-sm font-semibold text-white transition-colors hover:bg-[#BE164F] active:scale-[0.99]"
                    >
                        Diskusi Via Whatsapp
                    </a>
                </div>
            </div>
        </PopupDialog>
    );
}
