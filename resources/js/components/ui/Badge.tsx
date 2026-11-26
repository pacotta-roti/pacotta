import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
    | "default"
    | "success"
    | "warning"
    | "error"
    | "info"
    | "dibuat"
    | "diterima"
    | "diproses"
    | "dikirim"
    | "diambil"
    | "selesai";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    variant?: BadgeVariant;
}

const badgeVariants: Record<BadgeVariant, string> = {
    default: "bg-[#F5E6D3] text-[#4A2C1A]",
    success: "bg-[#DCFCE7] text-[#166534]",
    warning: "bg-[#FEF3C7] text-[#92400E]",
    error: "bg-[#FEE2E2] text-[#991B1B]",
    info: "bg-[#DBEAFE] text-[#1E40AF]",
    dibuat: "bg-[#DBEAFE] text-[#1E40AF]",
    diterima: "bg-[#DCFCE7] text-[#166534]",
    diproses: "bg-[#FEF3C7] text-[#92400E]",
    dikirim: "bg-[#E0E7FF] text-[#3730A3]",
    diambil: "bg-[#FCE7F3] text-[#9D174D]",
    selesai: "bg-[#D1D5DB] text-[#374151]",
};

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
    return (
        <span
            className={cn(
                "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                badgeVariants[variant],
                className
            )}
            {...props}
        />
    );
}
