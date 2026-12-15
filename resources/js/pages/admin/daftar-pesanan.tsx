// src/pages/admin/daftar-pesanan.tsx
import { Head, router, usePage } from '@inertiajs/react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { RejectOrderModal } from '@/components/popups/RejectOrderModal';
import { ShipOrderModal } from '@/components/popups/ShipOrderModal';
import { OrderDetailModal } from '@/components/popups/OrderDetailModal';
import type { AdminOrder } from '@/data/adminDummy';
import {
    buildOrderWhatsAppMessage,
    buildOrderWhatsAppUrl,
} from '@/lib/whatsapp';
import { matchesOrderSearch } from '@/lib/orderSearch';

function formatRpNoSpace(amount: number): string {
    return `Rp${new Intl.NumberFormat('id-ID').format(amount)}`;
}

function scheduleLabel(value: string | null): string {
    if (!value) return '-';
    return value.slice(0, 10);
}

function orderTrackingUrl(orderNumber: string, appUrl?: string): string {
    const relativeUrl = `/lacak-pesanan?nomor_pesanan=${encodeURIComponent(orderNumber)}`;
    const browserOrigin =
        typeof window === 'undefined' ? '' : window.location.origin;
    const origin = appUrl?.trim() || browserOrigin;

    if (!origin || origin === 'null') return relativeUrl;

    return new URL(relativeUrl, origin).toString();
}

export function adminOrderWhatsAppUrl(
    order: BackendOrder,
    appUrl?: string,
): string {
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

    if (order.status !== 'Diterima') {
        return buildOrderWhatsAppUrl(order.customer_phone, message);
    }

    const messageWithPaymentProofLink = [
        message,
        '',
        'Upload bukti pembayaran melalui tautan berikut:',
        orderTrackingUrl(order.order_number, appUrl),
    ].join('\n');

    return buildOrderWhatsAppUrl(
        order.customer_phone,
        messageWithPaymentProofLink,
    );
}

function orderDetail(order: BackendOrder): AdminOrder {
    const subtotal = order.items.reduce((sum, item) => {
        const additional = item.additional_items.reduce(
            (additionalSum, add) =>
                additionalSum + add.harga_satuan * add.jumlah,
            0,
        );
        return sum + item.harga_satuan * item.jumlah + additional;
    }, 0);

    const customCost = order.items.reduce(
        (sum, item) =>
            sum + (item.custom_karakter?.harga_final ?? 0) * item.jumlah,
        0,
    );

    const items = order.items.map((item) => {
        const custom = item.custom_karakter;
        const additionalSubtotal = item.additional_items.reduce(
            (sum, add) => sum + add.harga_satuan * add.jumlah,
            0,
        );
        const customReferenceTersedia =
            custom?.foto_referensi_tersedia !== false;
        const customReferenceImage = customReferenceTersedia
            ? custom?.foto_referensi_url
            : null;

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
            additionalSubtotal,
            customLabel: custom?.catatan ?? undefined,
            customPrice: custom ? custom.harga_final : undefined,
            customReference: custom
                ? {
                      title: `Custom ${item.nama_menu}`,
                      fileLabel: customReferenceTersedia
                          ? 'Foto referensi custom'
                          : 'Referensi tidak tersedia',
                      image: customReferenceImage ?? undefined,
                      tersedia: customReferenceTersedia,
                  }
                : undefined,
        };
    });

    const latestPayment = latestPembayaran(order);
    const paymentProofTersedia = latestPayment?.bukti_tersedia !== false;

    return {
        id: order.id,
        orderNumber: order.order_number,
        customerName: order.customer_name,
        customerPhone: order.customer_phone,
        address: order.delivery_address ?? 'Diambil di toko',
        deliveryType:
            order.delivery_type === 'delivery' ? 'Delivery' : 'Pick-up',
        scheduleDateLabel: scheduleLabel(order.tanggal_pelaksanaan),
        createdDateGroup: scheduleLabel(order.created_at),
        status: 'Menunggu konfirmasi',
        subtotal,
        customCost,
        total: order.total_harga,
        shippingCost: order.biaya_pengiriman,
        extraCost: order.biaya_tambahan,
        items,
        paymentProofUrl: paymentProofTersedia
            ? (latestPayment?.bukti_url ?? null)
            : null,
        paymentProofIsPdf: latestPayment?.bukti_is_pdf ?? false,
        paymentProofUnavailable:
            latestPayment !== null && !paymentProofTersedia,
        cancellationReason: order.alasan_pembatalan,
        cancellationActor: order.dibatalkan_oleh,
        cancelledAt: order.dibatalkan_pada,
        trackingLink: order.tautan_pengiriman ?? undefined,
    };
}

