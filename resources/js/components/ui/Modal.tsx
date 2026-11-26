import type { HTMLAttributes } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ModalProps extends HTMLAttributes<HTMLDivElement> {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    size?: "sm" | "md" | "lg" | "xl";
}

export function Modal({
    isOpen,
    onClose,
    title,
    size = "md",
    children,
    className,
    ...props
}: ModalProps) {
    if (!isOpen) return null;

    const sizeStyles = {
        sm: "max-w-sm",
        md: "max-w-md",
        lg: "max-w-lg",
        xl: "max-w-xl",
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center"
            aria-modal="true"
            role="dialog"
            {...props}
        >
            <div
                className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            />
            <div
                className={cn(
                    "fixed left-[50%] top-[50%] z-50 w-full p-6 translate-x-[-50%] translate-y-[-50%] rounded-xl border border-[#D4C3B3] bg-[#FFFFFF] shadow-xl dark:border-[#3E3E3A] dark:bg-[#161615]",
                    sizeStyles[size],
                    className
                )}
            >
                {title && (
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-[#1B1B18] dark:text-[#EDEDEC]">
                            {title}
                        </h3>
                        <button
                            onClick={onClose}
                            className="rounded-md p-1.5 text-[#706F6C] hover:text-[#DC2626] dark:text-[#A1A09A] dark:hover:text-[#FF4433] transition-colors"
                            aria-label="Close"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}
                <div className={cn("space-y-4", title && "pb-4 border-b border-[#D4C3B3] dark:border-[#3E3E3A]")}>
                    {children}
                </div>
            </div>
        </div>
    );
}
