import { Link } from '@inertiajs/react';
import { Menu, ShoppingCart, Search } from 'lucide-react';

export interface NavbarProps {
    cartItemCount?: number;
}

export function Navbar({ cartItemCount = 0 }: NavbarProps) {
    return (
        <nav className="sticky top-0 z-40 border-b border-[#D4C3B3] bg-[#FFFFFF]/90 backdrop-blur">
            <div className="flex h-16 items-center justify-between px-4">
                <div className="flex items-center gap-4">
                    <Link href="/" className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#8B4513] text-white">
                            <span className="text-sm font-bold">TK</span>
                        </div>
                        <span className="text-xl font-bold tracking-tight text-[#1B1B18]">
                            Toko Kue Manis
                        </span>
                    </Link>
                </div>

                <div className="hidden items-center gap-6 sm:flex">
                    <Link
                        href="/"
                        className="text-sm font-medium text-[#4A2C1A] hover:text-[#8B4513]"
                    >
                        Katalog
                    </Link>
                    <Link
                        href="/keranjang"
                        className="text-sm font-medium text-[#4A2C1A] hover:text-[#8B4513]"
                    >
                        Keranjang
                    </Link>
                    <Link
                        href="/pemesanan"
                        className="text-sm font-medium text-[#4A2C1A] hover:text-[#8B4513]"
                    >
                        Pemesanan
                    </Link>
                    <Link
                        href="/lacak-pesanan"
                        className="text-sm font-medium text-[#4A2C1A] hover:text-[#8B4513]"
                    >
                        Lacak Pesanan
                    </Link>
                </div>

                <div className="flex items-center gap-3">
                    <button className="rounded-md p-2 text-[#4A2C1A] hover:text-[#8B4513]">
                        <Search className="h-5 w-5" />
                    </button>
                    <Link href="/keranjang" className="relative">
                        <button className="rounded-md p-2 text-[#4A2C1A] hover:text-[#8B4513]">
                            <ShoppingCart className="h-5 w-5" />
                        </button>
                        {cartItemCount > 0 && (
                            <span className="absolute top-0 right-0 flex h-3 w-3 items-center justify-center rounded-full bg-[#DC2626] text-[10px] text-white">
                                {cartItemCount}
                            </span>
                        )}
                    </Link>
                    <button className="rounded-md p-2 text-[#4A2C1A] hover:text-[#8B4513] sm:hidden">
                        <Menu className="h-5 w-5" />
                    </button>
                </div>
            </div>
        </nav>
    );
}