function latestPembayaran(order: BackendOrder): BackendPaymentAttempt | null {
    const attempts = [...(order.pembayaran ?? [])].sort((a, b) => {
        const aId = Number(a.pembayaran_id);
        const bId = Number(b.pembayaran_id);
        return (
            (Number.isFinite(bId) ? bId : 0) - (Number.isFinite(aId) ? aId : 0)
        );
    });

    return attempts[0] ?? null;
}

interface BackendPaymentAttempt {
    pembayaran_id: string;
    metode_bayar: 'QRIS' | 'BCA_TRANSFER';
    status_validasi: 'Menunggu' | 'Tidak Valid' | 'Valid';
    diunggah_pada: string | null;
    divalidasi_pada: string | null;
    catatan_validasi: string | null;
    admin_id: number | null;
    bukti_url: string;
    bukti_is_pdf?: boolean;
    bukti_tersedia?: boolean;
}

interface BackendOrderItem {
    item_id: string;
    menu_id: string;
    nama_menu: string;
    jumlah: number;
    catatan_item: string | null;
    harga_satuan: number;
    additional_items: Array<{
        additional_id: string;
        nama_item: string;
        jumlah: number;
        harga_satuan: number;
    }>;
    custom_karakter: {
        custom_id: string;
        foto_referensi_path: string | null;
        foto_referensi_url: string | null;
        foto_referensi_tersedia?: boolean;
        catatan: string | null;
        harga_final: number | null;
        ditetapkan_pada: string | null;
        admin_id: number | null;
    } | null;
}

export interface BackendOrder {
    id: string;
    order_number: string;
    status: string;
    customer_name: string;
    customer_phone: string;
    customer_email: string | null;
    delivery_type: 'delivery' | 'pick_up';
    delivery_address: string | null;
    tanggal_pelaksanaan: string;
    batas_pembayaran_pada: string;
    total_harga: number;
    biaya_pengiriman: number;
    biaya_tambahan: number;
    catatan_penolakan: string | null;
    created_at: string | null;
    dibayar_pada: string | null;
    dibatalkan_pada: string | null;
    dibatalkan_oleh: string | null;
    alasan_pembatalan: string | null;
    admin_finalisasi_id: number | null;
    tautan_pengiriman: string | null;
    pembayaran?: BackendPaymentAttempt[];
    items: BackendOrderItem[];
}

interface Paginator<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    first_page_url: string;
    last_page_url: string;
    next_page_url: string | null;
    prev_page_url: string | null;
    path: string;
    from: number | null;
    to: number | null;
}

interface DaftarPesananPageProps {
    appUrl?: string;
    harusSegeraDikirim?: BackendOrder[];
    orders: Paginator<BackendOrder>;
    completedOrders: Paginator<BackendOrder>;
    statusCounts: Record<string, number>;
    statuses: Record<string, string | null>;
    filters: { search?: string; status?: string };
}

// Props are read through Inertia `usePage`.

// Kelola Toko handles order review; payment + shipping actions are separate.

function filterOrders(
    orders: BackendOrder[],
    searchQuery: string,
    statusFilter: string | null,
): BackendOrder[] {
    return orders.filter((order) => {
        const matchesSearch = matchesOrderSearch(order, searchQuery);
        const matchesStatus =
            statusFilter === null || order.status === statusFilter;

        return matchesSearch && matchesStatus;
    });
}

