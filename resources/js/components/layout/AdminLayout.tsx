import type { ComponentPropsWithoutRef } from "react";
import React from "react";
import { AdminSidebar } from "@/components/layout/AdminSidebar";
import { AdminHeader } from "@/components/layout/AdminHeader";

type AdminLayoutProps = ComponentPropsWithoutRef<"div"> & {
    children: React.ReactNode;
};

export default function AdminLayout({ children, ...props }: AdminLayoutProps) {
    const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);

    return (
        <div
            className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#1B1B18]"
            {...props}
        >
            <AdminHeader onOpenSidebar={() => setIsSidebarOpen(true)} />

            <div className="flex flex-1">
                <AdminSidebar
                    isOpen={isSidebarOpen}
                    onClose={() => setIsSidebarOpen(false)}
                />

                <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:px-10 lg:py-8">
                    {children}
                </main>
            </div>
        </div>
    );
}
