import { X } from 'lucide-react';
import React, { useEffect, useState } from 'react';

const TRANSITION_MS = 300;

export interface BottomSheetProps {
    open: boolean;
    onClose: () => void;
    title?: string;
    labelledBy?: string;
    children: React.ReactNode;
}

export function BottomSheet({
    open,
    onClose,
    title,
    labelledBy,
    children,
}: BottomSheetProps) {
    const [mounted, setMounted] = useState(open);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        let frame = 0;
        let timeout = 0;

        if (open) {
            setMounted(true);
            frame = window.requestAnimationFrame(() => {
                frame = window.requestAnimationFrame(() => setVisible(true));
            });
        } else {
            setVisible(false);
            timeout = window.setTimeout(() => setMounted(false), TRANSITION_MS);
        }

        return () => {
            window.cancelAnimationFrame(frame);
            window.clearTimeout(timeout);
        };
    }, [open]);

    useEffect(() => {
        if (!open) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };

        const previousOverflow = document.body.style.overflow;
        document.addEventListener('keydown', handleKeyDown);
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [open, onClose]);

    if (!mounted) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            className="fixed inset-0 z-50 lg:hidden"
            onClick={onClose}
        >
            <div
                aria-hidden="true"
                className={`absolute inset-0 bg-black/40 backdrop-blur-[1.5px] transition-opacity duration-300 ${
                    visible ? 'opacity-100' : 'opacity-0'
                }`}
            />

            <div
                onClick={(e) => e.stopPropagation()}
                className={`absolute inset-x-0 bottom-0 max-h-[90dvh] overflow-y-auto rounded-t-[24px] bg-white shadow-xl transition-transform duration-300 ease-out ${
                    visible ? 'translate-y-0' : 'translate-y-full'
                }`}
            >
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#F8EEF1] bg-white px-5 py-4">
                    {title ? (
                        <p
                            id={labelledBy}
                            className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase"
                        >
                            {title}
                        </p>
                    ) : (
                        <span />
                    )}

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup"
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#F3DCE4] bg-white text-[#D91B5C] transition-colors hover:bg-[#FDF2F5]"
                    >
                        <X className="h-4 w-4" strokeWidth={2.2} />
                    </button>
                </div>

                <div className="px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
                    {children}
                </div>
            </div>
        </div>
    );
}
