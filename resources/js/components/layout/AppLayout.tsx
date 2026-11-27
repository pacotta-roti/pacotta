// src/components/layout/AppLayout.tsx
import type { ComponentPropsWithoutRef } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

type AppLayoutProps = ComponentPropsWithoutRef<"div"> & {
    children: React.ReactNode;
    cartItemCount?: number;
};

export default function AppLayout({
    children,
    cartItemCount = 0,
    ...props
}: AppLayoutProps) {
    return (
        <div
            className="flex min-h-screen flex-col bg-white font-sans text-[#1E1E1E] antialiased"
            {...props}
        >
            <Navbar cartItemCount={cartItemCount} />
            <main className="flex-1">{children}</main>
            <Footer />
        </div>
    );
}
