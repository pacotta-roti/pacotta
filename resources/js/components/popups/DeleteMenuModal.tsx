// js/components/popups/DeleteMenuModal.tsx
import React, { useEffect } from "react";
import type { AdminMenuItem } from "@/data/adminDummy";

export interface DeleteMenuModalProps {
    menu: AdminMenuItem | null;
    onClose: () => void;
    onConfirm: (menuId: string) => void;
}

export function DeleteMenuModal({
    menu,
    onClose,
    onConfirm,
}: DeleteMenuModalProps) {
    useEffect(() => {
        if (!menu) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [menu, onClose]);

    if (!menu) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-menu-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[1px]"
            onClick={onClose}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[440px] rounded-[24px] bg-white px-7 py-9 text-center shadow-xl sm:px-9"
            >
                <h2
                    id="delete-menu-modal-title"
                    className="text-xl leading-snug font-bold text-[#1E1E1E]"
                >
                    Apakah anda yakin ingin
                    <br />
                    menghapus menu ?
                </h2>

                <div className="mt-7 space-y-3">
                    <button
                        type="button"
                        onClick={() => onConfirm(menu.id)}
                        className="w-full cursor-pointer rounded-xl bg-[#D91B5C] py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE164F] active:scale-[0.99]"
                    >
                        Iya
                    </button>

                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full cursor-pointer rounded-xl bg-[#272727] py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E1E1E] active:scale-[0.99]"
                    >
                        Tidak
                    </button>
                </div>
            </div>
        </div>
    );
}
