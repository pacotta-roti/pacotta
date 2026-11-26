import { Link } from '@inertiajs/react';
import { Menu, ShoppingCart, Search } from 'lucide-react';

export interface NavbarProps {
    cartItemCount?: number;
}

export function Navbar({ cartItemCount = 0 }: NavbarProps) {
    return (
        <nav className="sticky top-0 z-40 border-b border-[#D4C3B3] bg-[#FFFFFF]/90 backdrop-blur dark:border-[#3E3E3A] dark:bg-[#0A0A0A]/90">
            <div className="flex h-16 items-center justify-between px-4 lg:px-8">
                <div className="flex items-center gap-4">
                    <Link href="/" className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#8B4513] text-white">
                            <span className="text-sm font-bold">TK</span>
                        </div>
                        <span className="text-xl font-bold tracking-tight text-[#1B1B18] dark:text-[#EDEDEC]">
                            Toko Kue Manis
                        </span>
                    </Link>
                </div>

                <div className="hidden items-center gap-6 lg:flex">
                    <Link
                        href="/katalog"
                        className="text-sm font-medium text-[#4A2C1A] hover:text-[#8B4513] dark:text-[#E9D7C2] dark:hover:text-[#F5E6D3]"
                    >
                        Katalog
                    </Link>
                    <Link
                        href="/keranjang"
                        className="text-sm font-medium text-[#4A2C1A] hover:text-[#8B4513] dark:text-[#E9D7C2] dark:hover:text-[#F5E6D3]"
                    >
                        Keranjang
                    </Link>
                    <Link
                        href="/pemesanan"
                        className="text-sm font-medium text-[#4A2C1A] hover:text-[#8B4513] dark:text-[#E9D7C2] dark:hover:text-[#F5E6D3]"
                    >
                        Pemesanan
                    </Link>
                    <Link
                        href="/lacak-pesanan"
                        className="text-sm font-medium text-[#4A2C1A] hover:text-[#8B4513] dark:text-[#E9D7C2] dark:hover:text-[#F5E6D3]"
                    >
                        Lacak Pesanan
                    </Link>
                </div>

                <div className="flex items-center gap-3">
                    <button className="rounded-md p-2 text-[#4A2C1A] hover:text-[#8B4513] dark:text-[#E9D7C2] dark:hover:text-[#F5E6D3]">
                        <Search className="h-5 w-5" />
                    </button>
                    <Link href="/keranjang" className="relative">
                        <button className="rounded-md p-2 text-[#4A2C1A] hover:text-[#8B4513] dark:text-[#E9D7C2] dark:hover:text-[#F5E6D3]">
                            <ShoppingCart className="h-5 w-5" />
                        </button>
                        {cartItemCount > 0 && (
                            <span className="absolute top-0 right-0 flex h-3 w-3 items-center justify-center rounded-full bg-[#DC2626] text-[10px] text-white">
                                {cartItemCount}
                            </span>
                        )}
                    </Link>
                    <button className="rounded-md p-2 text-[#4A2C1A] hover:text-[#8B4513] md:hidden dark:text-[#E9D7C2] dark:hover:text-[#F5E6D3]">
                        <Menu className="h-5 w-5" />
                    </button>
                </div>
            </div>
        </nav>
    );
}
