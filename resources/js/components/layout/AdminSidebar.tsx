import { Link, usePage } from "@inertiajs/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface AdminSidebarItem {
    href: string;
    label: string;
}

interface AdminSidebarProps {
    isOpen?: boolean;
    onClose?: () => void;
}

const sidebarItems: AdminSidebarItem[] = [
    { href: "/admin/toko", label: "Kelola toko" },
    { href: "/admin/pesanan", label: "Daftar pesanan" },
];

export function AdminSidebar({ isOpen = false, onClose }: AdminSidebarProps) {
    const { url } = usePage();
    const currentPath = (url ?? window.location.pathname).split("?")[0];

    const isActiveRoute = (href: string) =>
        currentPath === href || currentPath.startsWith(`${href}/`);

    const sidebarContent = (
        <div className="flex h-full flex-col justify-between bg-white px-4 py-6">
            {/* Menu Utama */}
            <nav className="space-y-1.5">
                {sidebarItems.map((item) => {
                    const active = isActiveRoute(item.href);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={onClose}
                            className={cn(
                                "block rounded-xl px-4 py-2.5 text-sm transition-colors",
                                active
                                    ? "bg-[#FDF2F5] font-semibold text-[#E11D48]"
                                    : "font-medium text-[#1B1B18] hover:bg-[#FFF9FA] hover:text-[#E11D48]",
                            )}
                        >
                            {item.label}
                        </Link>
                    );
                })}
            </nav>

            {/* Bagian Bawah Sidebar */}
            <div className="space-y-5 px-2">
                <div className="space-y-3 border-t border-[#F3E8EC] pt-5">
                    <p className="text-[10px] font-bold tracking-wider text-[#706F6C] uppercase">
                        ADMIN PACOTTA
                    </p>

                    <Link
                        href="/"
                        onClick={onClose}
                        className="flex items-center gap-1.5 text-xs font-medium text-[#1B1B18] transition hover:text-[#E11D48]"
                    >
                        <span>Kembali ke toko</span>
                        <svg
                            className="h-3 w-3 text-[#706F6C]"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <line x1="7" y1="17" x2="17" y2="7" />
                            <polyline points="7 7 17 7 17 17" />
                        </svg>
                    </Link>

                    <Link
                        href="/logout"
                        method="post"
                        as="button"
                        onClick={onClose}
                        className="block cursor-pointer text-left text-xs font-medium text-[#E11D48] transition hover:text-[#BE123C]"
                    >
                        Keluar
                    </Link>
                </div>

                {/* Kartu Tagline Bawah */}
                <div className="rounded-2xl bg-[#FDF2F5] px-4 py-4">
                    <p className="text-xs leading-relaxed text-[#706F6C]">
                        Sedikit manis,
                        <br />
                        banyak cerita.
                    </p>
                </div>
            </div>
        </div>
    );

    return (
        <>
            {/* Sidebar Desktop */}
            <aside className="hidden w-60 shrink-0 border-r border-[#F3E8EC] bg-white lg:block">
                <div className="sticky top-16 h-[calc(100vh-4rem)]">
                    {sidebarContent}
                </div>
            </aside>

            {/* Drawer Sidebar Mobile */}
            {isOpen && (
                <div className="fixed inset-0 z-50 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-black/25 backdrop-blur-[1px]"
                        onClick={onClose}
                    />
                    <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col border-r border-[#F3E8EC] bg-white shadow-xl">
                        <div className="flex h-16 items-center justify-between border-b border-[#F3E8EC] px-5">
                            <span className="text-xl font-bold tracking-tight text-[#1B1B18]">
                                pacotta
                            </span>
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Tutup menu"
                                className="rounded-lg p-1.5 text-[#706F6C] hover:bg-[#FDF2F5] hover:text-[#1B1B18]"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto">
                            {sidebarContent}
                        </div>
                    </aside>
                </div>
            )}
        </>
    );
}
