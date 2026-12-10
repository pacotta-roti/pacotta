// Halaman kelola toko — pesanan masuk dengan status Dibuat.
import { Head, router } from '@inertiajs/react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import {
    ConfirmFinalBillModal,
    type ConfirmFinalBillAdditionalOption,
    type ConfirmFinalBillPayload,
} from '@/components/popups/ConfirmFinalBillModal';
import { OrderDetailModal } from '@/components/popups/OrderDetailModal';
import { RejectOrderModal } from '@/components/popups/RejectOrderModal';
import {
    formatRpNoSpace,
    type AdminOrder,
    type PaymentProofReview,
} from '@/data/adminDummy';
import {
    buildOrderWhatsAppMessage,
    buildOrderWhatsAppUrl,
} from '@/lib/whatsapp';

export interface KelolaTokoAdditionalItem {
    additional_id: string;
    nama_item: string;
    jumlah: number;
    harga_satuan: number;
}

export interface KelolaTokoCustomKarakter {
    custom_id: string;
    foto_referensi_path: string | null;
    foto_referensi_url: string | null;
    catatan: string | null;
    harga_final: number | null;
    ditetapkan_pada: string | null;
    admin_id: number | null;
}

export interface KelolaTokoItem {
    item_id: string;
    menu_id: string;
    nama_menu: string;
    jumlah: number;
    catatan_item: string | null;
    harga_satuan: number;
    additional_items: KelolaTokoAdditionalItem[];
    custom_karakter: KelolaTokoCustomKarakter | null;
}

export interface KelolaTokoOrder {
    id: string;
    order_number: string;
    status: string;
    customer_name: string;
    customer_phone: string;
    delivery_type: 'delivery' | 'pick_up';
    delivery_address: string | null;
    tanggal_pelaksanaan: string;
    batas_pembayaran_pada: string;
    subtotal: number;
    biaya_pengiriman: number;
    total_harga: number;
    catatan_penolakan: string | null;
    created_at: string | null;
    items: KelolaTokoItem[];
    has_pending_custom: boolean;
}

export interface KelolaTokoProps {
    orders: KelolaTokoOrder[];
    available_additional_items: ConfirmFinalBillAdditionalOption[];
}

function firstError(
    errors: Record<string, string | string[]>,
    fallback: string,
): string {
    for (const value of Object.values(errors)) {
        if (typeof value === 'string' && value) return value;
        if (Array.isArray(value) && typeof value[0] === 'string')
            return value[0];
    }
    return fallback;
}

function scheduleLabel(value: string): string {
    if (!value) return '-';
    return value.slice(0, 10);
}

function orderWhatsAppUrl(order: KelolaTokoOrder): string {
    const message = buildOrderWhatsAppMessage(
        {
            customerName: order.customer_name,
            orderNumber: order.order_number,
            status: order.status,
            total: order.total_harga,
            schedule: scheduleLabel(order.tanggal_pelaksanaan),
        },
        'customer',
    );

    return buildOrderWhatsAppUrl(order.customer_phone, message);
}

export function orderDetail(order: KelolaTokoOrder): AdminOrder {
    return {
        id: order.id,
        orderNumber: order.order_number,
        customerName: order.customer_name,
        customerPhone: order.customer_phone,
        address: order.delivery_address ?? 'Diambil di toko',
        deliveryType:
            order.delivery_type === 'delivery' ? 'Delivery' : 'Pick-up',
        scheduleDateLabel: scheduleLabel(order.tanggal_pelaksanaan),
        createdDateGroup: scheduleLabel(order.created_at ?? ''),
        status: 'Menunggu konfirmasi',
        subtotal: order.subtotal,
        total: order.total_harga,
        shippingCost: order.biaya_pengiriman,
        items: order.items.map((item) => {
            const customReferenceUrl = item.custom_karakter?.foto_referensi_url;

            return {
                id: item.item_id,
                name: item.nama_menu,
                description: item.catatan_item ?? '',
                quantity: item.jumlah,
                unitPrice: item.harga_satuan,
                image: '/images/strawberry-shortcake.png',
                toppingLabel: item.additional_items
                    .map((additional) => additional.nama_item)
                    .join(', '),
                customLabel: item.custom_karakter
                    ? (item.custom_karakter.catatan ?? undefined)
                    : undefined,
                customReference: customReferenceUrl
                    ? {
                          title: `Custom ${item.nama_menu}`,
                          description:
                              item.custom_karakter?.catatan ?? 'Tanpa catatan.',
                          fileLabel: 'Foto referensi custom',
                          image: customReferenceUrl,
                      }
                    : undefined,
            };
        }),
        paymentProofUrl: null,
    };
}

