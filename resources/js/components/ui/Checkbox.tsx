// src/components/ui/Checkbox.tsx
import { Check, Minus } from "lucide-react";

export interface CheckboxProps {
    checked: boolean;
    indeterminate?: boolean;
    disabled?: boolean;
    onChange: (checked: boolean) => void;
    label?: string;
    id?: string;
    className?: string;
}

export function Checkbox({
    checked,
    indeterminate = false,
    disabled = false,
    onChange,
    label,
    id,
    className = "",
}: CheckboxProps) {
    const isActive = checked || indeterminate;

    return (
        <label
            htmlFor={id}
            className={`group inline-flex items-center gap-2.5 select-none ${
                disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
            } ${className}`}
        >
            <button
                id={id}
                type="button"
                role="checkbox"
                disabled={disabled}
                aria-checked={indeterminate ? "mixed" : checked}
                onClick={() => {
                    if (!disabled) onChange(!checked);
                }}
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#D91B5C]/30 focus-visible:ring-offset-2 focus-visible:outline-none ${
                    isActive
                        ? "border-[#D91B5C] bg-[#D91B5C] text-white shadow-[0_2px_6px_rgba(217,27,92,0.28)]"
                        : "border-[#DFCDD3] bg-white text-transparent group-hover:border-[#D91B5C]/70 group-hover:bg-[#FFF7FA]"
                } ${!disabled ? "active:scale-95" : ""}`}
            >
                {indeterminate ? (
                    <Minus className="h-3.5 w-3.5" strokeWidth={3} />
                ) : (
                    <Check
                        className={`h-3.5 w-3.5 transition-transform duration-150 ${
                            checked ? "scale-100" : "scale-50"
                        }`}
                        strokeWidth={3}
                    />
                )}
            </button>

            {label && (
                <span className="text-[13px] font-semibold text-[#1E1E1E] transition-colors group-hover:text-[#D91B5C]">
                    {label}
                </span>
            )}
        </label>
    );
}
