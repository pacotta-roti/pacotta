import type { ComponentPropsWithoutRef } from 'react';

type GuestLayoutProps = ComponentPropsWithoutRef<'div'> & {
    children: React.ReactNode;
};

export default function GuestLayout({ children, ...props }: GuestLayoutProps) {
    return (
        <div
            className="flex min-h-screen flex-col bg-[#FFFFFF] text-[#1B1B18] dark:bg-[#0A0A0A] dark:text-[#EDEDEC]"
            {...props}
        >
            {children}
        </div>
    );
}