export default function KelolaToko({
    orders,
    available_additional_items,
}: KelolaTokoProps) {
    const incomingOrders = orders ?? [];
    const availableAdditionalItems = available_additional_items ?? [];
    const [completedCount] = useState<number>(26);
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [statusFilter, setStatusFilter] = useState<string>('Dibuat');
    const [selectedOrderId, setSelectedOrderId] = useState<string>(
        incomingOrders[1]?.id ?? incomingOrders[0]?.id ?? '',
    );
    const [detailModalOrder, setDetailModalOrder] =
        useState<KelolaTokoOrder | null>(null);
    const [confirmModalOrder, setConfirmModalOrder] =
        useState<KelolaTokoOrder | null>(null);
    const [rejectModalOrder, setRejectModalOrder] =
        useState<KelolaTokoOrder | null>(null);
    const [mobileTab, setMobileTab] = useState<'review' | 'proof'>('review');
    const [proofs] = useState<PaymentProofReview[]>([]);
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    const showToast = (msg: string) => {
        setToastMessage(msg);
        window.setTimeout(() => {
            setToastMessage((prev) => (prev === msg ? null : prev));
        }, 3500);
    };

    const filteredOrders = useMemo(() => {
        return incomingOrders.filter((order) => {
            const q = searchQuery.trim().toLowerCase();
            const matchesSearch =
                !q ||
                order.customer_name.toLowerCase().includes(q) ||
                order.order_number.toLowerCase().includes(q);
            const matchesStatus =
                statusFilter === 'Semua status' ||
                order.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [incomingOrders, searchQuery, statusFilter]);

    const activeMobileOrder = useMemo(() => {
        return (
            incomingOrders.find((o) => o.id === selectedOrderId) ??
            incomingOrders[0] ??
            null
        );
    }, [incomingOrders, selectedOrderId]);

    const handleConfirmBill = async (
        orderId: string,
        payload: ConfirmFinalBillPayload,
    ) => {
        const target = incomingOrders.find((o) => o.id === orderId);

        router.post(
            `/admin/kelola-toko/${encodeURIComponent(orderId)}/konfirmasi`,
            { action: 'konfirmasi', ...payload },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setConfirmModalOrder(null);
                    showToast(
                        `${target?.order_number ?? orderId} dikonfirmasi dan diteruskan ke Daftar pesanan.`,
                    );
                },
                onError: (errors) => {
                    showToast(
                        firstError(errors, 'Gagal mengonfirmasi pesanan.'),
                    );
                },
            },
        );
    };

    const handleRejectOrder = async (orderId: string, reason: string) => {
        const target = incomingOrders.find((o) => o.id === orderId);

        router.post(
            `/admin/kelola-toko/${encodeURIComponent(orderId)}/tolak`,
            { action: 'tolak', alasan_penolakan: reason },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRejectModalOrder(null);
                    showToast(
                        `Pesanan ${target?.order_number ?? orderId} ditolak.`,
                    );
                },
                onError: (errors) => {
                    showToast(firstError(errors, 'Gagal menolak pesanan.'));
                },
            },
        );
    };

    const handleProofDecision = (
        _proofId: string,
        _decision: 'valid' | 'reupload',
    ) => {
        // Bukti pembayaran diproses di halaman Daftar Pesanan.
    };

    const mobileQueueOrders = incomingOrders.slice(0, 3);

    const renderWhatsAppDiskusi = (order: KelolaTokoOrder, mobile = false) => (
        <a
            href={orderWhatsAppUrl(order)}
            target="_blank"
            rel="noopener noreferrer"
            className={
                mobile
                    ? 'mt-2 flex w-full cursor-pointer items-center justify-center rounded-xl border border-[#F3DCE4] bg-white px-4 py-2 text-xs font-semibold text-[#D91B5C] transition-colors hover:bg-[#FDF2F5]'
                    : 'inline-flex cursor-pointer items-center rounded-lg border border-[#F3DCE4] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#D91B5C] transition-colors hover:bg-[#FDF2F5]'
            }
        >
            Diskusi via WhatsApp
        </a>
    );

    return (
        <AdminLayout activeSection="kelola-toko">
            <Head title="Kelola Toko — pacotta" />

            {toastMessage && (
                <div className="mb-4 rounded-2xl border border-[#F3DCE4] bg-[#FDF2F5] px-4 py-3 text-xs font-medium text-[#D91B5C]">
                    {toastMessage}
                </div>
            )}

            {/* ==================== DESKTOP VIEW ==================== */}
            <div className="hidden lg:block">
                {/* Page Header */}
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
                            TOKO / PESANAN MASUK
                        </p>
                        <h1 className="mt-2 text-[32px] font-bold tracking-tight text-[#1E1E1E]">
                            Kelola toko
                        </h1>
                        <p className="mt-1 text-sm text-[#7A7275]">
                            Tinjau detail, tentukan ongkir, lalu konfirmasi
                            pesanan pelangganmu.
                        </p>
                    </div>

                    <div className="rounded-xl border border-[#F5ECEF] bg-white px-4 py-2 text-xs text-[#7A7275]">
                        24 November 2026
                    </div>
                </div>

                {/* KPI Summary Cards */}
                <div className="mt-6 grid grid-cols-2 gap-6">
                    <div className="rounded-[20px] border border-[#F5ECEF] bg-white px-6 py-5">
                        <p className="text-xs font-medium text-[#7A7275]">
                            Pesanan masuk
                        </p>
                        <p className="mt-2.5 text-[34px] leading-none font-bold text-[#1E1E1E]">
                            {incomingOrders.length}
                        </p>
                        <p className="mt-3 text-[11px] font-medium text-[#D91B5C]">
                            Menunggu konfirmasi penjual
                        </p>
                    </div>

                    <div className="rounded-[20px] border border-[#F5ECEF] bg-white px-6 py-5">
                        <p className="text-xs font-medium text-[#7A7275]">
                            Pesanan selesai
                        </p>
                        <p className="mt-2.5 text-[34px] leading-none font-bold text-[#1E1E1E]">
                            {completedCount}
                        </p>
                        <p className="mt-3 text-[11px] font-medium text-[#16A34A]">
                            Cerita manis sudah tersampaikan
                        </p>
                    </div>
                </div>

                {/* Section Pesanan Masuk */}
                <section className="mt-8">
                    <div className="flex items-baseline justify-between">
                        <div>
                            <h2 className="text-xl font-bold text-[#1E1E1E]">
                                Pesanan masuk
                            </h2>
                            <p className="mt-0.5 text-xs text-[#8A8A8E]">
                                Pesanan yang disetujui akan diteruskan ke Daftar
                                pesanan.
                            </p>
                        </div>

                        <span className="text-xs text-[#8A8A8E]">
                            {filteredOrders.length} pesanan perlu ditinjau
                        </span>
                    </div>

                    {/* Search & Status Filter */}
                    <div className="mt-4 flex items-center gap-4">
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

                        <div className="relative w-[220px] shrink-0">
                            <select
                                aria-label="Filter status pesanan"
                                value={statusFilter}
                                onChange={(e) =>
                                    setStatusFilter(e.target.value)
                                }
                                className="w-full appearance-none rounded-xl border border-[#F5ECEF] bg-white px-4 py-3 pr-9 text-xs text-[#524E50] focus:border-[#D91B5C] focus:outline-none"
                            >
                                <option value="Menunggu konfirmasi">
                                    Menunggu konfirmasi
                                </option>
                                <option value="Semua status">
                                    Semua status
                                </option>
                            </select>
                            <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8A8E]" />
                        </div>
                    </div>

                    {/* Tabel Pesanan Masuk */}
                    <div className="mt-4 overflow-hidden rounded-[20px] border border-[#F6ECEF] bg-white">
                        <table className="w-full border-collapse text-left">
                            <thead>
                                <tr className="bg-[#FDF4F7] text-[11px] font-medium text-[#7A7275]">
                                    <th className="px-5 py-3.5">ID</th>
                                    <th className="px-5 py-3.5">
                                        Nama pembeli
                                    </th>
                                    <th className="px-5 py-3.5">
                                        Alamat pembeli
                                    </th>
                                    <th className="px-5 py-3.5">Tgl kirim</th>
                                    <th className="px-5 py-3.5">Detail</th>
                                    <th className="px-5 py-3.5 text-right">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-[#F7EEF1] text-xs">
                                {filteredOrders.length > 0 ? (
                                    filteredOrders.map((order) => (
                                        <tr
                                            key={order.id}
                                            className="align-middle transition-colors hover:bg-[#FFFAFC]"
                                        >
                                            <td className="px-5 py-5 font-semibold whitespace-nowrap text-[#1E1E1E]">
                                                {order.order_number}
                                            </td>
                                            <td className="px-5 py-5">
                                                <p className="font-semibold text-[#1E1E1E]">
                                                    {order.customer_name}
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-[#9A9A9A]">
                                                    {order.status}
                                                </p>
                                            </td>
                                            <td className="px-5 py-5 text-[#6E6A6C]">
                                                {order.delivery_address ??
                                                    'Diambil di toko'}
                                            </td>
                                            <td className="px-5 py-5 text-[#6E6A6C]">
                                                <p>
                                                    {scheduleLabel(
                                                        order.tanggal_pelaksanaan,
                                                    )}
                                                </p>
                                            </td>
                                            <td className="px-5 py-5">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDetailModalOrder(
                                                            order,
                                                        )
                                                    }
                                                    className="cursor-pointer rounded-lg border border-[#F5E3EA] bg-white px-3.5 py-2 text-[11px] font-medium text-[#D91B5C] transition-colors hover:bg-[#FDF2F5]"
                                                >
                                                    Lihat detail
                                                </button>
                                            </td>
                                            <td className="px-5 py-5 text-right">
                                                <div className="inline-flex flex-wrap items-center justify-end gap-2">
                                                    {renderWhatsAppDiskusi(
                                                        order,
                                                    )}
                                                    <button
                                                        type="button"
                                                        aria-label={`Konfirmasi ${order.order_number}`}
                                                        onClick={() =>
                                                            setConfirmModalOrder(
                                                                order,
                                                            )
                                                        }
                                                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#D91B5C] text-white transition-colors hover:bg-[#BE164F]"
                                                    >
                                                        <Check
                                                            className="h-4 w-4"
                                                            strokeWidth={2.5}
                                                        />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        aria-label={`Tolak ${order.order_number}`}
                                                        onClick={() =>
                                                            setRejectModalOrder(
                                                                order,
                                                            )
                                                        }
                                                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#EFE6E9] bg-white text-[#524E50] transition-colors hover:border-[#D91B5C]/40 hover:text-[#D91B5C]"
                                                    >
                                                        <X
                                                            className="h-4 w-4"
                                                            strokeWidth={2.2}
                                                        />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-5 py-10 text-center text-xs text-[#8A8A8E]"
                                        >
                                            Tidak ada pesanan masuk yang cocok.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Footer Tabel & Paginasi */}
                    <div className="mt-4 flex items-center justify-between text-xs text-[#8A8A8E]">
                        <span>
                            Menampilkan 1–{filteredOrders.length} dari{' '}
                            {incomingOrders.length} pesanan masuk
                        </span>
                        <div className="flex items-center gap-3">
                            <span>← Sebelumnya</span>
                            <span className="font-semibold text-[#1E1E1E]">
                                1
                            </span>
                            <span>Berikutnya →</span>
                        </div>
                    </div>

                    {/* Panduan Alur Bawah */}
                    <div className="mt-6 rounded-[20px] border border-[#F6ECEF] bg-white px-6 py-5">
                        <h3 className="text-xs font-semibold text-[#1E1E1E]">
                            Dari pesanan masuk ke dapur Pacotta
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-[#7A7275]">
                            Checklist → tentukan ongkir &amp; total tagihan →
                            konfirmasi → Daftar pesanan.
                            <br />
                            Cancel → tambahkan alasan penolakan untuk pembeli.
                        </p>
                    </div>
                </section>
            </div>

            {/* ==================== MOBILE VIEW ==================== */}
            <div className="lg:hidden">
                {/* Header Mobile */}
                <div className="border-b border-[#F5ECEF] pb-4">
                    <div className="flex items-center justify-between">
                        <span className="text-2xl font-bold tracking-tight text-[#1E1E1E]">
                            pacotta
                        </span>
                        <span className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
                            RUANG PENJUAL
                        </span>
                    </div>
                </div>

                <p className="mt-5 text-xs text-[#7A7275]">
                    Senin, 23 November 2026
                </p>
                <h1 className="mt-1 text-[28px] font-bold tracking-tight text-[#1E1E1E]">
                    Pesanan masuk
                </h1>

                {/* Tab Segmented: Perlu ditinjau / Bukti bayar */}
                <div className="mt-4 grid grid-cols-2 rounded-2xl bg-[#FDF2F5] p-1 text-xs font-semibold">
                    <button
                        type="button"
                        onClick={() => setMobileTab('review')}
                        className={`cursor-pointer rounded-xl py-2.5 text-center transition-colors ${
                            mobileTab === 'review'
                                ? 'bg-white text-[#D91B5C] shadow-xs'
                                : 'text-[#7A7275]'
                        }`}
                    >
                        Perlu ditinjau 08
                    </button>
                    <button
                        type="button"
                        onClick={() => setMobileTab('proof')}
                        className={`cursor-pointer rounded-xl py-2.5 text-center transition-colors ${
                            mobileTab === 'proof'
                                ? 'bg-white text-[#D91B5C] shadow-xs'
                                : 'text-[#7A7275]'
                        }`}
                    >
                        Bukti bayar 03
                    </button>
                </div>

                {/* Daftar Ringkas Antrean (PELANGGAN / PESANAN — TOTAL) */}
                <div className="mt-4 overflow-hidden rounded-[22px] border border-[#F5E3EA] bg-white">
                    <div className="flex items-center justify-between border-b border-[#F8EEF1] px-4 py-3 text-[10px] font-semibold tracking-wider text-[#8A8A8E] uppercase">
                        <span>PELANGGAN / PESANAN</span>
                        <span>TOTAL</span>
                    </div>

                    <div className="divide-y divide-[#F8EEF1]">
                        {mobileQueueOrders.map((order) => {
                            const isHighlighted =
                                activeMobileOrder?.id === order.id;

                            return (
                                <button
                                    key={order.id}
                                    type="button"
                                    onClick={() => setSelectedOrderId(order.id)}
                                    className={`flex w-full cursor-pointer items-center justify-between px-4 py-3.5 text-left transition-colors ${
                                        isHighlighted
                                            ? 'bg-[#FDF2F5]'
                                            : 'bg-white hover:bg-[#FFFAFC]'
                                    }`}
                                >
                                    <div>
                                        <p
                                            className={`text-xs font-bold ${
                                                isHighlighted
                                                    ? 'text-[#D91B5C]'
                                                    : 'text-[#1E1E1E]'
                                            }`}
                                        >
                                            {order.order_number}
                                        </p>
                                        <p className="mt-0.5 text-xs text-[#7A7275]">
                                            {order.customer_name}
                                        </p>
                                    </div>

                                    <div className="text-right">
                                        <p className="text-xs font-bold text-[#1E1E1E]">
                                            {formatRpNoSpace(order.total_harga)}
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-[#8A8A8E]">
                                            {order.status}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Kartu Tinjau Pesanan Aktif */}
                {activeMobileOrder && (
                    <section className="mt-5 rounded-[24px] border border-[#F5E3EA] bg-white p-5">
                        <p className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
                            TINJAU PESANAN
                        </p>

                        <h2 className="mt-2 text-[28px] leading-tight font-bold text-[#1E1E1E]">
                            #{activeMobileOrder.order_number}
                        </h2>
                        <p className="mt-1 text-xs text-[#8A8A8E]">
                            Dibuat · Menunggu review
                        </p>

                        <div className="mt-5 border-t border-[#F8EEF1] pt-4">
                            <p className="text-sm font-bold text-[#1E1E1E]">
                                {activeMobileOrder.customer_name}
                            </p>
                            <a
                                href={`https://wa.me/${activeMobileOrder.customer_phone.replace(/^0/, '62')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-1 inline-block text-xs font-medium text-[#D91B5C]"
                            >
                                {activeMobileOrder.customer_phone} · WhatsApp ↗
                            </a>
                            <p className="mt-2 text-xs leading-relaxed text-[#7A7275]">
                                {activeMobileOrder.delivery_type === 'delivery'
                                    ? 'Delivery'
                                    : 'Pick-up'}{' '}
                                ·{' '}
                                {scheduleLabel(
                                    activeMobileOrder.tanggal_pelaksanaan,
                                )}
                                <br />
                                {activeMobileOrder.delivery_address ??
                                    'Diambil di toko'}
                            </p>
                        </div>

                        <div className="mt-5 border-t border-[#F8EEF1] pt-4">
                            <h3 className="text-sm font-bold text-[#1E1E1E]">
                                Seluruh kue dalam pesanan
                            </h3>
                            <p className="mt-0.5 text-[11px] text-[#8A8A8E]">
                                Bahan dan topping tersimpan per item
                            </p>

                            <div className="mt-4 space-y-5">
                                {activeMobileOrder.items.map((item) => (
                                    <div key={item.item_id}>
                                        <div className="flex items-start gap-3.5">
                                            <img
                                                src="/images/strawberry-shortcake.png"
                                                alt={item.nama_menu}
                                                className="h-14 w-14 shrink-0 rounded-xl object-cover"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-bold text-[#1E1E1E]">
                                                    {item.nama_menu}
                                                </p>
                                                <p className="mt-0.5 text-xs leading-relaxed text-[#8A8A8E]">
                                                    {item.catatan_item ?? ''}
                                                </p>
                                            </div>
                                        </div>

                                        {item.additional_items.length > 0 && (
                                            <p className="mt-3 text-xs text-[#7A7275]">
                                                {item.additional_items
                                                    .map(
                                                        (additional) =>
                                                            additional.nama_item,
                                                    )
                                                    .join(', ')}{' '}
                                                ·
                                            </p>
                                        )}

                                        <div className="mt-2.5 flex items-baseline justify-between text-xs">
                                            <span className="text-[#8A8A8E]">
                                                Harga / kue
                                            </span>
                                            <span className="font-semibold text-[#1E1E1E]">
                                                {formatRpNoSpace(
                                                    item.harga_satuan,
                                                )}
                                            </span>
                                        </div>

                                        <div className="mt-2.5 flex items-baseline justify-between text-xs">
                                            <span>
                                                <span className="text-[#8A8A8E]">
                                                    Jumlah
                                                </span>{' '}
                                                <strong className="ml-3 font-bold text-[#1E1E1E]">
                                                    {item.jumlah}
                                                </strong>
                                            </span>
                                            <span>
                                                <span className="mr-3 text-[#8A8A8E]">
                                                    Subtotal
                                                </span>
                                                <strong className="text-sm font-bold text-[#1E1E1E]">
                                                    {formatRpNoSpace(
                                                        item.harga_satuan *
                                                            item.jumlah,
                                                    )}
                                                </strong>
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Tombol Diskusi, Tolak & Setujui pesanan */}
                        {renderWhatsAppDiskusi(activeMobileOrder, true)}

                        {/* Tombol Aksi Tolak & Setujui pesanan */}
                        <div className="mt-6 grid grid-cols-12 gap-3">
                            <button
                                type="button"
                                onClick={() =>
                                    setRejectModalOrder(activeMobileOrder)
                                }
                                className="col-span-4 cursor-pointer rounded-xl border border-[#F3DCE4] bg-white py-3 text-xs font-semibold text-[#1E1E1E] transition-colors hover:bg-[#FDF2F5]"
                            >
                                Tolak
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    setConfirmModalOrder(activeMobileOrder)
                                }
                                className="col-span-8 cursor-pointer rounded-xl bg-[#D91B5C] py-3 text-xs font-semibold text-white transition-colors hover:bg-[#BE164F]"
                            >
                                Setujui pesanan
                            </button>
                        </div>
                    </section>
                )}

                {/* Kartu Bukti Bayar Perlu Dicek */}
                {proofs.length > 0 && (
                    <section className="mt-5 rounded-[24px] bg-[#FDF2F5] p-5">
                        <h2 className="text-lg font-bold text-[#1E1E1E]">
                            Bukti bayar perlu dicek
                        </h2>
                        <p className="mt-0.5 text-xs text-[#7A7275]">
                            {proofs[0].orderNumber} · {proofs[0].customerName} ·{' '}
                            {proofs[0].statusLabel}
                        </p>

                        <div className="mt-4 flex items-center gap-4 rounded-2xl border border-[#F5E3EA] bg-white p-4">
                            <div className="shrink-0">
                                <p className="text-[10px] font-bold text-[#D91B5C] uppercase">
                                    BUKTI
                                </p>
                                <p className="text-[9px] font-semibold text-[#9A9A9A] uppercase">
                                    TRANSFER
                                </p>
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-[#1E1E1E]">
                                    {proofs[0].fileName}
                                </p>
                                <p className="mt-0.5 text-[11px] text-[#8A8A8E]">
                                    {proofs[0].fileMeta}
                                </p>
                            </div>
                        </div>

                        <p className="mt-3.5 text-xs leading-relaxed text-[#7A7275]">
                            Tagihan {formatRpNoSpace(proofs[0].billAmount)}
                            <br />
                            Cocokkan nominal &amp; rekening tujuan.
                        </p>

                        <div className="mt-4 grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() =>
                                    handleProofDecision(proofs[0].id, 'valid')
                                }
                                className="cursor-pointer rounded-xl bg-[#D91B5C] py-3 text-xs font-semibold text-white transition-colors hover:bg-[#BE164F]"
                            >
                                Bukti valid
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    handleProofDecision(
                                        proofs[0].id,
                                        'reupload',
                                    )
                                }
                                className="cursor-pointer rounded-xl border border-[#F3DCE4] bg-white py-3 text-xs font-semibold text-[#1E1E1E] transition-colors hover:bg-[#FFF9FB]"
                            >
                                Unggah ulang
                            </button>
                        </div>
                    </section>
                )}
            </div>

            {/* Modal Detail Pesanan */}
            {detailModalOrder && (
                <OrderDetailModal
                    order={orderDetail(detailModalOrder)}
                    onClose={() => setDetailModalOrder(null)}
                />
            )}

            {/* Modal Tentukan Tagihan Akhir */}
            <ConfirmFinalBillModal
                order={confirmModalOrder}
                availableAdditionalItems={availableAdditionalItems}
                onClose={() => setConfirmModalOrder(null)}
                onConfirm={handleConfirmBill}
            />

            {/* Modal Tambah Alasan Penolakan */}
            <RejectOrderModal
                order={
                    rejectModalOrder
                        ? {
                              id: rejectModalOrder.id,
                              orderNumber: rejectModalOrder.order_number,
                              customerName: rejectModalOrder.customer_name,
                          }
                        : null
                }
                onClose={() => setRejectModalOrder(null)}
                onReject={handleRejectOrder}
            />
        </AdminLayout>
    );
}
