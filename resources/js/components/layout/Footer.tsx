// src/components/layout/Footer.tsx
export function Footer() {
    return (
        <footer className="border-t border-[#F2F2F2] bg-white pb-20 md:pb-0">
            {/* Desktop Footer */}
            <div className="mx-auto hidden max-w-[1280px] items-end justify-between px-6 py-8 md:flex lg:px-10">
                <div>
                    <p className="text-base font-medium text-[#1E1E1E]">
                        Manisnya dibuat pelan-pelan.
                    </p>
                    <p className="mt-1 text-xs text-[#9A9A9A]">
                        Kue segar · Topping personal · Momen istimewa
                    </p>
                </div>
                <p className="text-xs text-[#9A9A9A]">
                    pacotta / dari dapur, dengan cinta
                </p>
            </div>

            {/* Mobile Footer */}
            <div className="px-4 py-6 md:hidden">
                <p className="text-xs text-[#9A9A9A]">
                    Dipanggang segar untuk setiap cerita.
                </p>
            </div>
        </footer>
    );
}
