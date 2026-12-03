// src/components/ui/AuthInput.tsx
import React, { useState } from "react";

export interface AuthInputProps extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type"
> {
    id: string;
    label: string;
    type?: "text" | "email" | "tel" | "password";
    showPasswordToggle?: boolean;
    helperText?: string;
    error?: string;
}

export function AuthInput({
    id,
    label,
    type = "text",
    showPasswordToggle = false,
    helperText,
    error,
    className = "",
    ...props
}: AuthInputProps) {
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);

    const isPasswordField = type === "password";
    const resolvedType =
        isPasswordField && showPasswordToggle && isPasswordVisible
            ? "text"
            : type;

    return (
        <div>
            <label
                htmlFor={id}
                className="mb-2 block text-[13px] font-semibold text-[#1E1E1E]"
            >
                {label}
            </label>

            <div className="relative">
                <input
                    id={id}
                    type={resolvedType}
                    className={`w-full rounded-2xl border bg-white px-4 py-3.5 text-sm text-[#1E1E1E] transition-colors placeholder:text-[#9E9498] focus:outline-none ${
                        showPasswordToggle && isPasswordField ? "pr-20" : ""
                    } ${
                        error
                            ? "border-[#D91B5C] ring-2 ring-[#D91B5C]/15"
                            : "border-[#F7E5EC] focus:border-[#D91B5C]"
                    } ${className}`}
                    {...props}
                />

                {isPasswordField && showPasswordToggle && (
                    <button
                        type="button"
                        onClick={() => setIsPasswordVisible((prev) => !prev)}
                        className="absolute top-1/2 right-4 -translate-y-1/2 cursor-pointer text-xs font-medium text-[#7A7275] transition-colors hover:text-[#1E1E1E]"
                    >
                        {isPasswordVisible ? "Sembunyi" : "Lihat"}
                    </button>
                )}
            </div>

            {error && (
                <p className="mt-1.5 text-[11px] text-[#D91B5C]">{error}</p>
            )}

            {helperText && !error && (
                <p className="mt-2 text-[11px] text-[#8E8588]">{helperText}</p>
            )}
        </div>
    );
}
