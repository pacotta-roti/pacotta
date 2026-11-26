import type { ComponentPropsWithoutRef } from 'react';
import { AdminSidebar } from '@/components/layout/AdminSidebar';
import { AdminHeader } from '@/components/layout/AdminHeader';

type AdminLayoutProps = ComponentPropsWithoutRef<'div'> & {
    children: React.ReactNode;
};

export default function AdminLayout({ children, ...props }: AdminLayoutProps) {
    return (
        <div
            className="flex h-screen flex-col bg-[#F9FAFB] text-[#111827]"
            {...props}
        >
            <AdminHeader />
            <div className="relative flex-1">
                <AdminSidebar />
                <main className="flex-1 overflow-y-auto p-6 sm:p-8 lg:p-8 lg:pl-64">
                    {children}
                </main>
            </div>
        </div>
    );
}
