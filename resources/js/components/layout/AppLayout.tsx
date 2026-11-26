import type { ComponentPropsWithoutRef } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

type AppLayoutProps = ComponentPropsWithoutRef<'div'> & {
    children: React.ReactNode;
};

export default function AppLayout({ children, ...props }: AppLayoutProps) {
    return (
        <div
            className="flex min-h-screen flex-col bg-[#FFFFFF] text-[#1B1B18]"
            {...props}
        >
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
        </div>
    );
}
