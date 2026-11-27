import { Head } from "@inertiajs/react";
import React from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import {
    DetailPesanan,
    type DetailPesananData,
} from "@/components/popup/DetailPesanan";
import {
    KonfirmasiPesanan,
    type PopupOrderSummary,
} from "@/components/popup/KonfirmasiPesanan";
import { TolakPesanan } from "@/components/popup/TolakPesanan";

interface IncomingOrderRecord {
    id: string;
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    address: string;
    deliveryMethod: string;
    deliveryDate: string;
    deliveryTime: string;
    createdDate: string;
    status: string;
    subtotal: number;
    shippingFee: number;
    mobileItems: {
        name: string;
        description: string;
        note: string;
        price: number;
        qty: number;
        image: string;
    }[];
    detailItems: {
        name: string;
        sizeOrVariant: string;
        toppingOrDetail: string;
        customNote?: string;
        price: number;
        qty: number;
    }[];
    customReference?: {
        title: string;
        description: string;
        subDescription?: string;
        fileName: string;
        imageUrl: string;
    };
}

const INITIAL_ORDERS: IncomingOrderRecord[] = [
    {
        id: "ord-1",
        orderNumber: "PC-261124-018",
        customerName: "Naya Putri",
        customerPhone: "0812 0000 0018",
        address: "Alamat belum tercantum",
        deliveryMethod: "Delivery",
        deliveryDate: "30 Nov 2080",
        deliveryTime: "",
        createdDate: "24 November 2026",
        status: "Menunggu konfirmasi",
        subtotal: 210000,
        shippingFee: 15000,
        mobileItems: [
            {
                name: "BBC Cake",
                description: "Sponge cake lembut dengan krim putih & stroberi.",
                note: "Topping: stroberi segar",
                price: 150000,
                qty: 1,
                image: "/images/strawberry-shortcake.png",
            },
            {
                name: "Cookies",
                description: "1 box / 6 pcs chocolate chip cookies.",
                note: "Tanpa custom",
                price: 60000,
                qty: 1,
                image: "/images/chocolate-ganache.png",
            },
        ],
        detailItems: [
            {
                name: "BBC Cake",
                sizeOrVariant: "16 cm",
                toppingOrDetail: "Topping: stroberi segar",
                customNote:
                    "Custom: krim putih, dekorasi stroberi, tanpa tulisan.",
                price: 150000,
                qty: 1,
            },
            {
                name: "Cookies",
                sizeOrVariant: "1 box / 6 pcs",
                toppingOrDetail: "Varian: chocolate chip · Tanpa custom",
                price: 60000,
                qty: 1,
            },
        ],
        customReference: {
            title: "Gambar custom · Kue 1",
            description: "Referensi dekorasi krim putih dan stroberi.",
            subDescription: "Tanpa karakter atau tulisan tambahan.",
            fileName: "referensi-dekorasi.jpg",
            imageUrl: "/images/strawberry-shortcake.png",
        },
    },
    {
        id: "ord-2",
        orderNumber: "PC-261124-019",
        customerName: "Aulia Putri",
        customerPhone: "0812 3456 7890",
        address: "Jl. Ketintang Baru No. 18, Surabaya",
        deliveryMethod: "Delivery",
        deliveryDate: "27 Nov 2026",
        deliveryTime: "10.00–12.00",
        createdDate: "24 November 2026",
        status: "Menunggu konfirmasi",
        subtotal: 430000,
        shippingFee: 20000,
        mobileItems: [
            {
                name: "Strawberry Shortcake",
                description: "Sponge vanilla, krim ringan & stroberi.",
                note: "Stroberi ekstra",
                price: 200000,
                qty: 2,
                image: "/images/strawberry-shortcake.png",
            },
            {
                name: "Cookie n berry",
                description:
                    "Fudgy OG d10cm, tutty frutty cream, Nextar Noir biscuits, Nextar Noir crumbs and strawberry",
                note: "Kartu ucapan",
                price: 30000,
                qty: 1,
                image: "/images/chocolate-ganache.png",
            },
        ],
        detailItems: [
            {
                name: "Strawberry Shortcake",
                sizeOrVariant: "16 cm",
                toppingOrDetail: "Topping: stroberi ekstra",
                customNote: "Sponge vanilla, krim ringan & stroberi.",
                price: 200000,
                qty: 2,
            },
            {
                name: "Cookie n berry",
                sizeOrVariant: "10 cm",
                toppingOrDetail: "Catatan: Kartu ucapan",
                price: 30000,
                qty: 1,
            },
        ],
    },
];

