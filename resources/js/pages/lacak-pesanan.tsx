import { Head } from "@inertiajs/react";
import React from "react";
import AppLayout from "@/components/layout/AppLayout";
import { OrderTimeline } from "@/components/ecommerce/OrderTimeline";
import { OrderStatusBadge } from "@/components/ecommerce/OrderStatusBadge";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { dummyOrders } from "@/data/dummy";

export default function LacakPesanan() {
    const fallbackOrder: (typeof dummyOrders)[number] = {
        orderNumber: "PC-0240",
        customerName: "Aulia Putri",
        customerPhone: "081234567890",
        deliveryAddress: "Jl. Ketintang Baru No. 18, Surabaya",
        status: "Dikirim",
        paymentStatus: "paid",
        paymentMethod: "transfer",
        total: 430000,
        createdAt: "2026-11-23T09:41:00",
    } as (typeof dummyOrders)[number];

    const orderList =
        dummyOrders && dummyOrders.length > 0 ? dummyOrders : [fallbackOrder];

    const defaultDiprosesOrder = React.useMemo(() => {
        if (!dummyOrders || dummyOrders.length === 0) {
            return fallbackOrder;
        }
        const found = dummyOrders.find(
            (o) => o.status?.toLowerCase() === "diproses",
        );
        return found ?? { ...dummyOrders[0], status: "Diproses" as const };
    }, []);

    const [searchOrder, setSearchOrder] = React.useState("");
    const [showResult, setShowResult] = React.useState(true);
    const [selectedOrder, setSelectedOrder] =
        React.useState<(typeof dummyOrders)[number]>(defaultDiprosesOrder);
    const [isDropdownOpen, setIsDropdownOpen] = React.useState(false);

    const dropdownRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        const order = orderList.find(
            (o) => o.orderNumber === searchOrder.toUpperCase().trim(),
        );
        if (order) {
            setSelectedOrder(order);
            setShowResult(true);
            setIsDropdownOpen(false);
        } else {
            alert("Pesanan tidak ditemukan. Periksa kembali nomor pesanan.");
        }
    };

    const handleSelectOrder = (order: (typeof dummyOrders)[number]) => {
        setSelectedOrder(order);
        setShowResult(true);
        setIsDropdownOpen(false);
    };

    const completedAt: Record<string, string> = {
        Dibuat: "24 Nov 2024, 08:30",
        Diterima: "24 Nov 2024, 09:15",
    };

    const isCustomTrackedStatus =
        showResult &&
        (selectedOrder?.status === "Diproses" ||
            selectedOrder?.status === "Dikirim" ||
            selectedOrder?.status === "Diambil" ||
            selectedOrder?.status === "Selesai");

    const isDikirimOrDiambil =
        selectedOrder?.status === "Dikirim" ||
        selectedOrder?.status === "Diambil";

    const steps = [
        { step: 1, label: "Dibuat", statusKey: "Dibuat" },
        { step: 2, label: "Diterima", statusKey: "Diterima" },
        { step: 3, label: "Diproses", statusKey: "Diproses" },
        {
            step: 4,
            label:
                isDikirimOrDiambil || selectedOrder?.status === "Selesai"
                    ? "Dikirim / diambil"
                    : "Dikirim / Siap Diambil",
            statusKey: isDikirimOrDiambil ? selectedOrder.status : "Dikirim",
        },
        { step: 5, label: "Selesai", statusKey: "Selesai" },
    ];

    const activeStepIndex = steps.findIndex(
        (s) =>
            s.statusKey.toLowerCase() === selectedOrder?.status.toLowerCase(),
    );

    return (
        <AppLayout>
            <Head title="Lacak Pesanan" />

            {isCustomTrackedStatus && selectedOrder ? (
                <div className="mx-auto max-w-5xl px-4 py-6">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                            <p className="text-[11px] font-bold tracking-wider text-[#E11D48] uppercase">
                                DARI DAPUR KAMI, UNTUKMU
                            </p>
                            <p className="mt-1 text-xs font-medium text-[#E11D48] sm:hidden">
                                #{selectedOrder.orderNumber} / Dibuat{" "}
                                {new Date(
                                    selectedOrder.createdAt,
                                ).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                })}
                            </p>
                            <h1 className="mt-1 text-4xl leading-tight font-bold text-[#1B1B18] sm:text-4xl">
                                Ikuti perjalanan manisnya.
                            </h1>
                            <p className="mt-1.5 hidden text-xs text-[#706F6C] sm:block">
                                #{selectedOrder.orderNumber} / Dibuat{" "}
                                {new Date(
                                    selectedOrder.createdAt,
                                ).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                })}
                            </p>
                        </div>

                        {/* Dropdown Cek Pesanan Lainnya Di Sini */}
                        <div
                            ref={dropdownRef}
                            className="relative w-full sm:w-auto"
                        >
                            <button
                                type="button"
                                onClick={() =>
                                    setIsDropdownOpen((prev) => !prev)
                                }
                                className="flex w-full cursor-pointer items-center justify-between gap-6 rounded-full bg-[#FDF2F5] px-6 py-3 text-sm font-bold text-[#E11D48] transition hover:bg-[#FCE7F3] sm:min-w-[290px]"
                            >
                                <span>Cek Pesanan Lainnya Di Sini</span>
                                <svg
                                    className={`h-5 w-5 shrink-0 text-[#E11D48] transition-transform duration-200 ${
                                        isDropdownOpen ? "rotate-180" : ""
                                    }`}
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <polyline points="6 9 12 15 18 9" />
                                </svg>
                            </button>

                            {isDropdownOpen && (
                                <div className="absolute right-0 z-30 mt-2 w-full min-w-[300px] overflow-hidden rounded-2xl border border-[#F5DCE3] bg-white shadow-lg sm:w-80">
                                    <div className="border-b border-[#F5DCE3] bg-[#FFF9FA] px-4 py-2.5">
                                        <p className="text-[11px] font-bold tracking-wider text-[#E11D48] uppercase">
                                            Pilih Pesanan Kamu
                                        </p>
                                    </div>

                                    <div className="max-h-60 divide-y divide-[#F5DCE3] overflow-y-auto">
                                        {orderList.map((order) => {
                                            const isSelected =
                                                order.orderNumber ===
                                                selectedOrder.orderNumber;
                                            return (
                                                <button
                                                    key={order.orderNumber}
                                                    type="button"
                                                    onClick={() =>
                                                        handleSelectOrder(order)
                                                    }
                                                    className={`flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left transition ${
                                                        isSelected
                                                            ? "bg-[#FDF2F5]"
                                                            : "hover:bg-[#FFF5F7]"
                                                    }`}
                                                >
                                                    <div>
                                                        <p className="text-xs font-bold text-[#1B1B18]">
                                                            #{order.orderNumber}
                                                        </p>
                                                        <p className="mt-0.5 text-[11px] text-[#706F6C]">
                                                            {order.customerName}
                                                        </p>
                                                    </div>
                                                    <span className="rounded-full bg-[#FCE7F3] px-2.5 py-1 text-[10px] font-bold text-[#E11D48]">
                                                        {order.status}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <form
                                        onSubmit={handleSearch}
                                        className="border-t border-[#F5DCE3] bg-[#FFF9FA] p-3"
                                    >
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                value={searchOrder}
                                                onChange={(e) =>
                                                    setSearchOrder(
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Cari nomor pesanan..."
                                                className="w-full rounded-xl border border-[#F5DCE3] bg-white px-3 py-1.5 text-xs text-[#1B1B18] placeholder-[#706F6C] focus:border-[#E11D48] focus:outline-none"
                                            />
                                            <button
                                                type="submit"
                                                className="shrink-0 cursor-pointer rounded-xl bg-[#E11D48] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#BE123C]"
                                            >
                                                Cari
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* === OPENING: Harusnya dipindah ke OrderTimeline.tsx === */}
                    <div className="mt-6 rounded-2xl border border-[#F3E8EC] bg-white px-4 py-7 sm:px-12 sm:py-8">
                        <div className="relative flex items-start justify-between">
                            <div className="absolute top-4 right-[10%] left-[10%] h-[2px] bg-[#FCE7F3]">
                                <div
                                    className="h-full bg-[#E11D48] transition-all duration-300"
                                    style={{
                                        width: `${Math.max(0, activeStepIndex) * 25}%`,
                                    }}
                                />
                            </div>

                            {steps.map((item, idx) => {
                                const isDone = idx <= activeStepIndex;
                                const isCurrent = idx === activeStepIndex;
                                return (
                                    <div
                                        key={item.step}
                                        className="relative z-10 flex w-1/5 flex-col items-center text-center"
                                    >
                                        {isDone ? (
                                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E11D48] text-white shadow-xs">
                                                <svg
                                                    className="h-4 w-4"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="3"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                >
                                                    <polyline points="20 6 9 17 4 12" />
                                                </svg>
                                            </div>
                                        ) : (
                                            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#FCE7F3] bg-[#FFF5F7] text-xs font-semibold text-[#706F6C]">
                                                {item.step}
                                            </div>
                                        )}
                                        <span
                                            className={`mt-3 text-[10px] leading-tight sm:text-xs ${
                                                isCurrent
                                                    ? "font-bold text-[#E11D48]"
                                                    : idx === 1
                                                      ? "font-bold text-[#1B1B18] sm:font-medium sm:text-[#706F6C]"
                                                      : "font-medium text-[#706F6C]"
                                            }`}
                                        >
                                            {item.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    {/* === CLOSING: Harusnya dipindah ke OrderTimeline.tsx === */}

                    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                        {selectedOrder.status === "Diproses" ? (
                            /* ------------------------------------------
                                        Lacak Pesanan - Diproses
                            ----------------------------------------------*/
                            <div className="flex flex-col justify-between lg:col-span-7 lg:rounded-2xl lg:border lg:border-[#F3E8EC] lg:bg-white lg:p-8">
                                <div className="rounded-2xl bg-[#FDF2F5] p-6 lg:rounded-none lg:bg-transparent lg:p-0">
                                    <h2 className="text-xl font-bold text-[#1B1B18] lg:text-lg">
                                        Pesananmu diproses.
                                    </h2>
                                    <p className="mt-1 text-xs text-[#706F6C]">
                                        Masih dibuat, tunggu yaaa
                                    </p>
                                </div>

                                <div className="my-6 flex items-center justify-center lg:my-10">
                                    <img
                                        src="/images/status/gambar-status-diproses.png"
                                        alt="Pesananmu diproses"
                                        className="max-h-72 w-auto object-contain"
                                    />
                                </div>
                            </div>
                        ) : selectedOrder.status === "Dikirim" ? (
                            /* ------------------------------------------
                                        Lacak Pesanan - Dikirim
                            ----------------------------------------------*/
                            <div className="flex flex-col justify-between lg:col-span-7 lg:rounded-2xl lg:border lg:border-[#F3E8EC] lg:bg-white lg:p-8">
                                <div className="rounded-2xl bg-[#FDF2F5] p-6 lg:rounded-none lg:bg-transparent lg:p-0">
                                    <h2 className="text-xl font-bold text-[#1B1B18] lg:text-lg">
                                        Pesananmu sedang dikirim.
                                    </h2>
                                    <p className="mt-1 text-xs text-[#706F6C]">
                                        Akan dikirim atau bisa anda ambil
                                    </p>
                                </div>

                                <div className="my-6 flex items-center justify-center lg:my-10">
                                    <img
                                        src="/images/status/gambar-status-dikirim.png"
                                        alt="Pesananmu sedang dikirim"
                                        className="max-h-80 w-auto object-contain"
                                    />
                                </div>
                            </div>
                        ) : selectedOrder.status === "Diambil" ? (
                            /* ------------------------------------------
                                        Lacak Pesanan - Diambil
                            ----------------------------------------------*/
                            <div className="flex flex-col justify-between lg:col-span-7 lg:rounded-2xl lg:border lg:border-[#F3E8EC] lg:bg-white lg:p-8">
                                <div className="rounded-2xl bg-[#FDF2F5] p-6 lg:rounded-none lg:bg-transparent lg:p-0">
                                    <h2 className="text-xl font-bold text-[#1B1B18] lg:text-lg">
                                        Pesananmu bisa diambil di toko.
                                    </h2>
                                    <p className="mt-1 hidden text-xs text-[#706F6C] lg:block">
                                        Akan dikirim atau bisa anda ambil
                                    </p>
                                    <p className="mt-1 block text-xs text-[#706F6C] lg:hidden">
                                        bisa anda ambil ditunggu ya :)
                                    </p>
                                </div>

                                <div className="my-6 flex items-center justify-center lg:my-10">
                                    <img
                                        src="/images/status/gambar-status-diambil.png"
                                        alt="Pesananmu bisa diambil di toko"
                                        className="max-h-80 w-auto object-contain"
                                    />
                                </div>
                            </div>
                        ) : (
                            /* ------------------------------------------
                                        Lacak Pesanan - Selesai
                            ----------------------------------------------*/
                            <div className="flex flex-col justify-between lg:col-span-7 lg:rounded-2xl lg:border lg:border-[#F3E8EC] lg:bg-white lg:p-8">
                                <div className="rounded-2xl bg-[#FDF2F5] p-6 lg:rounded-none lg:bg-transparent lg:p-0">
                                    <h2 className="text-xl font-bold text-[#1B1B18] lg:text-lg">
                                        Pesananmu selesai.
                                    </h2>
                                    <p className="mt-1 text-xs text-[#706F6C]">
                                        Terimakasih sudah memesan, kami tunggu
                                        orderan nya
                                    </p>
                                </div>

                                <div className="my-6 flex items-center justify-center lg:my-10">
                                    <img
                                        src="/images/status/gambar-status-selesai.png"
                                        alt="Pesananmu selesai"
                                        className="max-h-80 w-auto object-contain"
                                    />
                                </div>
                            </div>
                        )}

                        {/* Di bawah ini tampilan detail pesanan */}
                        <div className="lg:col-span-5">
                            <div className="rounded-2xl bg-[#FDF2F5] p-6">
                                <div className="hidden lg:block">
                                    <h2 className="text-base font-bold text-[#1B1B18]">
                                        Untuk momen istimewamu
                                    </h2>

                                    <div className="mt-4 flex items-center gap-3.5 border-b border-[#F5DCE3] pb-5">
                                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
                                            <img
                                                src="/images/strawberry-shortcake.png"
                                                alt="Strawberry Shortcake"
                                                className="h-full w-full object-cover"
                                            />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-[#1B1B18]">
                                                Strawberry Shortcake
                                            </p>
                                            <p className="mt-0.5 text-xs text-[#706F6C]">
                                                Ø 16 cm · Stroberi ekstra
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-5 space-y-1.5">
                                        <p className="text-[10px] font-bold tracking-wider text-[#E11D48] uppercase">
                                            DELIVERY • 27 NOVEMBER 2026
                                        </p>
                                        <p className="text-xs font-semibold text-[#1B1B18]">
                                            {selectedOrder.customerName} •{" "}
                                            {selectedOrder.customerPhone}
                                        </p>
                                        <p className="text-xs leading-relaxed text-[#706F6C]">
                                            {selectedOrder.deliveryAddress ??
                                                "Jl. Ketintang Baru No. 18, Surabaya"}
                                            <br />
                                            Estimasi tiba 10.00–12.00
                                        </p>
                                    </div>

                                    <div className="mt-6 space-y-2.5">
                                        {selectedOrder.status === "Dikirim" && (
                                            <a
                                                href="#lacak-pengiriman"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex w-full items-center justify-between rounded-xl bg-[#E11D48] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#BE123C]"
                                            >
                                                <span>
                                                    Lacak Pengiriman Kue mu
                                                    disini
                                                </span>
                                                <svg
                                                    className="h-3.5 w-3.5 text-white"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="2.2"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                >
                                                    <line
                                                        x1="7"
                                                        y1="17"
                                                        x2="17"
                                                        y2="7"
                                                    />
                                                    <polyline points="7 7 17 7 17 17" />
                                                </svg>
                                            </a>
                                        )}

                                        <a
                                            href={`https://wa.me/${selectedOrder.customerPhone.replace(/^0/, "62")}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex w-full items-center justify-between rounded-xl bg-white px-4 py-3 text-xs font-semibold text-[#1B1B18] transition hover:bg-[#FFF9FA]"
                                        >
                                            <span>Diskusi via WhatsApp</span>
                                            <svg
                                                className="h-3.5 w-3.5 text-[#1B1B18]"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2.2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <line
                                                    x1="7"
                                                    y1="17"
                                                    x2="17"
                                                    y2="7"
                                                />
                                                <polyline points="7 7 17 7 17 17" />
                                            </svg>
                                        </a>
                                    </div>
                                </div>

                                <div className="block lg:hidden">
                                    <h2 className="text-lg font-bold text-[#1B1B18]">
                                        Seluruh pesananmu
                                    </h2>
                                    <p className="mt-0.5 text-xs text-[#706F6C]">
                                        Rincian bahan, topping, dan quantity
                                    </p>

                                    <div className="mt-5 space-y-6 border-b border-[#F5DCE3] pb-6">
                                        <div className="flex items-start gap-3.5">
                                            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
                                                <img
                                                    src="/images/strawberry-shortcake.png"
                                                    alt="Strawberry Shortcake"
                                                    className="h-full w-full object-cover"
                                                />
                                            </div>
                                            <div className="flex-1">
                                                <p className="text-sm font-bold text-[#1B1B18]">
                                                    Strawberry Shortcake
                                                </p>
                                                <p className="mt-0.5 text-[11px] leading-snug text-[#706F6C]">
                                                    Sponge vanilla, krim ringan
                                                    & stroberi.
                                                </p>
                                                <p className="mt-2.5 text-[11px] text-[#706F6C]">
                                                    Stroberi ekstra ·
                                                </p>
                                                <div className="mt-2 flex items-center justify-between text-xs">
                                                    <span className="text-[#706F6C]">
                                                        Harga / kue
                                                    </span>
                                                    <span className="font-semibold text-[#1B1B18]">
                                                        Rp200000
                                                    </span>
                                                </div>
                                                <div className="mt-1 flex items-center justify-between text-xs">
                                                    <span className="text-[#706F6C]">
                                                        Jumlah{" "}
                                                        <strong className="ml-2 text-[#1B1B18]">
                                                            2
                                                        </strong>
                                                    </span>
                                                    <span className="text-[#706F6C]">
                                                        Subtotal{" "}
                                                        <strong className="ml-1 text-sm text-[#1B1B18]">
                                                            Rp400000
                                                        </strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3.5">
                                            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
                                                <img
                                                    src="/images/chocolate-ganache.png"
                                                    alt="Cookie n berry"
                                                    className="h-full w-full object-cover"
                                                />
                                            </div>
                                            <div className="flex-1">
                                                <p className="text-sm font-bold text-[#1B1B18]">
                                                    Cookie n berry
                                                </p>
                                                <p className="mt-0.5 text-[11px] leading-snug text-[#706F6C]">
                                                    Fudgy OG d10cm, tutty frutty
                                                    cream, Nextar Noir biscuits,
                                                    Nextar Noir crumbs and
                                                    strawberry
                                                </p>
                                                <p className="mt-2.5 text-[11px] text-[#706F6C]">
                                                    Kartu ucapan ·
                                                </p>
                                                <div className="mt-2 flex items-center justify-between text-xs">
                                                    <span className="text-[#706F6C]">
                                                        Harga / kue
                                                    </span>
                                                    <span className="font-semibold text-[#1B1B18]">
                                                        Rp30000
                                                    </span>
                                                </div>
                                                <div className="mt-1 flex items-center justify-between text-xs">
                                                    <span className="text-[#706F6C]">
                                                        Jumlah{" "}
                                                        <strong className="ml-2 text-[#1B1B18]">
                                                            1
                                                        </strong>
                                                    </span>
                                                    <span className="text-[#706F6C]">
                                                        Subtotal{" "}
                                                        <strong className="ml-1 text-sm text-[#1B1B18]">
                                                            Rp30000
                                                        </strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-5 space-y-1.5">
                                        <p className="text-[10px] font-bold tracking-wider text-[#E11D48] uppercase">
                                            DELIVERY • 27 NOV, 10.00–12.00
                                        </p>
                                        <p className="text-xs leading-relaxed text-[#706F6C]">
                                            {selectedOrder.customerName}
                                            <br />
                                            {selectedOrder.deliveryAddress ??
                                                "Jl. Ketintang Baru No. 18, Surabaya"}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-4 space-y-2.5 lg:hidden">
                                {selectedOrder.status === "Dikirim" && (
                                    <a
                                        href="#lacak-pengiriman"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex w-full items-center justify-between rounded-2xl bg-[#E11D48] px-5 py-4 text-xs font-semibold text-white transition hover:bg-[#BE123C]"
                                    >
                                        <span>
                                            Lacak Pengiriman Kue mu disini
                                        </span>
                                        <svg
                                            className="h-3.5 w-3.5 text-white"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2.2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        >
                                            <line
                                                x1="7"
                                                y1="17"
                                                x2="17"
                                                y2="7"
                                            />
                                            <polyline points="7 7 17 7 17 17" />
                                        </svg>
                                    </a>
                                )}

                                <a
                                    href={`https://wa.me/${selectedOrder.customerPhone.replace(/^0/, "62")}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex w-full items-center justify-between rounded-2xl border border-[#F3E8EC] bg-white px-5 py-4 text-xs font-semibold text-[#1B1B18]"
                                >
                                    <span>Diskusi via WhatsApp</span>
                                    <svg
                                        className="h-3.5 w-3.5 text-[#1B1B18]"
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
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="space-y-8">
                    <div className="mx-auto max-w-2xl">
                        <h1 className="mb-2 text-3xl font-bold text-[#1B1B18]">
                            Lacak Pesanan
                        </h1>
                        <p className="text-[#706F6C]">
                            Masukkan nomor pesanan untuk melihat status
                            pengiriman.
                        </p>

                        <Card>
                            <div className="p-6">
                                <form
                                    onSubmit={handleSearch}
                                    className="flex flex-col gap-3 sm:flex-row"
                                >
                                    <Input
                                        label="Nomor Pesanan"
                                        placeholder="Contoh: PC-261124-020"
                                        value={searchOrder}
                                        onChange={(e) =>
                                            setSearchOrder(e.target.value)
                                        }
                                        className="flex-1"
                                    />
                                    <Button variant="primary" type="submit">
                                        Cari
                                    </Button>
                                </form>
                            </div>
                        </Card>

                        {showResult && selectedOrder && (
                            <div className="space-y-6">
                                <Card className="p-6">
                                    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                        <div>
                                            <h2 className="text-xl font-bold text-[#1B1B18]">
                                                Pesanan #
                                                {selectedOrder.orderNumber}
                                            </h2>
                                            <p className="text-[#706F6C]">
                                                {selectedOrder.customerName} •{" "}
                                                {selectedOrder.customerPhone}
                                            </p>
                                        </div>
                                        <div className="flex items-end gap-2">
                                            <OrderStatusBadge
                                                status={selectedOrder.status}
                                            />
                                            <span className="text-sm font-medium text-[#1B1B18]">
                                                {selectedOrder.paymentStatus ===
                                                "paid"
                                                    ? "Dibayar"
                                                    : "Belum Dibayar"}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="grid gap-6 sm:grid-cols-3">
                                        <div className="rounded-lg border border-[#D4C3B3] bg-[#F5E6D3] p-4">
                                            <p className="mb-1 text-sm font-medium text-[#4A2C1A]">
                                                Total
                                            </p>
                                            <p className="text-lg font-bold text-[#1B1B18]">
                                                Rp{" "}
                                                {selectedOrder.total.toLocaleString(
                                                    "id-ID",
                                                )}
                                            </p>
                                        </div>
                                        <div className="rounded-lg border border-[#BFDBFE] bg-[#DBEAFE] p-4">
                                            <p className="mb-1 text-sm font-medium text-[#1E40AF]">
                                                Metode Pembayaran
                                            </p>
                                            <p className="text-lg font-bold text-[#1B1B18]">
                                                {selectedOrder.paymentMethod
                                                    .charAt(0)
                                                    .toUpperCase() +
                                                    selectedOrder.paymentMethod.slice(
                                                        1,
                                                    )}
                                            </p>
                                        </div>
                                        <div className="rounded-lg border border-[#FCE7F3] bg-[#FCE7F3] p-4">
                                            <p className="mb-1 text-sm font-medium text-[#9D174D]">
                                                Tanggal
                                            </p>
                                            <p className="text-lg font-bold text-[#1B1B18]">
                                                {new Date(
                                                    selectedOrder.createdAt,
                                                ).toLocaleDateString("id-ID")}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-6">
                                        <h3 className="mb-3 text-lg font-semibold text-[#1B1B18]">
                                            Status Pesanan
                                        </h3>
                                        <OrderTimeline
                                            currentStatus={selectedOrder.status}
                                            completedAt={
                                                completedAt as Record<
                                                    import("@/types").OrderStatus,
                                                    string
                                                >
                                            }
                                        />
                                    </div>
                                </Card>

                                <div className="rounded-xl border border-[#D4C3B3] bg-[#F5E6D3] p-6">
                                    <h3 className="mb-3 font-semibold text-[#4A2C1A]">
                                        Detail Item Pesanan
                                    </h3>
                                    <p className="text-sm text-[#4A2C1A]">
                                        Detail item akan ditampilkan setelah
                                        integrasi dengan database.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
