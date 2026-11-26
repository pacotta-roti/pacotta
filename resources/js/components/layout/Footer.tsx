export function Footer() {
    return (
        <footer className="border-t border-[#D4C3B3] bg-[#FFFFFF]">
            <div className="px-4 py-8">
                <div className="mx-auto max-w-7xl space-y-8 sm:grid sm:grid-cols-3 sm:gap-8">
                    <div className="space-y-4">
                        <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#8B4513] text-white">
                                <span className="text-sm font-bold">TK</span>
                            </div>
                            <span className="text-lg font-bold tracking-tight text-[#1B1B18]">
                                Toko Kue Manis
                            </span>
                        </div>
                        <p className="text-sm text-[#706F6C]">
                            Toko kue homemade dengan resep tradisional dan
                            modern yang paling enak di kota.
                        </p>
                    </div>

                    <div className="space-y-4">
                        <h3 className="text-sm font-semibold text-[#1B1B18]">
                            Toko
                        </h3>
                        <ul className="space-y-2 text-sm text-[#706F6C]">
                            <li>
                                <a href="#" className="hover:text-[#8B4513]">
                                    Tentang Kami
                                </a>
                            </li>
                            <li>
                                <a href="#" className="hover:text-[#8B4513]">
                                    Kontak
                                </a>
                            </li>
                            <li>
                                <a href="#" className="hover:text-[#8B4513]">
                                    Lokasi
                                </a>
                            </li>
                        </ul>
                    </div>

                    <div className="space-y-4">
                        <h3 className="text-sm font-semibold text-[#1B1B18]">
                            Pelanggan
                        </h3>
                        <ul className="space-y-2 text-sm text-[#706F6C]">
                            <li>
                                <a href="#" className="hover:text-[#8B4513]">
                                    Katalog
                                </a>
                            </li>
                            <li>
                                <a href="#" className="hover:text-[#8B4513]">
                                    Lacak Pesanan
                                </a>
                            </li>
                            <li>
                                <a href="#" className="hover:text-[#8B4513]">
                                    Pembayaran
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="mt-8 border-t border-[#D4C3B3] pt-8 text-center text-sm text-[#706F6C]">
                    &copy; {new Date().getFullYear()} Toko Kue Manis. Hak cipta
                    dilindungi undang-undang.
                </div>
            </div>
        </footer>
    );
}
