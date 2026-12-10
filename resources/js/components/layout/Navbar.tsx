// src/components/layout/Navbar.tsx
import { Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Home,
    LogOut,
    Package,
    Settings,
    ShoppingCart,
    UserRound,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ConfirmLogoutModal } from '@/components/popups/ConfirmLogoutModal';

export interface NavbarProps {
    cartItemCount?: number;
    mobileBackHref?: string;
}

export function Navbar({ cartItemCount = 0, mobileBackHref }: NavbarProps) {
    const { url, props } = usePage();
    const authUser = props.auth?.user ?? null;
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const [logoutConfirmationOpen, setLogoutConfirmationOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState<string | null>(null);
    const loggingOutRef = useRef(false);
    const profileRootRef = useRef<HTMLDivElement | null>(null);
    const profileButtonRef = useRef<HTMLButtonElement | null>(null);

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

    useEffect(() => {
        if (!profileMenuOpen) return;

        const handlePointerDown = (event: MouseEvent) => {
            const target = event.target;

            if (
                target instanceof Node &&
                profileRootRef.current?.contains(target)
            ) {
                return;
            }

            setProfileMenuOpen(false);
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;

            setProfileMenuOpen(false);
            profileButtonRef.current?.focus();
        };

        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [profileMenuOpen]);

    useEffect(() => {
        setProfileMenuOpen(false);
    }, [url]);

    const closeLogoutConfirmation = () => {
        if (loggingOut) return;

        setLogoutConfirmationOpen(false);
        setLogoutError(null);
        profileButtonRef.current?.focus();
    };

    const openLogoutConfirmation = () => {
        setProfileMenuOpen(false);
        setLogoutConfirmationOpen(true);
        setLogoutError(null);
    };

    const handleConfirmLogout = () => {
        if (loggingOutRef.current || loggingOut) return;

        loggingOutRef.current = true;
        setLoggingOut(true);
        setLogoutError(null);

        router.post(
            '/logout',
            {},
            {
                onSuccess: () => {
                    setLogoutConfirmationOpen(false);
                },
                onError: () => {
                    setLogoutError('Gagal logout. Silakan coba lagi.');
                },
                onFinish: () => {
                    loggingOutRef.current = false;
                    setLoggingOut(false);
                },
            },
        );
    };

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

                    {/* Sisi kanan */}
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

                        {authUser ? (
                            <div className="relative" ref={profileRootRef}>
                                <button
                                    ref={profileButtonRef}
                                    type="button"
                                    onClick={() =>
                                        setProfileMenuOpen((open) => !open)
                                    }
                                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#F3DCE4] bg-[#FDF2F5] text-[#D91B5C] transition-colors hover:border-[#D91B5C] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D91B5C]"
                                    aria-label="Buka menu profil"
                                    aria-haspopup="menu"
                                    aria-expanded={profileMenuOpen}
                                >
                                    <UserRound
                                        className="h-4 w-4"
                                        strokeWidth={1.8}
                                        aria-hidden="true"
                                    />
                                </button>

                                {profileMenuOpen && (
                                    <div
                                        role="menu"
                                        aria-label="Menu profil"
                                        className="absolute top-full right-0 z-50 mt-2 w-48 rounded-xl border border-[#F5ECEF] bg-white p-1.5 shadow-lg"
                                    >
                                        <Link
                                            href="/akun/pengaturan"
                                            role="menuitem"
                                            onClick={() =>
                                                setProfileMenuOpen(false)
                                            }
                                            className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#524E50] transition-colors hover:bg-[#FAF6F7] hover:text-[#1E1E1E]"
                                        >
                                            <Settings
                                                className="h-4 w-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                            <span>Pengaturan</span>
                                        </Link>

                                        <button
                                            type="button"
                                            role="menuitem"
                                            onClick={openLogoutConfirmation}
                                            className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#D91B5C] transition-colors hover:bg-[#FDF2F5] hover:text-[#BE164F]"
                                        >
                                            <LogOut
                                                className="h-4 w-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                            <span>Log out</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <Link
                                href="/login"
                                className="inline-flex items-center gap-2 rounded-full border border-[#F2D1DC] bg-[#FFF7FA] px-3.5 py-2 text-[11px] font-semibold text-[#D91B5C] transition-colors hover:border-[#D91B5C] hover:bg-[#FDF2F5] sm:px-4"
                            >
                                Masuk
                            </Link>
                        )}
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

            <ConfirmLogoutModal
                isOpen={logoutConfirmationOpen}
                onClose={closeLogoutConfirmation}
                onConfirm={handleConfirmLogout}
                processing={loggingOut}
                error={logoutError}
            />
        </>
    );
}
