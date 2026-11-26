import { Menu, Bell, Search } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';

export function AdminHeader() {
    return (
        <header className="sticky top-0 z-40 border-b border-[#D4C3B3] bg-[#FFFFFF] dark:border-[#1F2937] dark:bg-[#111827]">
            <div className="flex items-center justify-between px-4 py-3 lg:px-8">
                <div className="flex items-center gap-4">
                    <button className="rounded-md p-2 text-[#6B7280] hover:text-[#111827] lg:hidden dark:text-[#9CA3AF] dark:hover:text-[#E5E7EB]">
                        <Menu className="h-5 w-5" />
                    </button>
                    <h1 className="text-lg font-semibold text-[#1B1B18] dark:text-[#EDEDEC]">
                        Dashboard Admin
                    </h1>
                </div>

                <div className="flex items-center gap-4">
                    <div className="hidden items-center gap-2 rounded-md border border-[#D4C3B3] bg-[#F9FAFB] px-3 py-1.5 md:flex dark:border-[#374151] dark:bg-[#1F2937]">
                        <Search className="h-4 w-4 text-[#6B7280] dark:text-[#9CA3AF]" />
                        <input
                            type="text"
                            placeholder="Cari pesanan..."
                            className="flex-1 bg-transparent text-sm text-[#111827] outline-none placeholder:text-[#6B7280] dark:text-[#E5E7EB] dark:placeholder:text-[#4B5563]"
                        />
                    </div>
                    <button className="hidden items-center gap-2 rounded-md bg-[#8B4513] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#A0522D] md:flex">
                        <Bell className="h-4 w-4" />
                        <span className="ml-1">Notifikasi</span>
                    </button>
                    <Avatar src="" alt="Admin" size="md" />
                </div>
            </div>
        </header>
    );
}
