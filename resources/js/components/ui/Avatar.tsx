import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { Image } from "lucide-react";

export interface AvatarProps extends HTMLAttributes<HTMLDivElement> {
    src?: string;
    alt?: string;
    size?: "sm" | "md" | "lg";
}

const sizeStyles = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-12 w-12 text-base",
};

export function Avatar({ className, src, alt, size = "md", ...props }: AvatarProps) {
    return (
        <div
            className={cn(
                "relative flex shrink-0 items-center justify-center rounded-full border border-[#D4C3B3] bg-[#F5E6D3] text-[#4A2C1A] font-medium",
                sizeStyles[size],
                className
            )}
            {...props}
        >
            {src ? (
                <img
                    src={src}
                    alt={alt ?? "Avatar"}
                    className="rounded-full object-cover h-full w-full"
                />
            ) : (
                <Image className="h-full w-full" />
            )}
        </div>
    );
}
