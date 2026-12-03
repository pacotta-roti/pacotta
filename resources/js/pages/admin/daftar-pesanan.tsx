// src/pages/admin/pesanan.tsx
import { Head } from '@inertiajs/react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { RejectOrderModal } from '@/components/popups/RejectOrderModal';
import { ShipOrderModal } from '@/components/popups/ShipOrderModal';
import {
    formatRpNoSpace,
    initialConfirmedOrders,
    type AdminOrder,
} from '@/data/adminDummy';

export default function DaftarPesanan() {
    const [orders, setOrders] = useState<AdminOrder[]>(initialConfirmedOrders);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('Semua status aktif');
    const [shipModalOrder, setShipModalOrder] = useState<AdminOrder | null>(
        null,
    );
    const [rejectModalOrder, setRejectModalOrder] = useState<AdminOrder | null>(
        null,
    );
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    const showToast = (msg: string) => {
        setToastMessage(msg);
        window.setTimeout(() => {
            setToastMessage((prev) => (prev === msg ? null : prev));
        }, 3500);
    };

    const urgentOrders = useMemo(
        () =>
            orders.filter((o) => o.isUrgentShipment && o.status === 'Diproses'),
        [orders],
    );

    const filteredOrders = useMemo(() => {
        return orders.filter((order) => {
            const q = searchQuery.trim().toLowerCase();
            const matchesSearch =
                !q ||
                order.customerName.toLowerCase().includes(q) ||
                order.orderNumber.toLowerCase().includes(q);
            const matchesStatus =
                statusFilter === 'Semua status aktif' ||
                order.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [orders, searchQuery, statusFilter]);

    const groupedOrders = useMemo(() => {
        const groups: { dateLabel: string; rows: AdminOrder[] }[] = [];
        for (const row of filteredOrders) {
            const existing = groups.find(
                (g) => g.dateLabel === row.createdDateGroup,
            );
            if (existing) {
                existing.rows.push(row);
            } else {
                groups.push({ dateLabel: row.createdDateGroup, rows: [row] });
            }
        }
        return groups;
    }, [filteredOrders]);

    const handleMarkPaid = (orderId: string) => {
        setOrders((prev) =>
            prev.map((o) =>
                o.id === orderId
                    ? {
                          ...o,
                          status: 'Diproses',
                          paymentBadge: 'Lunas',
                          isUrgentShipment: true,
                      }
                    : o,
            ),
        );
        showToast('Pembayaran dikonfirmasi, status pesanan menjadi Diproses.');
    };

    const handleRejectConfirmedOrder = (orderId: string, reason: string) => {
        setOrders((prev) =>
            prev.map((o) =>
                o.id === orderId ? { ...o, status: 'Dibatalkan' } : o,
            ),
        );
        setRejectModalOrder(null);
        showToast(`Pesanan dibatalkan (${reason}).`);
    };

    const handleShipOrder = (orderId: string, trackingLink: string) => {
        setOrders((prev) =>
            prev.map((o) =>
                o.id === orderId
                    ? {
                          ...o,
                          status: 'Dalam Pengiriman',
                          scheduleDateLabel: '24 Nov 2026',
                          isUrgentShipment: false,
                          trackingLink,
                      }
                    : o,
            ),
        );
        setShipModalOrder(null);
        showToast(
            'Link pengiriman Shopee tersimpan, status menjadi Dalam Pengiriman.',
        );
    };

    const kpiCards = [
        {
            label: 'Terkonfirmasi',
            value: 8,
            subtext: 'Dari Kelola toko',
            subColor: 'text-[#D91B5C]',
        },
        {
            label: 'Menunggu Bayar',
            value: 12,
            subtext: 'Cek tagihan & bukti',
            subColor: 'text-[#B45309]',
        },
        {
            label: 'Diproses',
            value: 6,
            subtext: 'Sedang disiapkan',
            subColor: 'text-[#2563EB]',
        },
        {
            label: 'Dikirim/Siap Diambil',
            value: 4,
            subtext: 'Menuju pelanggan',
            subColor: 'text-[#7C3AED]',
        },
        {
            label: 'Selesai',
            value: 26,
            subtext: 'Cerita tersampaikan',
            subColor: 'text-[#16A34A]',
        },
    ];

    const renderDesktopAction = (order: AdminOrder) => {
        if (order.status === 'Menunggu pembayaran') {
            return (
                <div className="inline-flex items-center gap-2">
                    <button
                        type="button"
                        aria-label={`Konfirmasi bayar ${order.orderNumber}`}
                        onClick={() => handleMarkPaid(order.id)}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-[#D91B5C] text-white transition-colors hover:bg-[#BE164F]"
                    >
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                    </button>
                    <button
                        type="button"
                        aria-label={`Batalkan ${order.orderNumber}`}
                        onClick={() => setRejectModalOrder(order)}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#EFE6E9] bg-white text-[#524E50] transition-colors hover:border-[#D91B5C]/40 hover:text-[#D91B5C]"
                    >
                        <X className="h-3.5 w-3.5" strokeWidth={2.2} />
                    </button>
                </div>
            );
        }

        if (order.isUrgentShipment) {
            return (
                <span className="text-[11px] text-[#8A8A8E]">
                    Kirim di bagian atas
                </span>
            );
        }

        if (order.status === 'Dalam Pengiriman') {
            return (
                <span className="text-[11px] text-[#9A9A9A]">
                    Menunggu Pembayaran
                </span>
            );
        }

        if (order.status === 'Siap Diambil') {
            return (
                <span className="text-[11px] font-medium text-[#D91B5C]">
                    Dibatalkan
                </span>
            );
        }

        return (
            <span className="text-[11px] font-medium text-[#D91B5C]">
                Lewat Tenggat
            </span>
        );
    };

    const renderMobileAction = (order: AdminOrder) => {
        if (order.status === 'Menunggu pembayaran') {
            return (
                <div className="inline-flex items-center gap-2">
                    <button
                        type="button"
                        aria-label={`Konfirmasi bayar ${order.orderNumber}`}
                        onClick={() => handleMarkPaid(order.id)}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#D91B5C] text-white"
                    >
                        <Check className="h-4 w-4" strokeWidth={2.5} />
                    </button>
                    <button
                        type="button"
                        aria-label={`Batalkan ${order.orderNumber}`}
                        onClick={() => setRejectModalOrder(order)}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#F3DCE4] bg-white text-[#D91B5C]"
                    >
                        <X className="h-4 w-4" strokeWidth={2.2} />
                    </button>
                </div>
            );
        }

        return <span className="text-xs text-[#9A9A9A]">Tidak ada aksi</span>;
    };

    return (
        <AdminLayout activeSection="daftar-pesanan">
            <Head title="Daftar Pesanan — pacotta" />

            {toastMessage && (
                <div className="mb-4 rounded-2xl border border-[#F3DCE4] bg-[#FDF2F5] px-4 py-3 text-xs font-medium text-[#D91B5C]">
                    {toastMessage}
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                <div>
                    <p className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
                        PESANAN / RINGKASAN
                    </p>
                    <h1 className="mt-2 text-[32px] leading-tight font-bold tracking-tight text-[#1E1E1E]">
                        Setiap pesanan, satu cerita.
                    </h1>
                    <p className="mt-1.5 text-sm text-[#7A7275]">
                        Kelola pembayaran dan proses pembuatan pesanan yang
                        sudah dikonfirmasi.
                    </p>
                    <p className="mt-3 text-[11px] text-[#9A9A9A]">
                        Ringkasan awal · 24 November 2026
                    </p>
                </div>

                <div className="mt-2 self-start rounded-xl border border-[#F5ECEF] bg-white px-4 py-2 text-xs text-[#7A7275] sm:mt-0">
                    24 November 2026
                </div>
            </div>

            {/* 5 Status KPI Cards */}
            <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
                {kpiCards.map((card) => (
                    <div
                        key={card.label}
                        className="rounded-[20px] border border-[#F5ECEF] bg-white p-4 sm:p-5"
                    >
                        <p className="text-xs font-medium text-[#6E6A6C]">
                            {card.label}
                        </p>
                        <p className="mt-2.5 text-[30px] leading-none font-bold text-[#1E1E1E] sm:text-[32px]">
                            {card.value}
                        </p>
                        <p
                            className={`mt-3 text-[11px] font-medium ${card.subColor}`}
                        >
                            {card.subtext}
                        </p>
                    </div>
                ))}
            </div>

            {/* Section: Harus segera dikirim */}
            <section className="mt-8">
                <div className="flex items-baseline justify-between">
                    <div>
                        <h2 className="text-lg font-bold text-[#1E1E1E] sm:text-xl">
                            Harus segera dikirim
                        </h2>
                        <p className="mt-0.5 text-xs text-[#8A8A8E]">
                            Klik Kirim pesanan, lalu masukkan link jasa
                            pengiriman Shopee pada pop-up.
                        </p>
                    </div>

                    <span className="text-xs font-medium text-[#D91B5C]">
                        {urgentOrders.length} pesanan
                    </span>
                </div>

                {urgentOrders.length > 0 ? (
                    <>
                        {/* Desktop Urgent Table */}
                        <div className="mt-4 hidden overflow-hidden rounded-[20px] border border-[#F6ECEF] bg-white lg:block">
                            <table className="w-full border-collapse text-left">
                                <thead>
                                    <tr className="bg-[#FDF4F7] text-[11px] font-medium text-[#7A7275]">
                                        <th className="px-4 py-3.5">ID</th>
                                        <th className="px-4 py-3.5">
                                            Nama pembeli
                                        </th>
                                        <th className="px-4 py-3.5">
                                            Tanggal Kirim/Ambil
                                        </th>
                                        <th className="px-4 py-3.5">
                                            Total harga
                                        </th>
                                        <th className="px-4 py-3.5">
                                            Jenis Pesanan
                                        </th>
                                        <th className="px-4 py-3.5">
                                            Alamat Kirim
                                        </th>
                                        <th className="px-4 py-3.5">Detail</th>
                                        <th className="px-4 py-3.5 text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-[#F7EEF1] text-xs">
                                    {urgentOrders.map((order) => (
                                        <tr key={order.id}>
                                            <td className="px-4 py-4 font-semibold whitespace-nowrap text-[#1E1E1E]">
                                                {order.orderNumber}
                                            </td>
                                            <td className="px-4 py-4">
                                                <p className="font-semibold text-[#1E1E1E]">
                                                    {order.customerName}
                                                </p>
                                                {order.paymentBadge && (
                                                    <p className="mt-0.5 text-[11px] font-medium text-[#2563EB]">
                                                        {order.paymentBadge}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-4 py-4 text-[#6E6A6C]">
                                                {order.scheduleDateLabel}
                                            </td>
                                            <td className="px-4 py-4 font-medium text-[#1E1E1E]">
                                                {formatRpNoSpace(order.total)}
                                            </td>
                                            <td className="px-4 py-4 text-[#6E6A6C]">
                                                {order.deliveryType}
                                            </td>
                                            <td className="px-4 py-4 text-[#6E6A6C]">
                                                <p className="font-semibold text-[#1E1E1E]">
                                                    {order.address}
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-[#8A8A8E]">
                                                    Gayungan, Surabaya
                                                </p>
                                            </td>
                                            <td className="px-4 py-4">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        showToast(
                                                            `Detail ${order.orderNumber} — ${order.customerName}`,
                                                        )
                                                    }
                                                    className="cursor-pointer rounded-lg border border-[#F5E3EA] bg-white px-3 py-1.5 text-[11px] font-medium text-[#D91B5C] hover:bg-[#FDF2F5]"
                                                >
                                                    Lihat detail
                                                </button>
                                            </td>
                                            <td className="px-4 py-4 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setShipModalOrder(order)
                                                    }
                                                    className="cursor-pointer rounded-lg bg-[#D91B5C] px-4 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#BE164F]"
                                                >
                                                    Kirim pesanan
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Urgent Card */}
                        <div className="mt-3.5 space-y-3 lg:hidden">
                            {urgentOrders.map((order) => (
                                <div
                                    key={order.id}
                                    className="rounded-[20px] border border-[#F5E3EA] bg-white p-4"
                                >
                                    <div className="flex items-center justify-between text-[10px] text-[#8A8A8E]">
                                        <span>
                                            ID &nbsp; Nama pembeli &nbsp;
                                            Tanggal dikirim &nbsp; Total harga
                                            &nbsp; Detail &nbsp; Aksi
                                        </span>
                                    </div>

                                    <div className="mt-3 flex items-baseline justify-between">
                                        <span className="text-xs font-bold text-[#1E1E1E]">
                                            {order.orderNumber}
                                        </span>
                                        <span className="text-xs font-semibold text-[#2563EB]">
                                            {order.status}
                                        </span>
                                    </div>

                                    <div className="mt-2 flex items-baseline justify-between">
                                        <span className="text-sm font-bold text-[#1E1E1E]">
                                            {order.customerName}
                                        </span>
                                        <span className="text-xs text-[#8A8A8E]">
                                            {order.scheduleDateLabel}
                                        </span>
                                    </div>

                                    <p className="mt-2 text-xs font-medium text-[#1E1E1E]">
                                        {formatRpNoSpace(order.total)}
                                    </p>

                                    <div className="mt-4 grid grid-cols-12 gap-2.5">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                showToast(
                                                    `Detail ${order.orderNumber} — ${order.customerName}`,
                                                )
                                            }
                                            className="col-span-5 cursor-pointer rounded-xl border border-[#F3DCE4] bg-white py-2.5 text-xs font-semibold text-[#D91B5C]"
                                        >
                                            Lihat detail
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShipModalOrder(order)
                                            }
                                            className="col-span-7 cursor-pointer rounded-xl bg-[#D91B5C] py-2.5 text-xs font-semibold text-white"
                                        >
                                            Kirim pesanan
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                ) : (
                    <div className="mt-3 rounded-2xl border border-[#F6ECEF] bg-white px-5 py-4 text-xs text-[#8A8A8E]">
                        Tidak ada pesanan mendesak yang perlu dikirim saat ini.
                    </div>
                )}
            </section>

            {/* Section: Daftar pesanan */}
            <section className="mt-8">
                <div className="flex items-baseline justify-between">
                    <h2 className="text-lg font-bold text-[#1E1E1E] sm:text-xl">
                        Daftar pesanan
                    </h2>
                    <span className="text-xs text-[#D91B5C] lg:text-[#8A8A8E]">
                        Pesanan terkonfirmasi
                    </span>
                </div>

                {/* Search & Status Filter */}
                <div className="mt-3.5 flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#A39B9E]" />
                        <input
                            type="text"
                            placeholder="Cari nama pembeli atau ID pesanan..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full rounded-xl border border-[#F5ECEF] bg-white py-3 pr-4 pl-10 text-xs text-[#1E1E1E] placeholder:text-[#A39B9E] focus:border-[#D91B5C] focus:outline-none"
                        />
                    </div>

                    <div className="relative lg:w-[220px] lg:shrink-0">
                        <select
                            aria-label="Filter status daftar pesanan"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="w-full appearance-none rounded-xl border border-[#F5ECEF] bg-white px-4 py-3 pr-9 text-xs text-[#524E50] focus:border-[#D91B5C] focus:outline-none"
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
                        <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8A8E]" />
                    </div>
                </div>

                {/* Desktop Grouped Table */}
                <div className="mt-4 hidden overflow-hidden rounded-[20px] border border-[#F6ECEF] bg-white lg:block">
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr className="bg-[#FDF4F7] text-[11px] font-medium text-[#7A7275]">
                                <th className="px-5 py-3.5">ID</th>
                                <th className="px-5 py-3.5">Nama pembeli</th>
                                <th className="px-5 py-3.5">Tanggal dikirim</th>
                                <th className="px-5 py-3.5">Total harga</th>
                                <th className="px-5 py-3.5">Detail</th>
                                <th className="px-5 py-3.5 text-right">Aksi</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-[#F7EEF1] text-xs">
                            {groupedOrders.map((group) => (
                                <React.Fragment key={group.dateLabel}>
                                    <tr className="bg-[#FFFAFC]">
                                        <td
                                            colSpan={5}
                                            className="px-5 py-2.5 text-[11px] font-semibold text-[#524E50]"
                                        >
                                            Dibuat {group.dateLabel}
                                        </td>
                                        <td className="px-5 py-2.5 text-right text-[11px] text-[#9A9A9A]">
                                            {group.rows.length} pesanan
                                        </td>
                                    </tr>

                                    {group.rows.map((order) => (
                                        <tr
                                            key={order.id}
                                            className="align-middle hover:bg-[#FFFAFC]"
                                        >
                                            <td className="px-5 py-4 font-semibold whitespace-nowrap text-[#1E1E1E]">
                                                {order.orderNumber}
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-[#1E1E1E]">
                                                    {order.customerName}
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-[#9A9A9A]">
                                                    {order.status}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4 text-[#6E6A6C]">
                                                {order.scheduleDateLabel}
                                            </td>
                                            <td className="px-5 py-4 font-medium text-[#1E1E1E]">
                                                {formatRpNoSpace(order.total)}
                                            </td>
                                            <td className="px-5 py-4">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        showToast(
                                                            `Detail ${order.orderNumber} — ${order.customerName}`,
                                                        )
                                                    }
                                                    className="cursor-pointer rounded-lg border border-[#F5E3EA] bg-white px-3.5 py-1.5 text-[11px] font-medium text-[#D91B5C] hover:bg-[#FDF2F5]"
                                                >
                                                    Lihat detail
                                                </button>
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                {renderDesktopAction(order)}
                                            </td>
                                        </tr>
                                    ))}
                                </React.Fragment>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Mobile Grouped Cards */}
                <div className="mt-4 overflow-hidden rounded-[22px] border border-[#F5E3EA] bg-white lg:hidden">
                    <div className="h-3 bg-[#FDF2F5]" />

                    {groupedOrders.map((group) => (
                        <div key={group.dateLabel}>
                            <div className="flex items-center justify-between border-b border-[#F8EEF1] bg-[#FFFAFC] px-4 py-2.5 text-xs">
                                <span className="font-semibold text-[#1E1E1E]">
                                    Dibuat {group.dateLabel}
                                </span>
                                <span className="text-[11px] text-[#9A9A9A]">
                                    {group.rows.length} pesanan
                                </span>
                            </div>

                            <div className="divide-y divide-[#F8EEF1]">
                                {group.rows.map((order) => (
                                    <div key={order.id} className="p-4">
                                        <div className="flex items-baseline justify-between">
                                            <span className="text-xs font-bold text-[#D91B5C]">
                                                {order.orderNumber}
                                            </span>
                                            <span className="text-sm font-bold text-[#1E1E1E]">
                                                {formatRpNoSpace(order.total)}
                                            </span>
                                        </div>

                                        <div className="mt-1 flex items-baseline justify-between">
                                            <span className="text-sm font-semibold text-[#1E1E1E]">
                                                {order.customerName}
                                            </span>
                                            <span className="text-[11px] text-[#8A8A8E]">
                                                {order.status}
                                            </span>
                                        </div>

                                        <p className="mt-1 text-xs text-[#8A8A8E]">
                                            {order.scheduleDateLabel}
                                        </p>

                                        <div className="mt-3.5 flex items-center justify-between">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    showToast(
                                                        `Detail ${order.orderNumber} — ${order.customerName}`,
                                                    )
                                                }
                                                className="cursor-pointer rounded-xl border border-[#F3DCE4] bg-white px-4 py-2 text-xs font-semibold text-[#D91B5C]"
                                            >
                                                Lihat detail
                                            </button>

                                            {renderMobileAction(order)}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Pagination Footer */}
                <div className="mt-5 flex flex-col gap-3 text-xs text-[#8A8A8E] sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p>
                            Menampilkan {filteredOrders.length} pesanan
                            terkonfirmasi
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#9A9A9A]">
                            Dikelompokkan berdasarkan tanggal dibuat · terbaru
                            lebih dahulu
                        </p>
                    </div>

                    <div className="flex items-center gap-3 self-start sm:self-auto">
                        <span>← Sebelumnya</span>
                        <span className="font-semibold text-[#1E1E1E]">1</span>
                        <span>2</span>
                        <span>3</span>
                        <span>...</span>
                        <span>8</span>
                        <span>Berikutnya →</span>
                    </div>
                </div>
            </section>

            {/* Modal Kirim Pesanan */}
            <ShipOrderModal
                order={shipModalOrder}
                onClose={() => setShipModalOrder(null)}
                onShip={handleShipOrder}
            />

            {/* Modal Batalkan Pesanan */}
            <RejectOrderModal
                order={rejectModalOrder}
                onClose={() => setRejectModalOrder(null)}
                onReject={handleRejectConfirmedOrder}
            />
        </AdminLayout>
    );
}
