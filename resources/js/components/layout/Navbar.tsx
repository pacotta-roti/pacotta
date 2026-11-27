// src/components/layout/Navbar.tsx
import { Link, usePage } from "@inertiajs/react";
import { Home, ShoppingCart, Package } from "lucide-react";

export interface NavbarProps {
    cartItemCount?: number;
}

export function Navbar({ cartItemCount = 0 }: NavbarProps) {
    const { url } = usePage();

    const isActive = (path: string) => {
        if (path === "/") return url === "/" || url.startsWith("/katalog");
        return url.startsWith(path);
    };

    const navItems = [
        { label: "KATALOG", mobileLabel: "Beranda", href: "/", icon: Home },
        {
            label: "KERANJANG",
            mobileLabel: "Keranjang",
            href: "/keranjang",
            icon: ShoppingCart,
        },
        {
            label: "LACAK PESANAN",
            mobileLabel: "Lacak",
            href: "/lacak-pesanan",
            icon: Package,
        },
    ];

    return (
        <>
            {/* Top Navbar (Desktop & Mobile) */}
            <header className="sticky top-0 z-40 border-b border-[#F2F2F2] bg-white/95 backdrop-blur">
                <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:h-[72px] lg:px-10">
                    {/* Brand Wordmark */}
                    <Link
                        href="/"
                        className="text-2xl font-bold tracking-tight text-[#1E1E1E]"
                    >
                        pacotta
                    </Link>

                    {/* Desktop Center Navigation */}
                    <nav className="hidden items-center gap-10 md:flex">
                        {navItems.map((item) => {
                            const active = isActive(item.href);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`text-[11px] font-semibold tracking-[0.08em] uppercase transition-colors ${
                                        active
                                            ? "text-[#D91B5C]"
                                            : "text-[#8A8A8E] hover:text-[#1E1E1E]"
                                    }`}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Right Cart Pill */}
                    <Link
                        href="/keranjang"
                        className="inline-flex items-center gap-1.5 rounded-full text-xs font-medium text-[#1E1E1E] transition-colors md:border md:border-[#EBEBEB] md:bg-white md:px-4 md:py-2 md:hover:border-[#D91B5C]/40 md:hover:text-[#D91B5C]"
                    >
                        <span>Keranjang</span>
                        <span className="text-[#9A9A9A]">·</span>
                        <span>{cartItemCount}</span>
                    </Link>
                </div>
            </header>

            {/* Mobile Bottom Navigation Bar */}
            <nav
                aria-label="Navigasi bawah"
                className="fixed right-0 bottom-0 left-0 z-50 border-t border-[#EFEFEF] bg-white/95 backdrop-blur md:hidden"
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
                                        ? "text-[#D91B5C]"
                                        : "text-[#787880] hover:text-[#1E1E1E]"
                                }`}
                            >
                                <div className="relative">
                                    <Icon
                                        className="h-5 w-5"
                                        strokeWidth={active ? 2.2 : 1.8}
                                    />
                                    {item.href === "/keranjang" &&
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
