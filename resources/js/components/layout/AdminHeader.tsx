import { Link } from "@inertiajs/react";
import { Menu } from "lucide-react";

interface AdminHeaderProps {
    onOpenSidebar?: () => void;
}

export function AdminHeader({ onOpenSidebar }: AdminHeaderProps) {
    return (
        <header className="sticky top-0 z-40 border-b border-[#F3E8EC] bg-white">
            <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-0">
                <div className="flex items-center">
                    {/* Kolom kiri sejajar dengan lebar sidebar desktop */}
                    <div className="flex items-center gap-3 lg:w-60 lg:border-r lg:border-[#F3E8EC] lg:px-6">
                        <button
                            type="button"
                            onClick={onOpenSidebar}
                            aria-label="Buka menu"
                            className="rounded-lg p-1.5 text-[#706F6C] transition hover:bg-[#FDF2F5] hover:text-[#1B1B18] lg:hidden"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                        <Link
                            href="/admin/toko"
                            className="text-2xl font-bold tracking-tight text-[#1B1B18]"
                        >
                            pacotta
                        </Link>
                    </div>

                    {/* Label Ruang Penjual */}
                    <div className="hidden pl-8 sm:block">
                        <span className="text-[11px] font-bold tracking-wider text-[#E11D48] uppercase">
                            RUANG PENJUAL
                        </span>
                    </div>
                </div>

                {/* Info Toko di kanan atas */}
                <div className="flex items-center pr-0 sm:pr-2 lg:pr-8">
                    <span className="text-xs font-medium text-[#706F6C]">
                        Toko Pacotta{" "}
                        <span className="mx-1 text-[#D6D3D1]">/</span>{" "}
                        Administrator
                    </span>
                </div>
            </div>
        </header>
    );
}
