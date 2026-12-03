import React, { useEffect } from 'react';

export interface PopupDialogProps {
    isOpen: boolean;
    onClose: () => void;
    labelledBy?: string;
    maxWidthClassName?: string;
    children: React.ReactNode;
}

export function PopupDialog({
    isOpen,
    onClose,
    labelledBy,
    maxWidthClassName = 'max-w-[440px]',
    children,
}: PopupDialogProps) {
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };

        document.addEventListener('keydown', handleKeyDown);
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = '';
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1.5px]"
            onClick={onClose}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full ${maxWidthClassName}`}
            >
                {children}
            </div>
        </div>
    );
}
