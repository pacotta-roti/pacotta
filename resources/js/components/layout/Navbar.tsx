// src/components/layout/Navbar.tsx
import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Home, Package, ShoppingCart } from 'lucide-react';
import { AccountMenu } from '@/components/layout/AccountMenu';

export interface NavbarProps {
    cartItemCount?: number;
    mobileBackHref?: string;
}

export function Navbar({ cartItemCount = 0, mobileBackHref }: NavbarProps) {
    const { url } = usePage();

    const isActive = (path: string) => {
        if (path === '/') return url === '/' || url.startsWith('/katalog');
        if (path === '/keranjang') {
            return url.startsWith('/keranjang') || url.startsWith('/pemesanan');
        }
        return url.startsWith(path);
    };

    const navItems = [
        { label: 'KATALOG', mobileLabel: 'Beranda', href: '/', icon: Home },
        {
            label: 'KERANJANG',
            mobileLabel: 'Keranjang',
            href: '/keranjang',
            icon: ShoppingCart,
        },
        {
            label: 'LACAK PESANAN',
            mobileLabel: 'Lacak',
            href: '/lacak-pesanan',
            icon: Package,
        },
    ];

    return (
        <>
            <header className="sticky top-0 z-40 border-b border-[#F5ECEF] bg-white/95 backdrop-blur">
                <div className="mx-auto grid h-16 max-w-[1280px] grid-cols-[1fr_auto] items-center px-4 sm:px-6 md:grid-cols-[1fr_auto_1fr] lg:h-[72px] lg:px-10">
                    {/* Brand Wordmark */}
                    <Link
                        href="/"
                        className="justify-self-start text-2xl font-bold tracking-tight text-[#1E1E1E]"
                    >
                        pacotta
                    </Link>

                    {/* Desktop Navigation (Presisi di tengah) */}
                    <nav className="hidden items-center gap-10 justify-self-center md:flex">
                        {navItems.map((item) => {
                            const active = isActive(item.href);
                            const isCart = item.href === '/keranjang';
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] uppercase transition-colors ${
                                        active
                                            ? 'text-[#D91B5C]'
                                            : 'text-[#8A8A8E] hover:text-[#1E1E1E]'
                                    }`}
                                >
                                    <span>{item.label}</span>
                                    {isCart && cartItemCount > 0 && (
                                        <span
                                            className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#D91B5C] px-1 text-[10px] leading-none font-bold tracking-normal text-white"
                                            aria-label={`${cartItemCount} item di keranjang`}
                                        >
                                            {cartItemCount}
                                        </span>
                                    )}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="flex items-center gap-2.5 justify-self-end">
                        {/* Mobile Back Link (hanya muncul jika mobileBackHref diisi) */}
                        {mobileBackHref && (
                            <Link
                                href={mobileBackHref}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A7275] transition-colors hover:text-[#1E1E1E] md:hidden"
                            >
                                <ArrowLeft className="h-3.5 w-3.5" />
                                <span>Kembali</span>
                            </Link>
                        )}

                        {/* Pintu masuk akun: Masuk, pengaturan akun, dan keluar. */}
                        <AccountMenu />
                    </div>
                </div>
            </header>

            {/* Mobile Bottom Navigation */}
            <nav
                aria-label="Navigasi bawah"
                className="fixed right-0 bottom-0 left-0 z-50 border-t border-[#F3ECEF] bg-white/95 backdrop-blur md:hidden"
            >
                <div className="grid h-16 grid-cols-3 items-center">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const active = isActive(item.href);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors ${
                                    active
                                        ? 'text-[#D91B5C]'
                                        : 'text-[#787880] hover:text-[#1E1E1E]'
                                }`}
                            >
                                <div className="relative">
                                    <Icon
                                        className="h-5 w-5"
                                        strokeWidth={active ? 2.2 : 1.8}
                                    />
                                    {item.href === '/keranjang' &&
                                        cartItemCount > 0 && (
                                            <span className="absolute -top-1.5 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D91B5C] px-1 text-[9px] font-bold text-white">
                                                {cartItemCount}
                                            </span>
                                        )}
                                </div>
                                <span>{item.mobileLabel}</span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </>
    );
}
