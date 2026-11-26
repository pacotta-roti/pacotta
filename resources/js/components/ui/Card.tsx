import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
    padding?: "none" | "sm" | "md" | "lg";
}

export function Card({
    className,
    padding = "md",
    children,
    ...props
}: CardProps) {
    const paddingStyles = {
        none: "",
        sm: "p-4",
        md: "p-6",
        lg: "p-8",
    };

    return (
        <div
            className={cn(
                "rounded-xl border border-[#D4C3B3] bg-[#FFFFFF] shadow-sm dark:border-[#3E3E3A] dark:bg-[#161615]",
                paddingStyles[padding],
                className
            )}
            {...props}
        >
            {children}
        </div>
    );
}

export interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {}
export function CardHeader({ className, children, ...props }: CardHeaderProps) {
    return (
        <div
            className={cn("flex flex-col space-y-1.5 pb-6", className)}
            {...props}
        >
            {children}
        </div>
    );
}

export interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {}
export function CardTitle({ className, children, ...props }: CardTitleProps) {
    return (
        <h3
            className={cn("text-2xl font-semibold leading-none tracking-tight text-[#1B1B18] dark:text-[#EDEDEC]", className)}
            {...props}
        >
            {children}
        </h3>
    );
}

export interface CardDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {}
export function CardDescription({ className, children, ...props }: CardDescriptionProps) {
    return (
        <p
            className={cn("text-sm text-[#706F6C] dark:text-[#A1A09A]", className)}
            {...props}
        >
            {children}
        </p>
    );
}

export interface CardContentProps extends HTMLAttributes<HTMLDivElement> {}
export function CardContent({ className, children, ...props }: CardContentProps) {
    return (
        <div className={cn("pt-0", className)} {...props}>
            {children}
        </div>
    );
}

export interface CardFooterProps extends HTMLAttributes<HTMLDivElement> {}
export function CardFooter({ className, children, ...props }: CardFooterProps) {
    return (
        <div
            className={cn("mt-6 flex items-center space-x-2", className)}
            {...props}
        >
            {children}
        </div>
    );
}
