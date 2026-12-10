import { Trash2 } from 'lucide-react';
import React from 'react';
import { PopupDialog } from '@/components/popups/PopupDialog';

export interface ConfirmDeleteAccountModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    processing?: boolean;
    error?: string | null;
}

export function ConfirmDeleteAccountModal({
    isOpen,
    onClose,
    onConfirm,
    processing = false,
    error = null,
}: ConfirmDeleteAccountModalProps) {
    const handleClose = processing ? () => undefined : onClose;

    return (
        <PopupDialog
            isOpen={isOpen}
            onClose={handleClose}
            labelledBy="confirm-delete-account-modal-title"
        >
            <div className="rounded-[24px] border border-[#F5E3EA] bg-white p-6 shadow-xl sm:p-7">
                <div className="text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FDF2F5] text-[#D91B5C]">
                        <Trash2 className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h2
                        id="confirm-delete-account-modal-title"
                        className="mt-4 text-xl leading-snug font-bold text-[#1E1E1E]"
                    >
                        Hapus Akun
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#7A7275]">
                        Apakah Anda yakin ingin menghapus akun?
                    </p>
                    <p className="mt-3 rounded-xl bg-[#FAF6F7] px-3 py-2.5 text-xs leading-relaxed text-[#524E50]">
                        Akun akan dinonaktifkan dan Anda akan logout. Riwayat
                        pesanan yang wajib disimpan tidak akan dihapus atau
                        diubah.
                    </p>
                </div>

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
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        <span>Hapus Akun</span>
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
