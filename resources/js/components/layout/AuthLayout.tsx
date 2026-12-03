// src/components/layout/AuthLayout.tsx
import { Link } from "@inertiajs/react";
import React from "react";

export interface AuthLayoutProps {
    children: React.ReactNode;
    eyebrow?: string;
    title: React.ReactNode;
    subtitle: string;
    heroTitle?: React.ReactNode;
    heroSubtitle?: React.ReactNode;
    showMobilePromoCard?: boolean;
}

const navItems = [
    { label: "KATALOG", href: "/" },
    { label: "KERANJANG", href: "/keranjang" },
    { label: "LACAK PESANAN", href: "/lacak-pesanan" },
];

export function AuthLayout({
    children,
    eyebrow = "AKUN KONSUMEN",
    title,
    subtitle,
    heroTitle = (
        <>
            Momen manismu,
            <br />
            selalu di sini.
        </>
    ),
    heroSubtitle = (
        <>
            Kembali ke kue favorit dan cerita yang belum selesai.
            <br />
            Pesan dengan mudah, rayakan dengan sepenuh hati.
        </>
    ),
    showMobilePromoCard = true,
}: AuthLayoutProps) {
    return (
        <div className="flex min-h-screen flex-col bg-white font-sans text-[#1E1E1E] antialiased">
            {/* Header */}
            <header className="sticky top-0 z-40 border-b border-[#F5ECEF] bg-white/95 backdrop-blur">
                <div className="relative mx-auto flex h-16 max-w-[1280px] items-center justify-between px-5 sm:px-6 lg:h-[72px] lg:px-10">
                    <Link
                        href="/"
                        className="text-2xl font-bold tracking-tight text-[#1E1E1E]"
                    >
                        pacotta
                    </Link>

                    {/* Desktop Center Nav */}
                    <nav
                        aria-label="Navigasi utama"
                        className="hidden items-center gap-10 md:absolute md:left-1/2 md:flex md:-translate-x-1/2"
                    >
                        {navItems.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className="text-[11px] font-semibold tracking-[0.08em] text-[#8A8A8E] uppercase transition-colors hover:text-[#1E1E1E]"
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>
                </div>
            </header>

            {/* Main Content */}
            <main className="mx-auto flex w-full max-w-[1280px] flex-1 items-start px-5 py-8 sm:px-6 lg:items-center lg:px-10 lg:py-12">
                <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
                    {/* Kolom Kiri Desktop: Editorial Blush Panel */}
                    <section className="hidden lg:col-span-6 lg:block">
                        <div className="rounded-[28px] bg-[#FDF2F5] p-9 xl:p-11">
                            <p className="text-[10px] font-bold tracking-[0.12em] text-[#D91B5C] uppercase">
                                DIBUAT DENGAN HATI, DINIKMATI PERLAHAN.
                            </p>

                            <h2 className="mt-4 text-[40px] leading-[1.12] font-normal tracking-tight text-[#1E1E1E] xl:text-[44px]">
                                {heroTitle}
                            </h2>

                            <p className="mt-4 text-sm leading-relaxed text-[#7A7275]">
                                {heroSubtitle}
                            </p>

                            <div className="mt-7 overflow-hidden rounded-2xl bg-[#F4ECEA]">
                                <img
                                    src="/images/strawberry-shortcake.png"
                                    alt="Kue artisan pacotta"
                                    className="aspect-[16/11] w-full object-cover"
                                />
                            </div>

                            <div className="mt-6">
                                <p className="text-lg font-medium text-[#1E1E1E]">
                                    Manisnya dibuat pelan-pelan.
                                </p>
                                <p className="mt-1 text-xs text-[#8E8588]">
                                    Kue segar · Topping personal · Momen
                                    istimewa
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* Kolom Kanan Desktop / Full-width Mobile: Form Card */}
                    <section className="w-full lg:col-span-6">
                        <div className="mx-auto w-full max-w-[440px] lg:rounded-[28px] lg:border lg:border-[#F5ECEF] lg:bg-white lg:p-9 lg:shadow-[0_2px_20px_rgba(217,27,92,0.03)] xl:p-10">
                            <p className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
                                {eyebrow}
                            </p>

                            <h1 className="mt-2.5 text-[34px] leading-[1.15] font-normal tracking-tight text-[#1E1E1E] lg:text-[28px] lg:font-medium">
                                {title}
                            </h1>

                            <p className="mt-2 text-sm leading-relaxed text-[#7A7275] lg:text-xs">
                                {subtitle}
                            </p>

                            <div className="mt-7">{children}</div>
                        </div>

                        {/* Promo Card Khusus Mobile (Login, Lupa Password, Reset Password) */}
                        {showMobilePromoCard && (
                            <div className="mx-auto mt-8 w-full max-w-[440px] rounded-2xl bg-[#FDF2F5] px-6 py-5 lg:hidden">
                                <p className="text-base font-medium text-[#1E1E1E]">
                                    Manisnya dibuat pelan-pelan.
                                </p>
                                <p className="mt-1.5 text-xs leading-relaxed text-[#7A7275]">
                                    Kue segar, sentuhan personal,
                                    <br />
                                    untuk setiap momen istimewa.
                                </p>
                            </div>
                        )}
                    </section>
                </div>
            </main>

            {/* Footer */}
            <footer className="border-t border-[#F5ECEF] bg-white">
                {/* Desktop Footer */}
                <div className="mx-auto hidden max-w-[1280px] items-center justify-between px-6 py-7 lg:flex lg:px-10">
                    <p className="text-base font-medium text-[#1E1E1E]">
                        Manisnya dibuat pelan-pelan.
                    </p>
                    <p className="text-xs text-[#8E8588]">
                        pacotta / dari dapur, dengan cinta
                    </p>
                </div>

                {/* Mobile Footer */}
                <div className="px-5 py-6 text-center lg:hidden">
                    <p className="text-xs text-[#8E8588]">
                        pacotta / dari dapur, dengan cinta
                    </p>
                </div>
            </footer>
        </div>
    );
}