export default function AdminKelolaToko() {
    const [orders, setOrders] =
        React.useState<IncomingOrderRecord[]>(INITIAL_ORDERS);
    const [searchQuery, setSearchQuery] = React.useState("");
    const [statusFilter, setStatusFilter] = React.useState(
        "Menunggu konfirmasi",
    );
    const [mobileTab, setMobileTab] = React.useState<"review" | "payment">(
        "review",
    );
    const [selectedMobileOrderId, setSelectedMobileOrderId] =
        React.useState<string>("ord-2");

    // State untuk 3 komponen pop-up
    const [konfirmasiOrder, setKonfirmasiOrder] =
        React.useState<PopupOrderSummary | null>(null);
    const [tolakOrder, setTolakOrder] =
        React.useState<PopupOrderSummary | null>(null);
    const [detailOrder, setDetailOrder] =
        React.useState<DetailPesananData | null>(null);

    const filteredOrders = orders.filter((item) => {
        const matchesQuery =
            item.customerName
                .toLowerCase()
                .includes(searchQuery.toLowerCase()) ||
            item.orderNumber.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus =
            statusFilter === "Semua" || item.status === statusFilter;
        return matchesQuery && matchesStatus;
    });

    const activeMobileOrder =
        filteredOrders.find((o) => o.id === selectedMobileOrderId) ??
        filteredOrders[0] ??
        null;

    const openKonfirmasiPopup = (order: IncomingOrderRecord) => {
        setKonfirmasiOrder({
            id: order.id,
            orderNumber: order.orderNumber,
            customerName: order.customerName,
            subtotal: order.subtotal,
        });
    };

    const openTolakPopup = (order: IncomingOrderRecord) => {
        setTolakOrder({
            id: order.id,
            orderNumber: order.orderNumber,
            customerName: order.customerName,
            subtotal: order.subtotal,
        });
    };

    const openDetailPopup = (order: IncomingOrderRecord) => {
        setDetailOrder({
            id: order.id,
            orderNumber: order.orderNumber,
            status: "Dibuat",
            createdDate: order.createdDate,
            customerName: order.customerName,
            customerPhone: order.customerPhone,
            deliveryMethod: order.deliveryMethod,
            deliverySchedule: order.deliveryTime
                ? `${order.deliveryDate} · ${order.deliveryTime}`
                : order.deliveryDate,
            deliveryAddress: order.address,
            items: order.detailItems,
            customReference: order.customReference,
            subtotal: order.subtotal,
            shippingFee: order.shippingFee,
            currentTotal: order.subtotal,
            paymentProofUrl: null,
            shippingLink: null,
        });
    };

    const handleConfirmOrder = ({
        orderId,
        totalBill,
    }: {
        orderId: string;
        shippingFee: number;
        customFee: number;
        totalBill: number;
    }) => {
        setOrders((prev) => prev.filter((item) => item.id !== orderId));
        setKonfirmasiOrder(null);
        alert(
            `Pesanan disetujui dengan total tagihan Rp${totalBill.toLocaleString("id-ID")} dan diteruskan ke Daftar pesanan.`,
        );
    };

    const handleRejectOrder = ({
        orderId,
        reason,
    }: {
        orderId: string;
        reason: string;
    }) => {
        setOrders((prev) => prev.filter((item) => item.id !== orderId));
        setTolakOrder(null);
        alert(`Pesanan ditolak dengan alasan: "${reason}"`);
    };

    return (
        <AdminLayout>
            <Head title="Kelola Toko - Ruang Penjual" />

            {/* ================= DESKTOP VIEW ================= */}
            <div className="hidden lg:block">
                <div className="flex items-start justify-between">
                    <div>
                        <p className="text-[11px] font-bold tracking-wider text-[#E11D48] uppercase">
                            TOKO / PESANAN MASUK
                        </p>
                        <h1 className="mt-1 text-3xl font-bold text-[#1B1B18]">
                            Kelola toko
                        </h1>
                        <p className="mt-1 text-xs text-[#706F6C]">
                            Tinjau detail, tentukan ongkir, lalu konfirmasi
                            pesanan pelangganmu.
                        </p>
                    </div>
                    <span className="rounded-full border border-[#F3E8EC] bg-white px-4 py-1.5 text-xs font-medium text-[#706F6C]">
                        24 November 2026
                    </span>
                </div>

                {/* Summary Cards */}
                <div className="mt-6 grid grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-[#F3E8EC] bg-white p-6">
                        <p className="text-xs text-[#706F6C]">Pesanan masuk</p>
                        <p className="mt-2 text-3xl font-bold text-[#1B1B18]">
                            {orders.length}
                        </p>
                        <p className="mt-1.5 text-xs font-medium text-[#E11D48]">
                            Menunggu konfirmasi penjual
                        </p>
                    </div>
                    <div className="rounded-2xl border border-[#F3E8EC] bg-white p-6">
                        <p className="text-xs text-[#706F6C]">
                            Pesanan selesai
                        </p>
                        <p className="mt-2 text-3xl font-bold text-[#1B1B18]">
                            26
                        </p>
                        <p className="mt-1.5 text-xs font-medium text-[#10B981]">
                            Cerita manis sudah tersampaikan
                        </p>
                    </div>
                </div>

                {/* Section Pesanan Masuk */}
                <div className="mt-8">
                    <div className="flex items-end justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-[#1B1B18]">
                                Pesanan masuk
                            </h2>
                            <p className="mt-0.5 text-xs text-[#706F6C]">
                                Pesanan yang disetujui akan diteruskan ke Daftar
                                pesanan.
                            </p>
                        </div>
                        <span className="text-xs text-[#706F6C]">
                            {filteredOrders.length} pesanan perlu ditinjau
                        </span>
                    </div>

                    {/* Search & Filter */}
                    <div className="mt-4 flex gap-3">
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
                            className="w-56 rounded-xl border border-[#F3E8EC] bg-white px-4 py-2.5 text-xs font-medium text-[#1B1B18] focus:border-[#E11D48] focus:outline-none"
                        >
                            <option value="Menunggu konfirmasi">
                                Menunggu konfirmasi
                            </option>
                            <option value="Semua">Semua status</option>
                        </select>
                    </div>

                    {/* Table */}
                    <div className="mt-4 overflow-hidden rounded-2xl border border-[#F3E8EC] bg-white">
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
                                        Alamat pembeli
                                    </th>
                                    <th className="px-5 py-3.5 font-semibold">
                                        Tgl kirim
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
                                {filteredOrders.length > 0 ? (
                                    filteredOrders.map((order) => (
                                        <tr
                                            key={order.id}
                                            className="transition hover:bg-[#FFF9FA]"
                                        >
                                            <td className="px-5 py-4 font-semibold text-[#1B1B18]">
                                                {order.orderNumber}
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-[#1B1B18]">
                                                    {order.customerName}
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-[#706F6C]">
                                                    {order.status}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4 text-[#706F6C]">
                                                {order.address}
                                            </td>
                                            <td className="px-5 py-4 text-[#706F6C]">
                                                <p>{order.deliveryDate}</p>
                                                {order.deliveryTime && (
                                                    <p className="mt-0.5 text-[11px]">
                                                        {order.deliveryTime}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-5 py-4">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openDetailPopup(order)
                                                    }
                                                    className="rounded-lg border border-[#F3E8EC] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1B1B18] transition hover:bg-[#FDF2F5]"
                                                >
                                                    Lihat detail
                                                </button>
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openKonfirmasiPopup(
                                                                order,
                                                            )
                                                        }
                                                        title="Setujui pesanan"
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
                                                            openTolakPopup(
                                                                order,
                                                            )
                                                        }
                                                        title="Tolak pesanan"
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
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-5 py-8 text-center text-xs text-[#706F6C]"
                                        >
                                            Tidak ada pesanan masuk yang sesuai.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination Info */}
                    <div className="mt-4 flex items-center justify-between text-xs text-[#706F6C]">
                        <span>
                            Menampilkan 1–{filteredOrders.length} dari{" "}
                            {filteredOrders.length} pesanan masuk
                        </span>
                        <div className="flex items-center gap-3">
                            <span>← Sebelumnya</span>
                            <span className="font-bold text-[#1B1B18]">1</span>
                            <span>Berikutnya →</span>
                        </div>
                    </div>

                    {/* Helper Info Box */}
                    <div className="mt-6 rounded-2xl bg-[#FFF8F5] px-5 py-4 text-xs">
                        <p className="font-semibold text-[#1B1B18]">
                            Dari pesanan masuk ke dapur Pacotta
                        </p>
                        <p className="mt-1 text-[#706F6C]">
                            Checklist → tentukan ongkir & total tagihan →
                            konfirmasi → Daftar pesanan.
                            <br />
                            Cancel → tambahkan alasan penolakan untuk pembeli.
                        </p>
                    </div>
                </div>
            </div>

            {/* ================= MOBILE VIEW ================= */}
            <div className="block space-y-5 lg:hidden">
                <div>
                    <p className="text-xs text-[#706F6C]">
                        Senin, 23 November 2026
                    </p>
                    <h1 className="mt-1 text-3xl font-bold text-[#1B1B18]">
                        Pesanan masuk
                    </h1>
                </div>

                {/* Mobile Tabs */}
                <div className="grid grid-cols-2 rounded-2xl bg-[#FDF2F5] p-1.5 text-xs">
                    <button
                        type="button"
                        onClick={() => setMobileTab("review")}
                        className={`rounded-xl py-2.5 font-semibold transition ${
                            mobileTab === "review"
                                ? "bg-white text-[#E11D48] shadow-2xs"
                                : "text-[#706F6C]"
                        }`}
                    >
                        Perlu ditinjau{" "}
                        <span className="ml-1">
                            {String(orders.length).padStart(2, "0")}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setMobileTab("payment")}
                        className={`rounded-xl py-2.5 font-semibold transition ${
                            mobileTab === "payment"
                                ? "bg-white text-[#E11D48] shadow-2xs"
                                : "text-[#706F6C]"
                        }`}
                    >
                        Bukti bayar <span className="ml-1">03</span>
                    </button>
                </div>

                {/* Mobile Order List */}
                <div className="overflow-hidden rounded-2xl border border-[#F3E8EC] bg-white">
                    <div className="flex justify-between border-b border-[#F3E8EC] px-4 py-3 text-[10px] font-bold tracking-wider text-[#706F6C] uppercase">
                        <span>PELANGGAN / PESANAN</span>
                        <span>TOTAL</span>
                    </div>
                    <div className="divide-y divide-[#F3E8EC]">
                        {filteredOrders.map((order) => {
                            const isSelected =
                                activeMobileOrder?.id === order.id;
                            return (
                                <button
                                    key={order.id}
                                    type="button"
                                    onClick={() =>
                                        setSelectedMobileOrderId(order.id)
                                    }
                                    className={`flex w-full items-center justify-between px-4 py-3.5 text-left transition ${
                                        isSelected ? "bg-[#FDF2F5]" : "bg-white"
                                    }`}
                                >
                                    <div>
                                        <p
                                            className={`text-sm font-bold ${
                                                isSelected
                                                    ? "text-[#E11D48]"
                                                    : "text-[#1B1B18]"
                                            }`}
                                        >
                                            #{order.orderNumber}
                                        </p>
                                        <p className="mt-0.5 text-xs text-[#706F6C]">
                                            {order.customerName}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-bold text-[#1B1B18]">
                                            Rp
                                            {order.subtotal.toLocaleString(
                                                "id-ID",
                                            )}
                                        </p>
                                        <p className="mt-0.5 text-xs text-[#706F6C]">
                                            Dibuat
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Mobile Review Card */}
                {activeMobileOrder && (
                    <div className="rounded-2xl border border-[#F3E8EC] bg-white p-5">
                        <p className="text-[10px] font-bold tracking-wider text-[#E11D48] uppercase">
                            TINJAU PESANAN
                        </p>
                        <h2 className="mt-1 text-2xl font-bold text-[#1B1B18]">
                            #{activeMobileOrder.orderNumber}
                        </h2>
                        <p className="mt-0.5 text-xs text-[#706F6C]">
                            Dibuat · Menunggu review
                        </p>

                        <div className="mt-4 border-t border-[#F3E8EC] pt-4">
                            <p className="text-sm font-bold text-[#1B1B18]">
                                {activeMobileOrder.customerName}
                            </p>
                            <a
                                href={`https://wa.me/${activeMobileOrder.customerPhone.replace(/\s+/g, "").replace(/^0/, "62")}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-1 inline-block text-xs font-medium text-[#E11D48]"
                            >
                                {activeMobileOrder.customerPhone} · WhatsApp ↗
                            </a>
                            <p className="mt-2 text-xs leading-relaxed text-[#706F6C]">
                                Delivery · {activeMobileOrder.deliveryDate}
                                {activeMobileOrder.deliveryTime &&
                                    `, ${activeMobileOrder.deliveryTime}`}
                                <br />
                                {activeMobileOrder.address}
                            </p>
                        </div>

                        <div className="mt-4 border-t border-[#F3E8EC] pt-4">
                            <h3 className="text-base font-bold text-[#1B1B18]">
                                Seluruh kue dalam pesanan
                            </h3>
                            <p className="mt-0.5 text-xs text-[#706F6C]">
                                Bahan dan topping tersimpan per item
                            </p>

                            <div className="mt-4 space-y-5">
                                {activeMobileOrder.mobileItems.map(
                                    (cake, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-start gap-3.5"
                                        >
                                            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#FDF2F5]">
                                                <img
                                                    src={cake.image}
                                                    alt={cake.name}
                                                    className="h-full w-full object-cover"
                                                />
                                            </div>
                                            <div className="flex-1">
                                                <p className="text-sm font-bold text-[#1B1B18]">
                                                    {cake.name}
                                                </p>
                                                <p className="mt-0.5 text-[11px] leading-snug text-[#706F6C]">
                                                    {cake.description}
                                                </p>
                                                <p className="mt-2 text-[11px] text-[#706F6C]">
                                                    {cake.note} ·
                                                </p>
                                                <div className="mt-1.5 flex items-center justify-between text-xs">
                                                    <span className="text-[#706F6C]">
                                                        Harga / kue
                                                    </span>
                                                    <span className="font-semibold text-[#1B1B18]">
                                                        Rp{cake.price}
                                                    </span>
                                                </div>
                                                <div className="mt-1 flex items-center justify-between text-xs">
                                                    <span className="text-[#706F6C]">
                                                        Jumlah{" "}
                                                        <strong className="ml-2 text-[#1B1B18]">
                                                            {cake.qty}
                                                        </strong>
                                                    </span>
                                                    <span className="text-[#706F6C]">
                                                        Subtotal{" "}
                                                        <strong className="ml-1 text-sm text-[#1B1B18]">
                                                            Rp
                                                            {cake.price *
                                                                cake.qty}
                                                        </strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    ),
                                )}
                            </div>
                        </div>

                        {/* Mobile Action Buttons */}
                        <div className="mt-6 flex gap-3">
                            <button
                                type="button"
                                onClick={() =>
                                    openTolakPopup(activeMobileOrder)
                                }
                                className="w-1/3 rounded-xl border border-[#F3E8EC] bg-white py-3 text-xs font-semibold text-[#1B1B18] transition hover:bg-[#FDF2F5]"
                            >
                                Tolak
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    openKonfirmasiPopup(activeMobileOrder)
                                }
                                className="flex-1 rounded-xl bg-[#E11D48] py-3 text-xs font-semibold text-white transition hover:bg-[#BE123C]"
                            >
                                Setujui pesanan
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* 3 Komponen Pop-Up dari components/popups/ */}
            <KonfirmasiPesanan
                isOpen={Boolean(konfirmasiOrder)}
                order={konfirmasiOrder}
                onClose={() => setKonfirmasiOrder(null)}
                onConfirm={handleConfirmOrder}
            />

            <TolakPesanan
                isOpen={Boolean(tolakOrder)}
                order={tolakOrder}
                onClose={() => setTolakOrder(null)}
                onConfirm={handleRejectOrder}
            />

            <DetailPesanan
                isOpen={Boolean(detailOrder)}
                order={detailOrder}
                onClose={() => setDetailOrder(null)}
            />
        </AdminLayout>
    );
}
