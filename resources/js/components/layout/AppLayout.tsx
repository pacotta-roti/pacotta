import type { ComponentPropsWithoutRef } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

type AppLayoutProps = ComponentPropsWithoutRef<"div"> & {
    children: React.ReactNode;
    cartItemCount?: number;
    mobileBackHref?: string;
    hideFooter?: boolean;
};

export default function AppLayout({
    children,
    cartItemCount = 0,
    mobileBackHref,
    hideFooter = false,
    ...props
}: AppLayoutProps) {
    return (
        <div
            className="flex min-h-screen flex-col bg-white font-sans text-[#1E1E1E] antialiased"
            {...props}
        >
            <Navbar
                cartItemCount={cartItemCount}
                mobileBackHref={mobileBackHref}
            />
            <main className="flex-1">{children}</main>
            {!hideFooter && <Footer />}
        </div>
    );
}
