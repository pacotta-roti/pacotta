import { Head } from "@inertiajs/react";
import React from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import {
    DetailPesanan,
    type DetailPesananData,
} from "@/components/popup/DetailPesanan";
import { KirimPesanan } from "@/components/popup/KirimPesanan";
import type { PopupOrderSummary } from "@/components/popup/KonfirmasiPesanan";
import { TolakPesanan } from "@/components/popup/TolakPesanan";

interface UrgentDeliveryOrder {
    id: string;
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    paymentBadge: string;
    deliveryDate: string;
    totalPrice: number;
    orderType: "Delivery" | "Ambil di toko";
    shippingAddress: string;
    status: string;
}

interface ConfirmedOrderRow {
    id: string;
    groupDate: string;
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    orderStatus: string;
    deliveryDateLabel: string;
    totalPrice: number;
    actionType: "validate_payment" | "text";
    actionLabel?: string;
    address: string;
    paymentProofUrl?: string | null;
}

const INITIAL_URGENT_ORDERS: UrgentDeliveryOrder[] = [
    {
        id: "ord-016",
        orderNumber: "PC-261124-016",
        customerName: "Alya Rahma",
        customerPhone: "0812 3456 7890",
        paymentBadge: "Lunas",
        deliveryDate: "27 November 2026",
        totalPrice: 230000,
        orderType: "Delivery",
        shippingAddress: "Jl. Ketintang III No 25 Gayungan, Surabaya",
        status: "Diproses",
    },
];

const INITIAL_CONFIRMED_ORDERS: ConfirmedOrderRow[] = [
    {
        id: "ord-017",
        groupDate: "Dibuat 24 November 2026",
        orderNumber: "PC-261124-017",
        customerName: "Dimas Pratama",
        customerPhone: "0812 1111 0017",
        orderStatus: "Menunggu pembayaran",
        deliveryDateLabel: "Belum dikirim",
        totalPrice: 195000,
        actionType: "validate_payment",
        address: "Jl. Ketintang Baru No. 18, Surabaya",
        paymentProofUrl: "/images/strawberry-shortcake.png",
    },
    {
        id: "ord-016",
        groupDate: "Dibuat 24 November 2026",
        orderNumber: "PC-261124-016",
        customerName: "Alya Rahma",
        customerPhone: "0812 3456 7890",
        orderStatus: "Diproses",
        deliveryDateLabel: "Belum dikirim",
        totalPrice: 230000,
        actionType: "text",
        actionLabel: "Kirim di bagian atas",
        address: "Jl. Ketintang III No 25 Gayungan, Surabaya",
        paymentProofUrl: "/images/strawberry-shortcake.png",
    },
    {
        id: "ord-015",
        groupDate: "Dibuat 23 November 2026",
        orderNumber: "PC-261123-015",
        customerName: "Raka Aditya",
        customerPhone: "0812 2222 0015",
        orderStatus: "Dalam Pengiriman",
        deliveryDateLabel: "24 Nov 2026",
        totalPrice: 205000,
        actionType: "text",
        actionLabel: "Menunggu Pembayaran",
        address: "Jl. Gayungsari Barat No. 10, Surabaya",
    },
    {
        id: "ord-014",
        groupDate: "Dibuat 23 November 2026",
        orderNumber: "PC-261123-014",
        customerName: "Sinta Dewi",
        customerPhone: "0812 3333 0014",
        orderStatus: "Siap Diambil",
        deliveryDateLabel: "Diambil di toko",
        totalPrice: 175000,
        actionType: "text",
        actionLabel: "Dibatalkan",
        address: "Diambil langsung di toko Pacotta",
    },
    {
        id: "ord-013",
        groupDate: "Dibuat 23 November 2026",
        orderNumber: "PC-261123-013",
        customerName: "Bima Saputra",
        customerPhone: "0812 4444 0013",
        orderStatus: "Selesai",
        deliveryDateLabel: "Diambil di toko",
        totalPrice: 185000,
        actionType: "text",
        actionLabel: "Lewat Tenggat",
        address: "Diambil langsung di toko Pacotta",
    },
];

