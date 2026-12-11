// src/components/layout/AdminLayout.tsx
import { Link, router, usePage } from '@inertiajs/react';
import { CakeSlice, ClipboardList, Store } from 'lucide-react';
import React from 'react';
import { AccountMenu } from '@/components/layout/AccountMenu';

export interface AdminLayoutProps {
    children: React.ReactNode;
    activeSection: 'kelola-toko' | 'daftar-pesanan' | 'kelola-menu';
}

export function AdminLayout({ children, activeSection }: AdminLayoutProps) {
    const { url } = usePage();

    const menuItems: {
        key: AdminLayoutProps['activeSection'];
        label: string;
        mobileLabel: string;
        href: string;
        icon: React.ComponentType<{
            className?: string;
            strokeWidth?: number;
        }>;
    }[] = [
        {
            key: 'kelola-toko',
            label: 'Kelola toko',
            mobileLabel: 'Toko',
            href: '/admin/kelola-toko',
            icon: Store,
        },
        {
            key: 'daftar-pesanan',
            label: 'Daftar pesanan',
            mobileLabel: 'Pesanan',
            href: '/admin/daftar-pesanan',
            icon: ClipboardList,
        },
        {
            key: 'kelola-menu',
            label: 'Kelola menu',
            mobileLabel: 'Menu',
            href: '/admin/kelola-menu',
            icon: CakeSlice,
        },
    ];

    const isItemActive = (item: (typeof menuItems)[number]) => {
        if (url.includes('kelola-toko')) return item.key === 'kelola-toko';
        if (url.includes('daftar-pesanan'))
            return item.key === 'daftar-pesanan';
        if (url.includes('kelola-menu')) return item.key === 'kelola-menu';
        return item.key === activeSection;
    };

    const handleLogout = () => {
        router.post('/admin/logout');
    };

    return (
        <div className="min-h-screen bg-[#FFFCFD] font-sans text-[#1E1E1E] antialiased">
            {/* Top Bar */}
            <header className="sticky top-0 z-30 border-b border-[#F5ECEF] bg-white">
                <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-7">
                    <div className="flex items-baseline gap-4 sm:gap-6">
                        <Link
                            href="/admin/kelola-toko"
                            className="text-2xl font-bold tracking-tight text-[#1E1E1E]"
                        >
                            pacotta
                        </Link>
                        <span className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
                            RUANG PENJUAL
                        </span>
                    </div>

                    <div className="flex items-center gap-4">
                        <p className="hidden text-xs text-[#8A8A8E] lg:block">
                            Toko Pacotta / Administrator
                        </p>
                        <AccountMenu
                            loginHref="/admin/login"
                            loginLabel="Portal Admin"
                            logoutHref="/admin/logout"
                            passwordHref="/admin/password"
                        />
                    </div>
                </div>
            </header>

            <div className="mx-auto flex max-w-[1440px]">
                {/* Desktop Sidebar */}
                <aside className="hidden min-h-[calc(100vh-4rem)] w-[210px] shrink-0 flex-col justify-between border-r border-[#F6ECEF] bg-white px-4 py-6 lg:flex">
                    {/* Navigasi Utama */}
                    <nav
                        aria-label="Menu ruang penjual"
                        className="space-y-1.5"
                    >
                        {menuItems.map((item) => {
                            const active = isItemActive(item);
                            return (
                                <Link
                                    key={item.key}
                                    href={item.href}
                                    className={`block rounded-xl px-3.5 py-2.5 text-xs font-medium transition-colors ${
                                        active
                                            ? 'bg-[#FDF2F5] font-semibold text-[#D91B5C]'
                                            : 'text-[#524E50] hover:bg-[#FAF6F7] hover:text-[#1E1E1E]'
                                    }`}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Bagian Bawah Sidebar */}
                    <div className="space-y-5 pt-8">
                        <div>
                            <p className="px-3 text-[10px] font-bold tracking-[0.08em] text-[#9A9497] uppercase">
                                ADMIN PACOTTA
                            </p>

                            <div className="mt-3 space-y-2.5 px-3">
                                <Link
                                    href="/"
                                    className="block text-xs text-[#524E50] transition-colors hover:text-[#1E1E1E]"
                                >
                                    Kembali ke toko ↗
                                </Link>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="block cursor-pointer text-left text-xs font-medium text-[#D91B5C] transition-colors hover:text-[#B5144B]"
                                >
                                    Keluar
                                </button>
                            </div>
                        </div>

                        <div className="rounded-2xl bg-[#FDF2F5] p-4">
                            <p className="text-xs leading-relaxed text-[#7A7275]">
                                Sedikit manis,
                                <br />
                                banyak cerita.
                            </p>
                        </div>
                    </div>
                </aside>

                {/* Main Content Area */}
                <main className="min-w-0 flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:py-7">
                    {children}
                </main>
            </div>

            {/* Mobile Bottom Navigation Khusus Admin */}
            <nav
                aria-label="Navigasi bawah admin"
                className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#F3ECEF] bg-white/95 backdrop-blur lg:hidden"
            >
                <div className="grid h-16 grid-cols-3 items-center">
                    {menuItems.map((item) => {
                        const Icon = item.icon;
                        const active = isItemActive(item);
                        return (
                            <Link
                                key={item.key}
                                href={item.href}
                                className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors ${
                                    active
                                        ? 'font-semibold text-[#D91B5C]'
                                        : 'text-[#787880] hover:text-[#1E1E1E]'
                                }`}
                            >
                                <Icon
                                    className="h-5 w-5"
                                    strokeWidth={active ? 2.2 : 1.8}
                                />
                                <span>{item.mobileLabel}</span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
}