function groupOrdersByDate(
    rows: BackendOrder[],
): { dateLabel: string; rows: BackendOrder[] }[] {
    const groups: { dateLabel: string; rows: BackendOrder[] }[] = [];

    for (const row of rows) {
        const dateLabel = row.created_at
            ? new Date(row.created_at).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  timeZone: 'Asia/Jakarta',
              })
            : 'Tanggal tidak diketahui';
        const existing = groups.find((group) => group.dateLabel === dateLabel);

        if (existing) {
            existing.rows.push(row);
        } else {
            groups.push({ dateLabel, rows: [row] });
        }
    }

    return groups;
}

function PaginationControls({
    paginator,
    label,
}: {
    paginator: Paginator<unknown>;
    label: string;
}) {
    if (paginator.last_page <= 1) return null;

    const visit = (url: string | null) => {
        if (!url) return;

        router.visit(url, { preserveScroll: true, preserveState: true });
    };

    return (
        <div
            className="mt-3 flex items-center justify-between gap-3 text-xs"
            aria-label={`Navigasi halaman ${label}`}
        >
            <button
                type="button"
                disabled={!paginator.prev_page_url}
                onClick={() => visit(paginator.prev_page_url)}
                className="cursor-pointer rounded-xl border border-[#F3DCE4] bg-white px-4 py-2 font-semibold text-[#D91B5C] transition-colors hover:bg-[#FDF2F5] disabled:cursor-not-allowed disabled:opacity-40"
            >
                Sebelumnya
            </button>
            <span className="text-[11px] text-[#8A8A8E]">
                Halaman {paginator.current_page} dari {paginator.last_page}
            </span>
            <button
                type="button"
                disabled={!paginator.next_page_url}
                onClick={() => visit(paginator.next_page_url)}
                className="cursor-pointer rounded-xl border border-[#F3DCE4] bg-white px-4 py-2 font-semibold text-[#D91B5C] transition-colors hover:bg-[#FDF2F5] disabled:cursor-not-allowed disabled:opacity-40"
            >
                Berikutnya
            </button>
        </div>
    );
}