export default function AdminDaftarPesanan() {
    const [urgentOrders, setUrgentOrders] = React.useState<
        UrgentDeliveryOrder[]
    >(INITIAL_URGENT_ORDERS);
    const [confirmedOrders, setConfirmedOrders] = React.useState<
        ConfirmedOrderRow[]
    >(INITIAL_CONFIRMED_ORDERS);
    const [searchQuery, setSearchQuery] = React.useState("");
    const [statusFilter, setStatusFilter] =
        React.useState("Semua status aktif");

    // Hitung metrik dinamis agar interaktif saat validasi pembayaran
    const [waitingPaymentCount, setWaitingPaymentCount] = React.useState(12);
    const [processingCount, setProcessingCount] = React.useState(6);
    const [shippingCount, setShippingCount] = React.useState(4);

    // Pop-up states
    const [kirimTarget, setKirimTarget] =
        React.useState<PopupOrderSummary | null>(null);
    const [tolakTarget, setTolakTarget] =
        React.useState<PopupOrderSummary | null>(null);
    const [detailTarget, setDetailTarget] =
        React.useState<DetailPesananData | null>(null);

    const filteredConfirmed = confirmedOrders.filter((item) => {
        const matchesSearch =
            item.customerName
                .toLowerCase()
                .includes(searchQuery.toLowerCase()) ||
            item.orderNumber.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus =
            statusFilter === "Semua status aktif" ||
            item.orderStatus.toLowerCase() === statusFilter.toLowerCase();
        return matchesSearch && matchesStatus;
    });

    const groupedOrders = filteredConfirmed.reduce<
        Record<string, ConfirmedOrderRow[]>
    >((acc, row) => {
        if (!acc[row.groupDate]) acc[row.groupDate] = [];
        acc[row.groupDate].push(row);
        return acc;
    }, {});

    const openDetailModal = (data: {
        id: string;
        orderNumber: string;
        status: string;
        customerName: string;
        customerPhone: string;
        address: string;
        deliveryDate: string;
        totalPrice: number;
        paymentProofUrl?: string | null;
    }) => {
        setDetailTarget({
            id: data.id,
            orderNumber: data.orderNumber,
            status: data.status,
            createdDate: "24 November 2026",
            customerName: data.customerName,
            customerPhone: data.customerPhone,
            deliveryMethod: data.address.includes("Diambil")
                ? "Ambil di toko"
                : "Delivery",
            deliverySchedule: data.deliveryDate,
            deliveryAddress: data.address,
            items: [
                {
                    name: "Strawberry Shortcake",
                    sizeOrVariant: "16 cm",
                    toppingOrDetail: "Topping: stroberi segar",
                    price: data.totalPrice - 15000,
                    qty: 1,
                },
            ],
            subtotal: data.totalPrice - 15000,
            shippingFee: 15000,
            currentTotal: data.totalPrice,
            paymentProofUrl: data.paymentProofUrl ?? null,
            shippingLink: null,
        });
    };

    // Validasi bukti transfer (Checklist pink)
    const handleValidatePayment = (row: ConfirmedOrderRow) => {
        setConfirmedOrders((prev) =>
            prev.map((item) =>
                item.id === row.id
                    ? {
                          ...item,
                          orderStatus: "Diproses",
                          actionType: "text",
                          actionLabel: "Kirim di bagian atas",
                      }
                    : item,
            ),
        );

        setUrgentOrders((prev) => [
            ...prev,
            {
                id: row.id,
                orderNumber: row.orderNumber,
                customerName: row.customerName,
                customerPhone: row.customerPhone,
                paymentBadge: "Lunas",
                deliveryDate: "25 November 2026",
                totalPrice: row.totalPrice,
                orderType: "Delivery",
                shippingAddress: row.address,
                status: "Diproses",
            },
        ]);

        setWaitingPaymentCount((c) => Math.max(0, c - 1));
        setProcessingCount((c) => c + 1);
    };

    // Tolak bukti transfer / lewat tenggat H+1 (Silang X)
    const handleRejectPayment = ({
        orderId,
        reason,
    }: {
        orderId: string;
        reason: string;
    }) => {
        const isDeadlineExpired = reason.toLowerCase().includes("tenggat");
        setConfirmedOrders((prev) =>
            prev.map((item) =>
                item.id === orderId
                    ? {
                          ...item,
                          actionType: "text",
                          actionLabel: isDeadlineExpired
                              ? "Lewat Tenggat"
                              : "Dibatalkan",
                      }
                    : item,
            ),
        );
        setWaitingPaymentCount((c) => Math.max(0, c - 1));
        setTolakTarget(null);
    };

    // Kirim pesanan & attach link Shopee
    const handleSendOrder = ({
        orderId,
    }: {
        orderId: string;
        trackingLink: string;
    }) => {
        setUrgentOrders((prev) => prev.filter((item) => item.id !== orderId));
        setConfirmedOrders((prev) =>
            prev.map((item) =>
                item.id === orderId
                    ? {
                          ...item,
                          orderStatus: "Dalam Pengiriman",
                          deliveryDateLabel: "25 Nov 2026",
                          actionLabel: "Dalam Pengiriman",
                      }
                    : item,
            ),
        );
        setProcessingCount((c) => Math.max(0, c - 1));
        setShippingCount((c) => c + 1);
        setKirimTarget(null);
    };

    return (
        <AdminLayout>
            <Head title="Daftar Pesanan - Ruang Penjual" />

            <div className="space-y-8">
                {/* ================= HEADER & SUMMARY CARDS ================= */}
                <div>
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div>
                            <p className="text-[11px] font-bold tracking-wider text-[#E11D48] uppercase">
                                PESANAN / RINGKASAN
                            </p>
                            <h1 className="mt-1 text-3xl font-bold text-[#1B1B18] sm:text-4xl">
                                Setiap pesanan, satu cerita.
                            </h1>
                            <p className="mt-1.5 text-xs text-[#706F6C] sm:text-sm">
                                Kelola pembayaran dan proses pembuatan pesanan
                                yang sudah dikonfirmasi.
                            </p>
                            <p className="mt-1 text-[11px] text-[#A1A09C]">
                                Ringkasan awal · 24 November 2026
                            </p>
                        </div>
                        <span className="self-start rounded-full border border-[#F3E8EC] bg-white px-4 py-1.5 text-xs font-medium text-[#706F6C]">
                            24 November 2026
                        </span>
                    </div>

                    {/* 5 Metric Cards */}
                    <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
                        <div className="rounded-2xl border border-[#F3E8EC] bg-white p-5">
                            <p className="text-xs text-[#706F6C]">
                                Terkonfirmasi
                            </p>
                            <p className="mt-2 text-3xl font-bold text-[#1B1B18]">
                                8
                            </p>
                            <p className="mt-1.5 text-xs font-medium text-[#E11D48]">
                                Dari Kelola toko
                            </p>
                        </div>
                        <div className="rounded-2xl border border-[#F3E8EC] bg-white p-5">
                            <p className="text-xs text-[#706F6C]">
                                Menunggu Bayar
                            </p>
                            <p className="mt-2 text-3xl font-bold text-[#1B1B18]">
                                {waitingPaymentCount}
                            </p>
                            <p className="mt-1.5 text-xs font-medium text-[#B45309]">
                                Cek tagihan & bukti
                            </p>
                        </div>
                        <div className="rounded-2xl border border-[#F3E8EC] bg-white p-5">
                            <p className="text-xs text-[#706F6C]">Diproses</p>
                            <p className="mt-2 text-3xl font-bold text-[#1B1B18]">
                                {processingCount}
                            </p>
                            <p className="mt-1.5 text-xs font-medium text-[#2563EB]">
                                Sedang disiapkan
                            </p>
                        </div>
                        <div className="rounded-2xl border border-[#F3E8EC] bg-white p-5">
                            <p className="text-xs text-[#706F6C]">
                                Dikirim/Siap Diambil
                            </p>
                            <p className="mt-2 text-3xl font-bold text-[#1B1B18]">
                                {shippingCount}
                            </p>
                            <p className="mt-1.5 text-xs font-medium text-[#7C3AED]">
                                Menuju pelanggan
                            </p>
                        </div>
                        <div className="rounded-2xl border border-[#F3E8EC] bg-white p-5">
                            <p className="text-xs text-[#706F6C]">Selesai</p>
                            <p className="mt-2 text-3xl font-bold text-[#1B1B18]">
                                26
                            </p>
                            <p className="mt-1.5 text-xs font-medium text-[#10B981]">
                                Cerita tersampaikan
                            </p>
                        </div>
                    </div>
                </div>

                {/* ================= HARUS SEGERA DIKIRIM ================= */}
                <div>
                    <div className="flex items-end justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-[#1B1B18] sm:text-xl">
                                Harus segera dikirim
                            </h2>
                            <p className="mt-0.5 text-xs text-[#706F6C]">
                                Klik Kirim pesanan, lalu masukkan link jasa
                                pengiriman Shopee pada pop-up.
                            </p>
                        </div>
                        <span className="text-xs font-semibold text-[#E11D48]">
                            {urgentOrders.length} pesanan
                        </span>
                    </div>

                    {/* Desktop Table: Harus segera dikirim */}
                    <div className="mt-4 hidden overflow-hidden rounded-2xl border border-[#F3E8EC] bg-white lg:block">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-[#FDF2F5] text-[#706F6C]">
                                <tr>
                                    <th className="px-5 py-3.5 font-semibold">
                                        ID
                                    </th>
                                    <th className="px-5 py-3.5 font-semibold">
                                        Nama pembeli
                                    </th>
                                    <th className="px-5 py-3.5 font-semibold">
                                        Tanggal Kirim/Ambil
                                    </th>
                                    <th className="px-5 py-3.5 font-semibold">
                                        Total harga
                                    </th>
                                    <th className="px-5 py-3.5 font-semibold">
                                        Jenis Pesanan
                                    </th>
                                    <th className="px-5 py-3.5 font-semibold">
                                        Alamat Kirim
                                    </th>
                                    <th className="px-5 py-3.5 font-semibold">
                                        Detail
                                    </th>
                                    <th className="px-5 py-3.5 font-semibold">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F3E8EC]">
                                {urgentOrders.length > 0 ? (
                                    urgentOrders.map((item) => (
                                        <tr
                                            key={item.id}
                                            className="hover:bg-[#FFF9FA]"
                                        >
                                            <td className="px-5 py-4 font-semibold text-[#1B1B18]">
                                                {item.orderNumber}
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-[#1B1B18]">
                                                    {item.customerName}
                                                </p>
                                                <p className="mt-0.5 text-[11px] font-medium text-[#2563EB]">
                                                    {item.paymentBadge}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4 text-[#706F6C]">
                                                {item.deliveryDate}
                                            </td>
                                            <td className="px-5 py-4 font-bold text-[#1B1B18]">
                                                Rp
                                                {item.totalPrice.toLocaleString(
                                                    "id-ID",
                                                )}
                                            </td>
                                            <td className="px-5 py-4 text-[#706F6C]">
                                                {item.orderType}
                                            </td>
                                            <td className="max-w-[200px] px-5 py-4 text-[#1B1B18]">
                                                {item.shippingAddress}
                                            </td>
                                            <td className="px-5 py-4">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openDetailModal({
                                                            id: item.id,
                                                            orderNumber:
                                                                item.orderNumber,
                                                            status: item.status,
                                                            customerName:
                                                                item.customerName,
                                                            customerPhone:
                                                                item.customerPhone,
                                                            address:
                                                                item.shippingAddress,
                                                            deliveryDate:
                                                                item.deliveryDate,
                                                            totalPrice:
                                                                item.totalPrice,
                                                            paymentProofUrl:
                                                                "/images/strawberry-shortcake.png",
                                                        })
                                                    }
                                                    className="rounded-lg border border-[#F3E8EC] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1B1B18] transition hover:bg-[#FDF2F5]"
                                                >
                                                    Lihat detail
                                                </button>
                                            </td>
                                            <td className="px-5 py-4">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setKirimTarget({
                                                            id: item.id,
                                                            orderNumber:
                                                                item.orderNumber,
                                                            customerName:
                                                                item.customerName,
                                                            subtotal:
                                                                item.totalPrice,
                                                        })
                                                    }
                                                    className="rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#BE123C]"
                                                >
                                                    Kirim pesanan
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td
                                            colSpan={8}
                                            className="px-5 py-8 text-center text-xs text-[#706F6C]"
                                        >
                                            Semua pesanan siap kirim telah
                                            diproses.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Card: Harus segera dikirim */}
                    <div className="mt-4 overflow-hidden rounded-2xl border border-[#F3E8EC] bg-white lg:hidden">
                        <div className="bg-[#FDF2F5] px-4 py-2.5 text-[10px] font-semibold text-[#706F6C]">
                            ID · Nama pembeli · Jadwal & Jenis · Total · Aksi
                        </div>
                        {urgentOrders.length > 0 ? (
                            <div className="divide-y divide-[#F3E8EC]">
                                {urgentOrders.map((item) => (
                                    <div
                                        key={item.id}
                                        className="space-y-3 p-4"
                                    >
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <p className="text-xs font-bold text-[#1B1B18]">
                                                    {item.orderNumber}
                                                </p>
                                                <p className="mt-1 text-sm font-bold text-[#1B1B18]">
                                                    {item.customerName}{" "}
                                                    <span className="ml-1 text-xs font-semibold text-[#2563EB]">
                                                        · {item.paymentBadge}
                                                    </span>
                                                </p>
                                                <p className="mt-0.5 text-xs text-[#706F6C]">
                                                    {item.orderType} ·{" "}
                                                    {item.deliveryDate}
                                                </p>
                                                <p className="mt-0.5 text-xs text-[#706F6C]">
                                                    {item.shippingAddress}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-xs font-semibold text-[#2563EB]">
                                                    {item.status}
                                                </span>
                                                <p className="mt-1 text-sm font-bold text-[#1B1B18]">
                                                    Rp
                                                    {item.totalPrice.toLocaleString(
                                                        "id-ID",
                                                    )}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex gap-2.5 pt-1">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openDetailModal({
                                                        id: item.id,
                                                        orderNumber:
                                                            item.orderNumber,
                                                        status: item.status,
                                                        customerName:
                                                            item.customerName,
                                                        customerPhone:
                                                            item.customerPhone,
                                                        address:
                                                            item.shippingAddress,
                                                        deliveryDate:
                                                            item.deliveryDate,
                                                        totalPrice:
                                                            item.totalPrice,
                                                        paymentProofUrl:
                                                            "/images/strawberry-shortcake.png",
                                                    })
                                                }
                                                className="w-1/3 rounded-xl border border-[#F3E8EC] bg-white py-2.5 text-xs font-semibold text-[#E11D48]"
                                            >
                                                Lihat detail
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setKirimTarget({
                                                        id: item.id,
                                                        orderNumber:
                                                            item.orderNumber,
                                                        customerName:
                                                            item.customerName,
                                                        subtotal:
                                                            item.totalPrice,
                                                    })
                                                }
                                                className="flex-1 rounded-xl bg-[#E11D48] py-2.5 text-xs font-semibold text-white"
                                            >
                                                Kirim pesanan
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="p-6 text-center text-xs text-[#706F6C]">
                                Semua pesanan siap kirim telah diproses.
                            </p>
                        )}
                    </div>
                </div>

                {/* ================= DAFTAR PESANAN TERKONFIRMASI ================= */}
                <div>
                    <div className="flex items-end justify-between">
                        <h2 className="text-lg font-bold text-[#1B1B18] sm:text-xl">
                            Daftar pesanan
                        </h2>
                        <span className="text-xs font-semibold text-[#E11D48] sm:font-normal sm:text-[#706F6C]">
                            Pesanan terkonfirmasi
                        </span>
                    </div>

                    {/* Search & Filter */}
                    <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari nama pembeli atau ID pesanan..."
                            className="flex-1 rounded-xl border border-[#F3E8EC] bg-white px-4 py-2.5 text-xs text-[#1B1B18] placeholder-[#A1A09C] focus:border-[#E11D48] focus:outline-none"
                        />
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="w-full rounded-xl border border-[#F3E8EC] bg-white px-4 py-2.5 text-xs font-medium text-[#1B1B18] focus:border-[#E11D48] focus:outline-none sm:w-56"
                        >
                            <option value="Semua status aktif">
                                Semua status aktif
                            </option>
                            <option value="Menunggu pembayaran">
                                Menunggu pembayaran
                            </option>
                            <option value="Diproses">Diproses</option>
                            <option value="Dalam Pengiriman">
                                Dalam Pengiriman
                            </option>
                            <option value="Siap Diambil">Siap Diambil</option>
                            <option value="Selesai">Selesai</option>
                        </select>
                    </div>

                    {/* Desktop Grouped Table */}
                    <div className="mt-4 hidden overflow-hidden rounded-2xl border border-[#F3E8EC] bg-white lg:block">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-[#FDF2F5] text-[#706F6C]">
                                <tr>
                                    <th className="px-5 py-3.5 font-semibold">
                                        ID
                                    </th>
                                    <th className="px-5 py-3.5 font-semibold">
                                        Nama pembeli
                                    </th>
                                    <th className="px-5 py-3.5 font-semibold">
                                        Tanggal dikirim
                                    </th>
                                    <th className="px-5 py-3.5 font-semibold">
                                        Total harga
                                    </th>
                                    <th className="px-5 py-3.5 font-semibold">
                                        Detail
                                    </th>
                                    <th className="px-5 py-3.5 font-semibold">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F3E8EC]">
                                {Object.entries(groupedOrders).map(
                                    ([groupTitle, rows]) => (
                                        <React.Fragment key={groupTitle}>
                                            <tr className="bg-[#FFF9FA]">
                                                <td
                                                    colSpan={5}
                                                    className="px-5 py-2.5 text-[11px] font-bold text-[#1B1B18]"
                                                >
                                                    {groupTitle}
                                                </td>
                                                <td className="px-5 py-2.5 text-right text-[11px] text-[#706F6C]">
                                                    {rows.length} pesanan
                                                </td>
                                            </tr>
                                            {rows.map((row) => (
                                                <tr
                                                    key={row.id}
                                                    className="hover:bg-[#FFF9FA]"
                                                >
                                                    <td className="px-5 py-4 font-semibold text-[#1B1B18]">
                                                        {row.orderNumber}
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <p className="font-semibold text-[#1B1B18]">
                                                            {row.customerName}
                                                        </p>
                                                        <p className="mt-0.5 text-[11px] text-[#706F6C]">
                                                            {row.orderStatus}
                                                        </p>
                                                    </td>
                                                    <td className="px-5 py-4 text-[#706F6C]">
                                                        {row.deliveryDateLabel}
                                                    </td>
                                                    <td className="px-5 py-4 font-bold text-[#1B1B18]">
                                                        Rp
                                                        {row.totalPrice.toLocaleString(
                                                            "id-ID",
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openDetailModal(
                                                                    {
                                                                        id: row.id,
                                                                        orderNumber:
                                                                            row.orderNumber,
                                                                        status: row.orderStatus,
                                                                        customerName:
                                                                            row.customerName,
                                                                        customerPhone:
                                                                            row.customerPhone,
                                                                        address:
                                                                            row.address,
                                                                        deliveryDate:
                                                                            row.deliveryDateLabel,
                                                                        totalPrice:
                                                                            row.totalPrice,
                                                                        paymentProofUrl:
                                                                            row.paymentProofUrl,
                                                                    },
                                                                )
                                                            }
                                                            className="rounded-lg border border-[#F3E8EC] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1B1B18] transition hover:bg-[#FDF2F5]"
                                                        >
                                                            Lihat detail
                                                        </button>
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        {row.actionType ===
                                                        "validate_payment" ? (
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleValidatePayment(
                                                                            row,
                                                                        )
                                                                    }
                                                                    title="Validasi bukti pembayaran (Lunas)"
                                                                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E11D48] text-white transition hover:bg-[#BE123C]"
                                                                >
                                                                    <svg
                                                                        className="h-3.5 w-3.5"
                                                                        viewBox="0 0 24 24"
                                                                        fill="none"
                                                                        stroke="currentColor"
                                                                        strokeWidth="2.8"
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                    >
                                                                        <polyline points="20 6 9 17 4 12" />
                                                                    </svg>
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setTolakTarget(
                                                                            {
                                                                                id: row.id,
                                                                                orderNumber:
                                                                                    row.orderNumber,
                                                                                customerName:
                                                                                    row.customerName,
                                                                                subtotal:
                                                                                    row.totalPrice,
                                                                            },
                                                                        )
                                                                    }
                                                                    title="Tolak pembayaran / Lewat tenggat H+1"
                                                                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#F3E8EC] bg-white text-[#706F6C] transition hover:bg-[#FDF2F5] hover:text-[#E11D48]"
                                                                >
                                                                    <svg
                                                                        className="h-3.5 w-3.5"
                                                                        viewBox="0 0 24 24"
                                                                        fill="none"
                                                                        stroke="currentColor"
                                                                        strokeWidth="2.4"
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                    >
                                                                        <line
                                                                            x1="18"
                                                                            y1="6"
                                                                            x2="6"
                                                                            y2="18"
                                                                        />
                                                                        <line
                                                                            x1="6"
                                                                            y1="6"
                                                                            x2="18"
                                                                            y2="18"
                                                                        />
                                                                    </svg>
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <span className="text-xs text-[#706F6C]">
                                                                {
                                                                    row.actionLabel
                                                                }
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </React.Fragment>
                                    ),
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Grouped List */}
                    <div className="mt-4 overflow-hidden rounded-2xl border border-[#F3E8EC] bg-white lg:hidden">
                        <div className="h-3 bg-[#FDF2F5]" />
                        {Object.entries(groupedOrders).map(
                            ([groupTitle, rows]) => (
                                <div key={groupTitle}>
                                    <div className="flex items-center justify-between border-y border-[#F3E8EC] bg-[#FFF9FA] px-4 py-2.5 text-xs">
                                        <span className="font-bold text-[#1B1B18]">
                                            {groupTitle}
                                        </span>
                                        <span className="text-[#706F6C]">
                                            {rows.length} pesanan
                                        </span>
                                    </div>
                                    <div className="divide-y divide-[#F3E8EC]">
                                        {rows.map((row) => (
                                            <div
                                                key={row.id}
                                                className="space-y-3 p-4"
                                            >
                                                <div className="flex items-start justify-between">
                                                    <div>
                                                        <p className="text-xs font-bold text-[#E11D48]">
                                                            {row.orderNumber}
                                                        </p>
                                                        <p className="mt-0.5 text-sm font-bold text-[#1B1B18]">
                                                            {row.customerName}
                                                        </p>
                                                        <p className="mt-0.5 text-xs text-[#706F6C]">
                                                            {
                                                                row.deliveryDateLabel
                                                            }
                                                        </p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-sm font-bold text-[#1B1B18]">
                                                            Rp
                                                            {row.totalPrice.toLocaleString(
                                                                "id-ID",
                                                            )}
                                                        </p>
                                                        <p className="mt-0.5 text-xs text-[#706F6C]">
                                                            {row.orderStatus}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between pt-1">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openDetailModal({
                                                                id: row.id,
                                                                orderNumber:
                                                                    row.orderNumber,
                                                                status: row.orderStatus,
                                                                customerName:
                                                                    row.customerName,
                                                                customerPhone:
                                                                    row.customerPhone,
                                                                address:
                                                                    row.address,
                                                                deliveryDate:
                                                                    row.deliveryDateLabel,
                                                                totalPrice:
                                                                    row.totalPrice,
                                                                paymentProofUrl:
                                                                    row.paymentProofUrl,
                                                            })
                                                        }
                                                        className="rounded-xl border border-[#F3E8EC] bg-white px-5 py-2 text-xs font-semibold text-[#E11D48]"
                                                    >
                                                        Lihat detail
                                                    </button>

                                                    {row.actionType ===
                                                    "validate_payment" ? (
                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleValidatePayment(
                                                                        row,
                                                                    )
                                                                }
                                                                title="Validasi bukti pembayaran (Lunas)"
                                                                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E11D48] text-white"
                                                            >
                                                                <svg
                                                                    className="h-4 w-4"
                                                                    viewBox="0 0 24 24"
                                                                    fill="none"
                                                                    stroke="currentColor"
                                                                    strokeWidth="2.8"
                                                                >
                                                                    <polyline points="20 6 9 17 4 12" />
                                                                </svg>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setTolakTarget(
                                                                        {
                                                                            id: row.id,
                                                                            orderNumber:
                                                                                row.orderNumber,
                                                                            customerName:
                                                                                row.customerName,
                                                                            subtotal:
                                                                                row.totalPrice,
                                                                        },
                                                                    )
                                                                }
                                                                title="Tolak pembayaran / Lewat tenggat H+1"
                                                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#F3E8EC] bg-white text-[#E11D48]"
                                                            >
                                                                <svg
                                                                    className="h-4 w-4"
                                                                    viewBox="0 0 24 24"
                                                                    fill="none"
                                                                    stroke="currentColor"
                                                                    strokeWidth="2.4"
                                                                >
                                                                    <line
                                                                        x1="18"
                                                                        y1="6"
                                                                        x2="6"
                                                                        y2="18"
                                                                    />
                                                                    <line
                                                                        x1="6"
                                                                        y1="6"
                                                                        x2="18"
                                                                        y2="18"
                                                                    />
                                                                </svg>
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-[#706F6C]">
                                                            {row.actionLabel}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ),
                        )}
                    </div>

                    {/* Pagination Info */}
                    <div className="mt-4 flex flex-col justify-between gap-2 text-xs text-[#706F6C] sm:flex-row sm:items-center">
                        <div>
                            <p>
                                Menampilkan {filteredConfirmed.length} pesanan
                                terkonfirmasi
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#A1A09C]">
                                Dikelompokkan berdasarkan tanggal dibuat ·
                                terbaru lebih dahulu
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            <span>← Sebelumnya</span>
                            <span className="font-bold text-[#1B1B18]">1</span>
                            <span>2</span>
                            <span>3</span>
                            <span>...</span>
                            <span>8</span>
                            <span>Berikutnya →</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* 3 Pop-up dari components/popup/ */}
            <KirimPesanan
                isOpen={Boolean(kirimTarget)}
                order={kirimTarget}
                onClose={() => setKirimTarget(null)}
                onConfirm={handleSendOrder}
            />

            <TolakPesanan
                isOpen={Boolean(tolakTarget)}
                order={tolakTarget}
                onClose={() => setTolakTarget(null)}
                onConfirm={handleRejectPayment}
            />

            <DetailPesanan
                isOpen={Boolean(detailTarget)}
                order={detailTarget}
                onClose={() => setDetailTarget(null)}
            />
        </AdminLayout>
    );
}
