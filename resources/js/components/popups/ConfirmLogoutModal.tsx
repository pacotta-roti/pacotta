import { LogOut } from 'lucide-react';
import React from 'react';
import { PopupDialog } from '@/components/popups/PopupDialog';

export interface ConfirmLogoutModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    processing?: boolean;
    error?: string | null;
}

export function ConfirmLogoutModal({
    isOpen,
    onClose,
    onConfirm,
    processing = false,
    error = null,
}: ConfirmLogoutModalProps) {
    const handleClose = processing ? () => undefined : onClose;

    return (
        <PopupDialog
            isOpen={isOpen}
            onClose={handleClose}
            labelledBy="confirm-logout-modal-title"
        >
            <div className="rounded-[24px] border border-[#F5E3EA] bg-white p-6 text-center shadow-xl sm:p-7">
                <h2
                    id="confirm-logout-modal-title"
                    className="text-xl leading-snug font-bold text-[#1E1E1E]"
                >
                    Konfirmasi logout
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#7A7275]">
                    Apakah Anda yakin ingin keluar dari akun?
                </p>

                {error && (
                    <p
                        role="alert"
                        className="mt-4 rounded-xl bg-[#FDF2F5] px-3 py-2 text-xs font-medium text-[#D91B5C]"
                    >
                        {error}
                    </p>
                )}

                <div className="mt-6 space-y-3">
                    <button
                        type="button"
                        onClick={() => {
                            if (!processing) onConfirm();
                        }}
                        disabled={processing}
                        aria-busy={processing}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D91B5C] px-4 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE164F] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        <span>Log out</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={processing}
                        className="w-full cursor-pointer rounded-xl border border-[#F3DCE4] bg-white px-4 py-3.5 text-sm font-semibold text-[#524E50] transition-colors hover:bg-[#FDF2F5] hover:text-[#1E1E1E] disabled:cursor-not-allowed disabled:opacity-60"
                        autoFocus
                    >
                        Batal
                    </button>
                </div>
            </div>
        </PopupDialog>
    );
}
