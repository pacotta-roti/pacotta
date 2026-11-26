import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface SelectOption {
    value: string;
    label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    error?: string;
    helperText?: string;
    options: SelectOption[];
    placeholder?: string;
}

export function Select({
    className,
    label,
    error,
    helperText,
    options,
    placeholder,
    id,
    ...props
}: SelectProps) {
    const selectId = id || label?.toLowerCase().replace(/\s+/g, "-");

    return (
        <div className="w-full space-y-1">
            {label && (
                <label
                    htmlFor={selectId}
                    className="block text-sm font-medium text-[#4A2C1A] dark:text-[#E9D7C2]"
                >
                    {label}
                </label>
            )}
            <select
                id={selectId}
                className={cn(
                    "flex w-full rounded-md border border-[#D4C3B3] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1B1B18] focus:outline-none focus:ring-2 focus:ring-[#8B4513] focus:border-transparent dark:bg-[#161615] dark:border-[#3E3E3A] dark:text-[#EDEDEC]",
                    error && "border-[#DC2626] focus:ring-[#DC2626]",
                    className
                )}
                {...props}
                defaultValue={placeholder ? "" : undefined}
            >
                {placeholder && <option value="">{placeholder}</option>}
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
            {error && (
                <p className="text-sm text-[#DC2626] dark:text-[#FF4433]">{error}</p>
            )}
            {helperText && !error && (
                <p className="text-sm text-[#706F6C] dark:text-[#A1A09A]">{helperText}</p>
            )}
        </div>
    );
}
