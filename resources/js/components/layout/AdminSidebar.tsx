import { Link } from '@inertiajs/react';
import {
    LayoutDashboard,
    ShoppingBag,
    Store,
    User,
    LogOut,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface AdminSidebarItem {
    href: string;
    label: string;
    icon: React.ElementType;
}

const sidebarItems: AdminSidebarItem[] = [
    { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/admin/pesanan', label: 'Daftar Pesanan', icon: ShoppingBag },
    { href: '/admin/toko', label: 'Kelola Toko', icon: Store },
    { href: '/admin/profile', label: 'Profile', icon: User },
];

function isActiveRoute(href: string): boolean {
    if (href === '/admin') {
        return window.location.pathname === '/admin';
    }
    return window.location.pathname.startsWith(href);
}

export function AdminSidebar() {
    return (
        <aside className="fixed inset-y-0 left-0 z-50 w-64 -translate-x-full transform border-r border-[#D4C3B3] bg-[#FFFFFF] transition-transform duration-300 lg:relative lg:translate-x-0 dark:border-[#1F2937] dark:bg-[#111827]">
            <div className="flex h-16 items-center justify-between px-4">
                <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#8B4513] text-white">
                        <span className="text-sm font-bold">TK</span>
                    </div>
                    <span className="text-lg font-bold text-[#1B1B18] dark:text-[#EDEDEC]">
                        Admin
                    </span>
                </div>
                <button className="rounded-md p-1.5 text-[#4A2C1A] hover:bg-[#F5E6D3] lg:hidden dark:text-[#E9D7C2] dark:hover:bg-[#1F2937]">
                    <LogOut className="h-5 w-5" />
                </button>
            </div>

            <nav className="flex flex-1 flex-col space-y-1 p-4">
                {sidebarItems.map((item) => {
                    const Icon = item.icon;
                    const active = isActiveRoute(item.href);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                                active
                                    ? 'bg-[#F5E6D3] text-[#8B4513]'
                                    : 'text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:bg-[#1F2937] dark:hover:text-[#E5E7EB]',
                            )}
                        >
                            <Icon className="h-4 w-4" />
                            {item.label}
                        </Link>
                    );
                })}
            </nav>
        </aside>
    );
}