export default function DaftarPesanan() {
    const page = usePage() as unknown as {
        props: DaftarPesananPageProps;
    };

    const [orders, setOrders] = useState<BackendOrder[]>(
        page.props.orders.data,
    );
    const [completedOrders, setCompletedOrders] = useState<BackendOrder[]>(
        page.props.completedOrders?.data ?? [],
    );

    React.useEffect(() => {
        setOrders(page.props.orders.data ?? []);
    }, [page.props.orders]);

    React.useEffect(() => {
        setCompletedOrders(page.props.completedOrders?.data ?? []);
    }, [page.props.completedOrders]);
    const [searchQuery, setSearchQuery] = useState(
        page.props.filters.search ?? '',
    );
    const [statusFilter, setStatusFilter] = useState<string | null>(
        page.props.filters.status ?? null,
    );
    const [shipModalOrder, setShipModalOrder] = useState<BackendOrder | null>(
        null,
    );
    const [shipError, setShipError] = useState<string | null>(null);
    const [isShipping, setIsShipping] = useState(false);
    const [paymentRejectModal, setPaymentRejectModal] = useState<{
        id: string;
        orderNumber: string;
        customerName: string;
    } | null>(null);
    const [detailModalOrder, setDetailModalOrder] =
        useState<BackendOrder | null>(null);
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    const showToast = (msg: string) => {
        setToastMessage(msg);
        window.setTimeout(() => {
            setToastMessage((prev) => (prev === msg ? null : prev));
        }, 3500);
    };

    const filteredOrders = useMemo(
        () => filterOrders(orders, searchQuery, statusFilter),
        [orders, searchQuery, statusFilter],
    );

    const filteredCompletedOrders = useMemo(
        () => filterOrders(completedOrders, searchQuery, statusFilter),
        [completedOrders, searchQuery, statusFilter],
    );

    const groupedOrders = useMemo(
        () => groupOrdersByDate(filteredOrders),
        [filteredOrders],
    );

    const groupedCompletedOrders = useMemo(
        () => groupOrdersByDate(filteredCompletedOrders),
        [filteredCompletedOrders],
    );

    const harusSegeraDikirim = page.props.harusSegeraDikirim ?? [];

    const statusCounts = page.props.statusCounts ?? {};

    const kpiCards = useMemo(() => {
        return [
            {
                label: 'Dibuat',
                value: statusCounts['Dibuat'] || 0,
                subtext: 'Menunggu review Kelola Toko',
                subColor: 'text-[#B45309]',
            },
            {
                label: 'Diterima',
                value: statusCounts['Diterima'] || 0,
                subtext: 'Menunggu pembayaran',
                subColor: 'text-[#2563EB]',
            },
            {
                label: 'Diproses',
                value: statusCounts['Diproses'] || 0,
                subtext: 'Proses pembuatan',
                subColor: 'text-[#7C3AED]',
            },
            {
                label: 'Selesai',
                value: statusCounts['Selesai'] || 0,
                subtext: 'Serah terima selesai',
                subColor: 'text-[#16A34A]',
            },
            {
                label: 'Dibatalkan',
                value: statusCounts['Dibatalkan'] || 0,
                subtext: 'Pembeli atau sistem',
                subColor: 'text-[#7A7275]',
            },
        ];
    }, [statusCounts]);

    const validationError = (
        errors: Record<string, string | string[]>,
        fallback: string,
    ): string => {
        for (const value of Object.values(errors)) {
            if (typeof value === 'string' && value) return value;
            if (Array.isArray(value) && typeof value[0] === 'string')
                return value[0];
        }
        return fallback;
    };

    const handlePaymentValidasi = (pembayaranId: string) => {
        router.post(
            `/admin/pembayaran/${encodeURIComponent(pembayaranId)}/validasi`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    showToast('Bukti pembayaran valid. Order masuk Diproses.');
                },
                onError: (errors) => {
                    showToast(
                        validationError(
                            errors,
                            'Gagal menerima bukti pembayaran.',
                        ),
                    );
                },
            },
        );
    };

    const handlePaymentTolak = (pembayaranId: string, alasan: string) => {
        router.post(
            `/admin/pembayaran/${encodeURIComponent(pembayaranId)}/tolak`,
            { alasan },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setPaymentRejectModal(null);
                    showToast(
                        'Bukti pembayaran ditolak. Pembeli dapat upload ulang.',
                    );
                },
                onError: (errors) => {
                    showToast(
                        validationError(
                            errors,
                            'Gagal menolak bukti pembayaran.',
                        ),
                    );
                },
            },
        );
    };

    const handleShip = (orderId: string, trackingLink: string) => {
        const pickUp = shipModalOrder?.delivery_type === 'pick_up';

        setShipError(null);
        setIsShipping(true);

        router.post(
            `/admin/daftar-pesanan/${encodeURIComponent(orderId)}/kirim`,
            {
                tautan_pengiriman: trackingLink.trim() || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setShipModalOrder(null);
                    setShipError(null);
                    showToast(
                        pickUp
                            ? 'Pesanan ditandai Siap Diambil.'
                            : 'Pesanan ditandai Dikirim.',
                    );
                },
                onError: (errors) => {
                    setShipError(
                        validationError(errors, 'Gagal mengirim pesanan.'),
                    );
                },
                onHttpException: () => {
                    setShipError('Server gagal mengirim pesanan. Coba lagi.');
                },
                onNetworkError: () => {
                    setShipError(
                        'Koneksi gagal saat mengirim pesanan. Coba lagi.',
                    );
                },
                onFinish: () => {
                    setIsShipping(false);
                },
            },
        );
    };

    const handleSelesai = (orderId: string) => {
        router.post(
            `/admin/daftar-pesanan/${encodeURIComponent(orderId)}/selesai`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    showToast('Pesanan ditandai Selesai.');
                },
                onError: (errors) => {
                    showToast(
                        validationError(
                            errors,
                            'Gagal menandai pesanan selesai.',
                        ),
                    );
                },
            },
        );
    };

    const renderDesktopAction = (order: BackendOrder) => {
        if (order.status === 'Diterima') {
            const latestPayment = latestPembayaran(order);

            if (latestPayment?.status_validasi === 'Menunggu') {
                return (
                    <div className="inline-flex items-center gap-2">
                        <button
                            type="button"
                            aria-label={`Terima bukti ${order.order_number}`}
                            onClick={() =>
                                handlePaymentValidasi(
                                    latestPayment.pembayaran_id,
                                )
                            }
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-[#D91B5C] text-white transition-colors hover:bg-[#BE164F]"
                        >
                            <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                        </button>
                        <button
                            type="button"
                            aria-label={`Tolak bukti ${order.order_number}`}
                            onClick={() =>
                                setPaymentRejectModal({
                                    id: latestPayment.pembayaran_id,
                                    orderNumber: order.order_number,
                                    customerName: order.customer_name,
                                })
                            }
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#EFE6E9] bg-white text-[#524E50] transition-colors hover:border-[#D91B5C]/40 hover:text-[#D91B5C]"
                        >
                            <X className="h-3.5 w-3.5" strokeWidth={2.2} />
                        </button>
                    </div>
                );
            }

            return (
                <span className="text-[11px] text-[#7A7275]">
                    {latestPayment?.status_validasi === 'Tidak Valid'
                        ? 'Menunggu upload ulang'
                        : latestPayment?.status_validasi === 'Valid'
                          ? 'Bukti valid'
                          : 'Menunggu bukti pembeli'}
                </span>
            );
        }

        if (order.status === 'Diproses') {
            return (
                <button
                    type="button"
                    onClick={() => {
                        setShipError(null);
                        setShipModalOrder(order);
                    }}
                    className="inline-flex cursor-pointer items-center rounded-lg bg-[#D91B5C] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#BE164F]"
                >
                    Kirim pesanan
                </button>
            );
        }

        if (order.status === 'Dikirim' || order.status === 'Diambil') {
            return (
                <button
                    type="button"
                    onClick={() => handleSelesai(order.id)}
                    className="inline-flex cursor-pointer items-center rounded-lg bg-[#D91B5C] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#BE164F]"
                >
                    Pesanan selesai
                </button>
            );
        }

        return (
            <span className="text-[11px] text-[#7A7275]">{order.status}</span>
        );
    };

    const renderMobileAction = (order: BackendOrder) => {
        if (order.status === 'Diterima') {
            const latestPayment = latestPembayaran(order);

            if (latestPayment?.status_validasi === 'Menunggu') {
                return (
                    <div className="inline-flex items-center gap-2">
                        <button
                            type="button"
                            aria-label={`Terima bukti ${order.order_number}`}
                            onClick={() =>
                                handlePaymentValidasi(
                                    latestPayment.pembayaran_id,
                                )
                            }
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#D91B5C] text-white"
                        >
                            <Check className="h-4 w-4" strokeWidth={2.5} />
                        </button>
                        <button
                            type="button"
                            aria-label={`Tolak bukti ${order.order_number}`}
                            onClick={() =>
                                setPaymentRejectModal({
                                    id: latestPayment.pembayaran_id,
                                    orderNumber: order.order_number,
                                    customerName: order.customer_name,
                                })
                            }
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#F3DCE4] bg-white text-[#D91B5C]"
                        >
                            <X className="h-4 w-4" strokeWidth={2.2} />
                        </button>
                    </div>
                );
            }

            return (
                <span className="text-xs text-[#7A7275]">
                    {latestPayment?.status_validasi === 'Tidak Valid'
                        ? 'Menunggu upload ulang'
                        : latestPayment?.status_validasi === 'Valid'
                          ? 'Bukti valid'
                          : 'Menunggu bukti pembeli'}
                </span>
            );
        }

        if (order.status === 'Diproses') {
            return (
                <button
                    type="button"
                    onClick={() => {
                        setShipError(null);
                        setShipModalOrder(order);
                    }}
                    className="inline-flex w-full cursor-pointer items-center justify-center rounded-xl bg-[#D91B5C] px-4 py-2 text-xs font-semibold text-white"
                >
                    Kirim pesanan
                </button>
            );
        }

        if (order.status === 'Dikirim' || order.status === 'Diambil') {
            return (
                <button
                    type="button"
                    onClick={() => handleSelesai(order.id)}
                    className="inline-flex w-full cursor-pointer items-center justify-center rounded-xl bg-[#D91B5C] px-4 py-2 text-xs font-semibold text-white"
                >
                    Pesanan selesai
                </button>
            );
        }

        return <span className="text-xs text-[#7A7275]">{order.status}</span>;
    };

    const renderWhatsAppDiskusi = (order: BackendOrder, mobile = false) => (
        <a
            href={adminOrderWhatsAppUrl(order, page.props.appUrl)}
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
                        sudah ditinjwa admin.
                    </p>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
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

            {/* Harus segera dikirim: Diproses + tanggal pelaksanaan hari ini WIB. */}
            <section className="mt-8">
                <div className="flex items-baseline justify-between">
                    <div>
                        <h2 className="text-lg font-bold text-[#1E1E1E] sm:text-xl">
                            Harus segera dikirim
                        </h2>
                        <p className="mt-0.5 text-xs text-[#8A8A8E]">
                            Pesanan dengan status Diproses dengan tanggal
                            pelaksanaan hari ini.
                        </p>
                    </div>
                    <span className="text-xs font-medium text-[#D91B5C]">
                        {harusSegeraDikirim.length} pesanan
                    </span>
                </div>

                {harusSegeraDikirim.length > 0 ? (
                    <div className="mt-4 overflow-hidden rounded-[20px] border border-[#F6ECEF] bg-white">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[640px] border-collapse text-left">
                                <thead>
                                    <tr className="bg-[#FDF4F7] text-[11px] font-medium text-[#7A7275]">
                                        <th className="px-4 py-3.5">ID</th>
                                        <th className="px-4 py-3.5">
                                            Nama pembeli
                                        </th>
                                        <th className="px-4 py-3.5 whitespace-nowrap">
                                            Tanggal pelaksanaan
                                        </th>
                                        <th className="px-4 py-3.5">Total</th>
                                        <th className="px-4 py-3.5 text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#F7EEF1] text-xs">
                                    {harusSegeraDikirim.map((order) => (
                                        <tr key={order.id}>
                                            <td className="px-4 py-4 font-semibold whitespace-nowrap text-[#1E1E1E]">
                                                {order.order_number}
                                            </td>
                                            <td className="px-4 py-4">
                                                <p className="font-semibold text-[#1E1E1E]">
                                                    {order.customer_name}
                                                </p>
                                            </td>
                                            <td className="px-4 py-4 whitespace-nowrap text-[#6E6A6C]">
                                                {scheduleLabel(
                                                    order.tanggal_pelaksanaan,
                                                )}
                                            </td>
                                            <td className="px-4 py-4 font-medium whitespace-nowrap text-[#1E1E1E]">
                                                {formatRpNoSpace(
                                                    order.total_harga,
                                                )}
                                            </td>
                                            <td className="px-4 py-4 text-right">
                                                <div className="flex flex-wrap items-center justify-end gap-2">
                                                    {renderDesktopAction(order)}
                                                    {renderWhatsAppDiskusi(
                                                        order,
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <div className="mt-3 rounded-2xl border border-[#F6ECEF] bg-white px-5 py-4 text-xs text-[#8A8A8E]">
                        Tidak ada pesanan yang harus segera dikirim saat ini.
                    </div>
                )}
            </section>

            {/* Daftar Pesanan */}
            <section className="mt-8">
                <div className="flex items-baseline justify-between">
                    <h2 className="text-lg font-bold text-[#1E1E1E] sm:text-xl">
                        Daftar Pesanan
                    </h2>
                    <span className="text-xs text-[#D91B5C] lg:text-[#8A8A8E]">
                        Semua pesanan
                    </span>
                </div>

                {/* Search & Status Filter */}
                <div className="mt-3.5 flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#A39B9E]" />
                        <input
                            type="text"
                            placeholder="Cari nama pembeli, ID pesanan, atau nomor WhatsApp..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full rounded-xl border border-[#F5ECEF] bg-white py-3 pr-4 pl-10 text-xs text-[#1E1E1E] placeholder:text-[#A39B9E] focus:border-[#D91B5C] focus:outline-none"
                        />
                    </div>

                    <div className="relative lg:w-[220px] lg:shrink-0">
                        <select
                            aria-label="Filter status daftar pesanan"
                            value={statusFilter ?? ''}
                            onChange={(e) =>
                                setStatusFilter(e.target.value || null)
                            }
                            className="w-full appearance-none rounded-xl border border-[#F5ECEF] bg-white px-4 py-3 pr-9 text-xs text-[#524E50] focus:border-[#D91B5C] focus:outline-none"
                        >
                            <option value="">Semua status</option>
                            {Object.entries(
                                page.props.statuses as Record<
                                    string,
                                    string | null
                                >,
                            ).map(([label, value]) => (
                                <option
                                    key={value ?? label}
                                    value={value ?? ''}
                                >
                                    {label}
                                </option>
                            ))}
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
                                <th className="px-5 py-3.5">
                                    Tanggal pelaksanaan
                                </th>
                                <th className="px-5 py-3.5">Total</th>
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
                                                {order.order_number}
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-[#1E1E1E]">
                                                    {order.customer_name}
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-[#9A9A9A]">
                                                    {order.status}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4 text-[#6E6A6C]">
                                                {scheduleLabel(
                                                    order.tanggal_pelaksanaan,
                                                )}
                                            </td>
                                            <td className="px-5 py-4 font-medium text-[#1E1E1E]">
                                                {formatRpNoSpace(
                                                    order.total_harga,
                                                )}
                                            </td>
                                            <td className="px-5 py-4">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDetailModalOrder(
                                                            order,
                                                        )
                                                    }
                                                    className="cursor-pointer rounded-lg border border-[#F5E3EA] bg-white px-3.5 py-1.5 text-[11px] font-medium text-[#D91B5C] hover:bg-[#FDF2F5]"
                                                >
                                                    Lihat detail
                                                </button>
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <div className="flex flex-wrap items-center justify-end gap-2">
                                                    {renderDesktopAction(order)}
                                                    {renderWhatsAppDiskusi(
                                                        order,
                                                    )}
                                                </div>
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
                                                {order.order_number}
                                            </span>
                                            <span className="text-sm font-bold text-[#1E1E1E]">
                                                {formatRpNoSpace(
                                                    order.total_harga,
                                                )}
                                            </span>
                                        </div>

                                        <div className="mt-1 flex items-baseline justify-between">
                                            <span className="text-sm font-semibold text-[#1E1E1E]">
                                                {order.customer_name}
                                            </span>
                                            <span className="text-[11px] text-[#8A8A8E]">
                                                {order.status}
                                            </span>
                                        </div>

                                        <p className="mt-1 text-xs text-[#8A8A8E]">
                                            {scheduleLabel(
                                                order.tanggal_pelaksanaan,
                                            )}
                                        </p>

                                        <div className="mt-3.5 flex items-center justify-between gap-3">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setDetailModalOrder(order)
                                                }
                                                className="shrink-0 cursor-pointer rounded-xl border border-[#F3DCE4] bg-white px-4 py-2 text-xs font-semibold text-[#D91B5C]"
                                            >
                                                Lihat detail
                                            </button>

                                            <div className="flex min-w-0 flex-1 justify-end">
                                                {renderMobileAction(order)}
                                            </div>
                                        </div>

                                        {renderWhatsAppDiskusi(order, true)}
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                <PaginationControls
                    paginator={page.props.orders}
                    label="daftar pesanan"
                />
            </section>

            {/* Pesanan Selesai, Dibatalkan, dan Ditolak */}
            <section className="mt-8">
                <div className="flex items-baseline justify-between">
                    <h2 className="text-lg font-bold text-[#1E1E1E] sm:text-xl">
                        Pesanan Selesai
                    </h2>
                    <span className="text-xs text-[#D91B5C] lg:text-[#8A8A8E]">
                        {page.props.completedOrders.total} pesanan
                    </span>
                </div>
                <p className="mt-0.5 text-xs text-[#8A8A8E]">
                    Pesanan dengan status Selesai, Dibatalkan, atau Ditolak.
                </p>

                {/* Desktop */}
                <div className="mt-4 hidden overflow-hidden rounded-[20px] border border-[#F6ECEF] bg-white lg:block">
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr className="bg-[#FDF4F7] text-[11px] font-medium text-[#7A7275]">
                                <th className="px-5 py-3.5">ID</th>
                                <th className="px-5 py-3.5">Nama pembeli</th>
                                <th className="px-5 py-3.5">
                                    Tanggal pelaksanaan
                                </th>
                                <th className="px-5 py-3.5">Total</th>
                                <th className="px-5 py-3.5">Status</th>
                                <th className="px-5 py-3.5 text-right">
                                    Detail
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F7EEF1] text-xs">
                            {groupedCompletedOrders.map((group) => (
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
                                                {order.order_number}
                                            </td>
                                            <td className="px-5 py-4 font-semibold text-[#1E1E1E]">
                                                {order.customer_name}
                                            </td>
                                            <td className="px-5 py-4 text-[#6E6A6C]">
                                                {scheduleLabel(
                                                    order.tanggal_pelaksanaan,
                                                )}
                                            </td>
                                            <td className="px-5 py-4 font-medium text-[#1E1E1E]">
                                                {formatRpNoSpace(
                                                    order.total_harga,
                                                )}
                                            </td>
                                            <td className="px-5 py-4">
                                                <span className="inline-flex rounded-full bg-[#FDF2F5] px-2.5 py-1 text-[10px] font-semibold text-[#D91B5C]">
                                                    {order.status}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDetailModalOrder(
                                                            order,
                                                        )
                                                    }
                                                    className="cursor-pointer rounded-lg border border-[#F5E3EA] bg-white px-3.5 py-1.5 text-[11px] font-medium text-[#D91B5C] hover:bg-[#FDF2F5]"
                                                >
                                                    Lihat detail
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </React.Fragment>
                            ))}

                            {groupedCompletedOrders.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-5 py-6 text-center text-xs text-[#8A8A8E]"
                                    >
                                        Belum ada pesanan selesai.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Mobile */}
                <div className="mt-4 overflow-hidden rounded-[22px] border border-[#F5E3EA] bg-white lg:hidden">
                    <div className="h-3 bg-[#FDF2F5]" />

                    {groupedCompletedOrders.map((group) => (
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
                                                {order.order_number}
                                            </span>
                                            <span className="text-sm font-bold text-[#1E1E1E]">
                                                {formatRpNoSpace(
                                                    order.total_harga,
                                                )}
                                            </span>
                                        </div>

                                        <div className="mt-1 flex items-baseline justify-between gap-3">
                                            <span className="text-sm font-semibold text-[#1E1E1E]">
                                                {order.customer_name}
                                            </span>
                                            <span className="shrink-0 rounded-full bg-[#FDF2F5] px-2.5 py-1 text-[10px] font-semibold text-[#D91B5C]">
                                                {order.status}
                                            </span>
                                        </div>

                                        <p className="mt-1 text-xs text-[#8A8A8E]">
                                            {scheduleLabel(
                                                order.tanggal_pelaksanaan,
                                            )}
                                        </p>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setDetailModalOrder(order)
                                            }
                                            className="mt-3.5 cursor-pointer rounded-xl border border-[#F3DCE4] bg-white px-4 py-2 text-xs font-semibold text-[#D91B5C]"
                                        >
                                            Lihat detail
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}

                    {groupedCompletedOrders.length === 0 && (
                        <p className="px-4 py-6 text-center text-xs text-[#8A8A8E]">
                            Belum ada pesanan selesai.
                        </p>
                    )}
                </div>

                <PaginationControls
                    paginator={page.props.completedOrders}
                    label="pesanan selesai"
                />
            </section>

            {/* Modals */}
            <RejectOrderModal
                mode="payment"
                order={paymentRejectModal}
                onClose={() => setPaymentRejectModal(null)}
                onReject={handlePaymentTolak}
            />

            <ShipOrderModal
                order={shipModalOrder ? orderDetail(shipModalOrder) : null}
                onClose={() => {
                    setShipModalOrder(null);
                    setShipError(null);
                }}
                onShip={handleShip}
                serverError={shipError}
                onLinkChange={() => setShipError(null)}
                submitting={isShipping}
            />

            <OrderDetailModal
                order={detailModalOrder ? orderDetail(detailModalOrder) : null}
                onClose={() => setDetailModalOrder(null)}
            />
        </AdminLayout>
    );
}
