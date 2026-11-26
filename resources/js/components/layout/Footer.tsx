export function Footer() {
    return (
        <footer className="border-t border-[#D4C3B3] bg-[#FFFFFF] dark:border-[#3E3E3A] dark:bg-[#0A0A0A]">
            <div className="px-4 py-8 lg:px-8">
                <div className="mx-auto max-w-7xl space-y-8 md:grid md:grid-cols-3 md:gap-8 md:space-y-0">
                    <div className="space-y-4">
                        <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#8B4513] text-white">
                                <span className="text-sm font-bold">TK</span>
                            </div>
                            <span className="text-lg font-bold tracking-tight text-[#1B1B18] dark:text-[#EDEDEC]">
                                Toko Kue Manis
                            </span>
                        </div>
                        <p className="text-sm text-[#706F6C] dark:text-[#A1A09A]">
                            Toko kue homemade dengan resep tradisional dan
                            modern yang paling enak di kota.
                        </p>
                    </div>

                    <div className="space-y-4">
                        <h3 className="text-sm font-semibold text-[#1B1B18] dark:text-[#EDEDEC]">
                            Toko
                        </h3>
                        <ul className="space-y-2 text-sm text-[#706F6C] dark:text-[#A1A09A]">
                            <li>
                                <a
                                    href="#"
                                    className="hover:text-[#8B4513] dark:hover:text-[#F5E6D3]"
                                >
                                    Tentang Kami
                                </a>
                            </li>
                            <li>
                                <a
                                    href="#"
                                    className="hover:text-[#8B4513] dark:hover:text-[#F5E6D3]"
                                >
                                    Kontak
                                </a>
                            </li>
                            <li>
                                <a
                                    href="#"
                                    className="hover:text-[#8B4513] dark:hover:text-[#F5E6D3]"
                                >
                                    Lokasi
                                </a>
                            </li>
                        </ul>
                    </div>

                    <div className="space-y-4">
                        <h3 className="text-sm font-semibold text-[#1B1B18] dark:text-[#EDEDEC]">
                            Pelanggan
                        </h3>
                        <ul className="space-y-2 text-sm text-[#706F6C] dark:text-[#A1A09A]">
                            <li>
                                <a
                                    href="#"
                                    className="hover:text-[#8B4513] dark:hover:text-[#F5E6D3]"
                                >
                                    Katalog
                                </a>
                            </li>
                            <li>
                                <a
                                    href="#"
                                    className="hover:text-[#8B4513] dark:hover:text-[#F5E6D3]"
                                >
                                    Lacak Pesanan
                                </a>
                            </li>
                            <li>
                                <a
                                    href="#"
                                    className="hover:text-[#8B4513] dark:hover:text-[#F5E6D3]"
                                >
                                    Pembayaran
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="mt-8 border-t border-[#D4C3B3] pt-8 text-center text-sm text-[#706F6C] dark:border-[#3E3E3A] dark:text-[#A1A09A]">
                    © {new Date().getFullYear()} Toko Kue Manis. Hak cipta
                    dilindungi undang-undang.
                </div>
            </div>
        </footer>
    );
}
