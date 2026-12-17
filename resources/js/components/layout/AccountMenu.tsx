import { Link, router, useForm, usePage } from '@inertiajs/react';
import { ChevronDown, LogOut, Settings, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { ConfirmLogoutModal } from '@/components/popups/ConfirmLogoutModal';
import type { Auth } from '@/types';

export interface AccountMenuProps {
    /** Endpoint logout yang sudah tersedia di backend. */
    logoutHref?: string;
    /** Halaman masuk untuk pengguna yang belum login. */
    loginHref?: string;
    loginLabel?: string;
    /** Halaman pengaturan akun customer. */
    settingsHref?: string;
    /** Endpoint ganti password yang sudah tersedia di backend. */
    passwordHref?: string;
}

function userInitial(name: string): string {
    return name.trim().charAt(0).toUpperCase() || 'P';
}

export function AccountMenu({
    logoutHref = '/logout',
    loginHref = '/login',
    loginLabel = 'Masuk',
    settingsHref = '/akun/pengaturan',
    passwordHref = '/akun/password',
}: AccountMenuProps) {
    const page = usePage<{ auth: Auth }>();
    const user = page.props.auth?.user ?? null;

    const isAdminPortal = passwordHref === '/admin/password';
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isLogoutConfirmationOpen, setIsLogoutConfirmationOpen] =
        useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState<string | null>(null);
    const loggingOutRef = useRef(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const menuButtonRef = useRef<HTMLButtonElement>(null);

    const { data, setData, put, processing, errors, reset, clearErrors } =
        useForm({
            current_password: '',
            password: '',
            password_confirmation: '',
        });

    useEffect(() => {
        if (!isMenuOpen) return;

        const handlePointerDown = (event: PointerEvent) => {
            if (!menuRef.current?.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setIsMenuOpen(false);
        };

        document.addEventListener('pointerdown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isMenuOpen]);

    const openSettings = () => {
        setIsMenuOpen(false);
        clearErrors();
        reset();
        setIsSettingsOpen(true);
    };

    const closeSettings = () => {
        setIsSettingsOpen(false);
        clearErrors();
        reset();
    };

    const closeLogoutConfirmation = () => {
        if (loggingOutRef.current || loggingOut) return;

        setIsLogoutConfirmationOpen(false);
        setLogoutError(null);
        menuButtonRef.current?.focus();
    };

    const openLogoutConfirmation = () => {
        setIsMenuOpen(false);
        setIsLogoutConfirmationOpen(true);
        setLogoutError(null);
    };

    const handleConfirmLogout = () => {
        if (loggingOutRef.current || loggingOut) return;

        loggingOutRef.current = true;
        setLoggingOut(true);
        setLogoutError(null);

        router.post(
            logoutHref,
            {},
            {
                onSuccess: () => {
                    setIsLogoutConfirmationOpen(false);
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

    const handlePasswordSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        put(passwordHref, {
            preserveScroll: true,
            onSuccess: () => closeSettings(),
        });
    };

    if (!user) {
        return (
            <Link
                href={loginHref}
                className="inline-flex items-center gap-2 rounded-full border border-[#F2D1DC] bg-[#FFF7FA] px-3.5 py-2 text-[11px] font-semibold text-[#D91B5C] transition-colors hover:border-[#D91B5C] hover:bg-[#FDF2F5] sm:px-4"
            >
                {loginLabel}
            </Link>
        );
    }

    return (
        <>
            <div ref={menuRef} className="relative">
                <button
                    ref={menuButtonRef}
                    type="button"
                    onClick={() => setIsMenuOpen((previous) => !previous)}
                    aria-haspopup="menu"
                    aria-expanded={isMenuOpen}
                    className="flex cursor-pointer items-center gap-2 rounded-full border border-[#F0E6E9] bg-white py-1 pr-2 pl-1 transition-colors hover:border-[#F2D1DC] hover:bg-[#FFF9FB]"
                >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#D91B5C] text-[11px] font-bold text-white">
                        {userInitial(user.name)}
                    </span>
                    <span className="hidden max-w-[120px] truncate text-[11px] font-semibold text-[#1E1E1E] sm:block">
                        {user.name}
                    </span>
                    <ChevronDown
                        className={`h-3.5 w-3.5 text-[#8A8A8E] transition-transform ${
                            isMenuOpen ? 'rotate-180' : ''
                        }`}
                    />
                </button>

                {isMenuOpen && (
                    <div
                        role="menu"
                        className="absolute top-full right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-[#F5ECEF] bg-white shadow-[0_16px_40px_rgba(30,30,30,0.12)]"
                    >
                        <div className="border-b border-[#F9EEF2] px-4 py-3">
                            <p className="truncate text-sm font-semibold text-[#1E1E1E]">
                                {user.name}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-[#8A8A8E]">
                                {user.email}
                            </p>
                            <span className="mt-2 inline-flex rounded-full bg-[#FDF2F5] px-2.5 py-1 text-[9px] font-bold tracking-[0.08em] text-[#D91B5C] uppercase">
                                {user.is_admin ? 'Administrator' : 'Pembeli'}
                            </span>
                        </div>

                        <div className="p-1.5">
                            {isAdminPortal ? (
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={openSettings}
                                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#524E50] transition-colors hover:bg-[#FAF6F7] hover:text-[#1E1E1E]"
                                >
                                    <Settings className="h-4 w-4" />
                                    Pengaturan akun
                                </button>
                            ) : (
                                <Link
                                    href={settingsHref}
                                    role="menuitem"
                                    onClick={() => setIsMenuOpen(false)}
                                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#524E50] transition-colors hover:bg-[#FAF6F7] hover:text-[#1E1E1E]"
                                >
                                    <Settings className="h-4 w-4" />
                                    Pengaturan
                                </Link>
                            )}
                            <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                    if (isAdminPortal) {
                                        setIsMenuOpen(false);
                                        router.post(logoutHref);
                                        return;
                                    }

                                    openLogoutConfirmation();
                                }}
                                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#D91B5C] transition-colors hover:bg-[#FDF2F5]"
                            >
                                <LogOut className="h-4 w-4" />
                                {isAdminPortal ? 'Keluar' : 'Log out'}
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {isAdminPortal && isSettingsOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Pengaturan akun"
                    className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1E1E1E]/40 px-4 pt-4 pb-24 backdrop-blur-sm sm:p-4"
                >
                    <div className="max-h-[75dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-3xl bg-white p-6 shadow-[0_24px_60px_rgba(30,30,30,0.18)] sm:max-h-[85dvh] sm:max-w-3xl">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
                                    {user.is_admin
                                        ? 'Akun administrator'
                                        : 'Akun pembeli'}
                                </p>
                                <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-[#1E1E1E]">
                                    Pengaturan akun
                                </h2>
                                <p className="mt-1 text-xs text-[#7A7275]">
                                    Kelola informasi akun dan kata sandimu.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeSettings}
                                aria-label="Tutup pengaturan akun"
                                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#8A8A8E] transition-colors hover:bg-[#FDF2F5] hover:text-[#D91B5C]"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="mt-5 grid gap-5 sm:grid-cols-2 sm:items-start">
                            <div className="rounded-2xl bg-[#FFF9FB] p-4">
                                <p className="text-[10px] font-semibold tracking-[0.08em] text-[#9A9497] uppercase">
                                    Nama
                                </p>
                                <p className="mt-1 text-sm font-medium text-[#1E1E1E]">
                                    {user.name}
                                </p>
                                <p className="mt-3 text-[10px] font-semibold tracking-[0.08em] text-[#9A9497] uppercase">
                                    Email
                                </p>
                                <p className="mt-1 truncate text-sm font-medium text-[#1E1E1E]">
                                    {user.email}
                                </p>
                                {user.no_whatsapp && (
                                    <>
                                        <p className="mt-3 text-[10px] font-semibold tracking-[0.08em] text-[#9A9497] uppercase">
                                            WhatsApp
                                        </p>
                                        <p className="mt-1 text-sm font-medium text-[#1E1E1E]">
                                            {user.no_whatsapp}
                                        </p>
                                    </>
                                )}
                            </div>

                            <form
                                onSubmit={handlePasswordSubmit}
                                noValidate
                                className="space-y-3.5"
                            >
                                <div>
                                    <label
                                        htmlFor="account-current-password"
                                        className="mb-1.5 block text-[11px] font-semibold text-[#1E1E1E]"
                                    >
                                        Kata sandi saat ini
                                    </label>
                                    <input
                                        id="account-current-password"
                                        type="password"
                                        autoComplete="current-password"
                                        value={data.current_password}
                                        onChange={(event) =>
                                            setData(
                                                'current_password',
                                                event.target.value,
                                            )
                                        }
                                        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#1E1E1E] focus:outline-none ${
                                            errors.current_password
                                                ? 'border-[#D91B5C]'
                                                : 'border-[#F0E6E9] focus:border-[#D91B5C]'
                                        }`}
                                    />
                                    {errors.current_password && (
                                        <p className="mt-1 text-[11px] text-[#D91B5C]">
                                            {errors.current_password}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="account-new-password"
                                        className="mb-1.5 block text-[11px] font-semibold text-[#1E1E1E]"
                                    >
                                        Kata sandi baru
                                    </label>
                                    <input
                                        id="account-new-password"
                                        type="password"
                                        autoComplete="new-password"
                                        value={data.password}
                                        onChange={(event) =>
                                            setData(
                                                'password',
                                                event.target.value,
                                            )
                                        }
                                        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#1E1E1E] focus:outline-none ${
                                            errors.password
                                                ? 'border-[#D91B5C]'
                                                : 'border-[#F0E6E9] focus:border-[#D91B5C]'
                                        }`}
                                    />
                                    {errors.password && (
                                        <p className="mt-1 text-[11px] text-[#D91B5C]">
                                            {errors.password}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="account-confirm-password"
                                        className="mb-1.5 block text-[11px] font-semibold text-[#1E1E1E]"
                                    >
                                        Ulangi kata sandi baru
                                    </label>
                                    <input
                                        id="account-confirm-password"
                                        type="password"
                                        autoComplete="new-password"
                                        value={data.password_confirmation}
                                        onChange={(event) =>
                                            setData(
                                                'password_confirmation',
                                                event.target.value,
                                            )
                                        }
                                        className="w-full rounded-xl border border-[#F0E6E9] bg-white px-3.5 py-2.5 text-sm text-[#1E1E1E] focus:border-[#D91B5C] focus:outline-none"
                                    />
                                </div>

                                <div className="flex items-center justify-end gap-2.5 pt-2">
                                    <button
                                        type="button"
                                        onClick={closeSettings}
                                        className="cursor-pointer rounded-xl border border-[#F0E6E9] px-4 py-2.5 text-xs font-medium text-[#524E50] transition-colors hover:bg-[#FAF6F7]"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="cursor-pointer rounded-xl bg-[#D91B5C] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#BE164F] disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {processing
                                            ? 'Menyimpan...'
                                            : 'Simpan sandi'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {!isAdminPortal && (
                <ConfirmLogoutModal
                    isOpen={isLogoutConfirmationOpen}
                    onClose={closeLogoutConfirmation}
                    onConfirm={handleConfirmLogout}
                    processing={loggingOut}
                    error={logoutError}
                />
            )}
        </>
    );
}
