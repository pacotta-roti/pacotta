import { Head, router } from '@inertiajs/react';
import React from 'react';
import { OrderTimeline } from '@/components/ecommerce/OrderTimeline';
import { AppLayout } from '@/components/layout/AppLayout';
import { formatRupiah } from '@/lib/format';
import {
    buildOrderWhatsAppMessage,
    buildOrderWhatsAppUrl,
} from '@/lib/whatsapp';
import type { OrderStatus, TrackedOrder } from '@/types';

interface LacakPesananProps {
    /** Fase 5: pesanan milik `auth.user`, diurutkan terbaru lebih dulu. */
    orders: TrackedOrder[];
    /** `nomor_pesanan` yang ditandai (mis. pesanan baru dibuat). */
    highlightNomorPesanan?: string | null;
    /** Opsional: handler kustom saat pembatalan pesanan dikonfirmasi. */
    onCancelOrder?: (order: TrackedOrder) => void;
    /** Instruksi QRIS + BCA yang aman ditampilkan, dari backend. */
    paymentMethods?: PaymentMethodInstruction[];
    /** Nomor WhatsApp resmi admin, sudah dinormalisasi backend. */
    adminWhatsappNumber?: string;
}

interface PaymentMethodInstruction {
    metode_bayar: 'QRIS' | 'BCA_TRANSFER';
    nama_tampilan?: string;
    qr_image_path?: string;
    nama_bank?: string;
    nama_pemilik_rekening?: string;
    nomor_rekening?: string;
    instruksi?: string | null;
}

type StatusPanel =
    | 'dibuat'
    | 'diterima'
    | 'diproses'
    | 'dikirim'
    | 'diambil'
    | 'selesai'
    | 'lainnya';

type PaymentMethodTab = 'bca' | 'qris';
type CancellationVariant = 'buyer' | 'system' | 'admin';

function formatDate(value: string | null | undefined): string {
    if (!value) return '-';
    const date = new Date(value.includes('T') ? value : `${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Jakarta',
    });
}

function formatDateTime(value: string | null | undefined): string {
    if (!value) return '-';
    const normalized =
        value.includes(' ') && !value.includes('T')
            ? value.replace(' ', 'T')
            : value;
    const hasTime = normalized.includes('T');
    const date = new Date(hasTime ? normalized : `${normalized}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;

    const datePart = date.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Jakarta',
    });

    if (!hasTime) return datePart;

    const timePart = date
        .toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            timeZone: 'Asia/Jakarta',
        })
        .replace(':', '.');
    return `${datePart}, ${timePart}`;
}

function statusPanel(status: string): StatusPanel {
    const s = status.toLowerCase();
    if (s === 'dibuat') return 'dibuat';
    if (s === 'diterima') return 'diterima';
    if (s === 'dikirim') return 'dikirim';
    if (s === 'diambil') return 'diambil';
    if (s === 'selesai') return 'selesai';
    if (s === 'ditolak' || s === 'dibatalkan') return 'lainnya';
    return 'diproses';
}

function isCancelledStatus(status: string): boolean {
    const s = status.toLowerCase();
    return s === 'dibatalkan' || s === 'ditolak';
}

function isPastDeadline(value: string | null | undefined): boolean {
    if (!value) return false;
    const deadline = new Date(value);
    return !Number.isNaN(deadline.getTime()) && deadline.getTime() < Date.now();
}

function inertiaErrorMessage(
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

function qrisImageSource(path: string | undefined): string | null {
    if (!path) return null;
    return path.startsWith('/') ? path : `/${path}`;
}

function safeTrackingLink(value: string | null | undefined): string | null {
    if (!value?.trim()) return null;

    try {
        const url = new URL(value.trim());
        if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
        return value.trim();
    } catch {
        return null;
    }
}

function getCancellationInfo(order: TrackedOrder): {
    variant: CancellationVariant;
    timelineLabel: string;
    heading: string;
    subtitle: string;
    highlightText?: string;
    bodyText: string;
} {
    const statusLower = order.status.toLowerCase();
    const actorLower = (order.dibatalkanOleh ?? '').toLowerCase();
    const rejectionReason = order.catatanPenolakan?.trim();
    const systemReason = order.alasanPembatalan?.trim();

    if (statusLower === 'ditolak') {
        return {
            variant: 'admin',
            timelineLabel: 'Ditolak oleh admin',
            heading: 'Pesananmu ditolak.',
            subtitle:
                'Pesanan ini ditolak oleh admin dan tidak dapat dilanjutkan.',
            highlightText: rejectionReason
                ? `Alasan: ${rejectionReason}`
                : undefined,
            bodyText:
                'Kamu tetap bisa melihat rincian pesanan di samping. Jika ingin memesan kembali, silakan buat pesanan baru.',
        };
    }

    if (actorLower === 'sistem' || Boolean(systemReason)) {
        return {
            variant: 'system',
            timelineLabel: 'Dibatalkan oleh sistem',
            heading: 'Pesanan dibatalkan oleh sistem.',
            subtitle: 'Pesanan ini dibatalkan secara otomatis oleh sistem.',
            highlightText: systemReason || 'Pesananamu melewati batas bayaran',
            bodyText:
                'jika anda sudah melakukan pembayaran dan belum sempat mengkonfirmasi pembayaran silahkan hubungi admin melalui whatsapp',
        };
    }

    return {
        variant: 'buyer',
        timelineLabel: 'Dibatalkan',
        heading: 'Pesananmu telah dibatalkan.',
        subtitle: 'Proses pesanan berhenti dan tidak akan dilanjutkan.',
        bodyText:
            'Kamu tetap bisa melihat rincian pesanan di samping. Jika ingin memesan kembali, silakan buat pesanan baru.',
    };
}

function deliveryLabel(order: TrackedOrder): string {
    return order.metodePengambilan === 'delivery' ? 'DELIVERY' : 'PICK UP';
}

function buildPaymentBreakdown(order: TrackedOrder): string {
    let kueTotal = 0;
    let additionalTotal = 0;
    let customTotal = 0;

    for (const item of order.items) {
        kueTotal += item.hargaSatuan * item.jumlah;
        additionalTotal += item.additionalItems.reduce(
            (sum, additional) =>
                sum + additional.hargaSatuan * additional.jumlah,
            0,
        );
        customTotal += (item.customKarakter?.hargaFinal ?? 0) * item.jumlah;
    }

    const ongkirTotal = order.biayaPengiriman;
    const tambahanTotal = order.biayaTambahan;

    const parts: string[] = [];
    if (kueTotal > 0) parts.push(`Kue ${formatRupiah(kueTotal)}`);
    if (additionalTotal > 0)
        parts.push(`topping ${formatRupiah(additionalTotal)}`);
    if (customTotal > 0) parts.push(`custom ${formatRupiah(customTotal)}`);
    if (tambahanTotal > 0)
        parts.push(`tambahan ${formatRupiah(tambahanTotal)}`);
    if (ongkirTotal > 0) parts.push(`ongkir ${formatRupiah(ongkirTotal)}`);

    return parts.join(' + ');
}

export default function LacakPesanan({
    orders,
    highlightNomorPesanan = null,
    onCancelOrder,
    paymentMethods = [],
    adminWhatsappNumber = '',
}: LacakPesananProps) {
    const orderList = React.useMemo(() => orders ?? [], [orders]);

    const initialOrder = React.useMemo<TrackedOrder | null>(() => {
        if (orderList.length === 0) return null;
        if (highlightNomorPesanan) {
            const found = orderList.find(
                (o) => o.orderNumber === highlightNomorPesanan,
            );
            if (found) return found;
        }
        const diproses = orderList.find(
            (o) => o.status.toLowerCase() === 'diproses',
        );
        return diproses ?? orderList[0];
    }, [orderList, highlightNomorPesanan]);

    const [searchOrder, setSearchOrder] = React.useState('');
    const [selectedOrder, setSelectedOrder] =
        React.useState<TrackedOrder | null>(initialOrder);
    const [highlightedNumber, setHighlightedNumber] = React.useState<
        string | null
    >(highlightNomorPesanan ?? null);
    const [isDropdownOpen, setIsDropdownOpen] = React.useState(false);

    const dropdownRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        setSelectedOrder(initialOrder);
    }, [initialOrder]);

    React.useEffect(() => {
        setHighlightedNumber(highlightNomorPesanan ?? null);
    }, [highlightNomorPesanan]);

    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        const query = searchOrder.toUpperCase().trim();
        const order = orderList.find(
            (o) => o.orderNumber.toUpperCase() === query,
        );
        if (order) {
            setSelectedOrder(order);
            setIsDropdownOpen(false);
        } else {
            alert('Pesanan tidak ditemukan. Periksa kembali nomor pesanan.');
        }
    };

    const handleSelectOrder = (order: TrackedOrder) => {
        setSelectedOrder(order);
        setIsDropdownOpen(false);
    };

    const selectedIsCancelled = selectedOrder
        ? isCancelledStatus(selectedOrder.status)
        : false;

    return (
        <AppLayout>
            <Head title="Lacak Pesanan" />

            <div className="mx-auto max-w-5xl px-4 py-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <p className="text-[11px] font-bold tracking-wider text-[#E11D48] uppercase">
                            DARI DAPUR KAMI, UNTUKMU
                        </p>

                        {selectedIsCancelled && selectedOrder ? (
                            <>
                                <h1 className="mt-1.5 text-4xl leading-tight font-bold text-[#1B1B18] sm:text-[42px]">
                                    Pesanan dibatalkan.
                                </h1>
                                <p className="mt-2 text-xs text-[#706F6C]">
                                    #{selectedOrder.orderNumber} / Dibuat{' '}
                                    {formatDateTime(selectedOrder.createdAt)}
                                </p>
                            </>
                        ) : (
                            <>
                                {selectedOrder && (
                                    <>
                                        <p className="mt-1 text-xs font-medium text-[#E11D48] sm:hidden">
                                            #{selectedOrder.orderNumber} /
                                            Dibuat{' '}
                                            {formatDateTime(
                                                selectedOrder.createdAt,
                                            )}
                                        </p>
                                        <p className="mt-1.5 hidden text-xs text-[#706F6C] sm:block">
                                            #{selectedOrder.orderNumber} /
                                            Dibuat{' '}
                                            {formatDateTime(
                                                selectedOrder.createdAt,
                                            )}
                                        </p>
                                    </>
                                )}
                                <h1 className="mt-1 text-2xl leading-tight font-semibold text-[#1B1B18] sm:text-3xl">
                                    Ikuti perjalanan manisnya.
                                </h1>
                            </>
                        )}
                    </div>

                    {/* Dropdown Cek Pesanan Lainnya Di Sini */}
                    <div
                        ref={dropdownRef}
                        className="relative w-full sm:w-auto"
                    >
                        <button
                            type="button"
                            onClick={() => setIsDropdownOpen((prev) => !prev)}
                            className="flex w-full cursor-pointer items-center justify-between gap-6 rounded-full bg-[#FDF2F5] px-6 py-3 text-sm font-bold text-[#E11D48] transition hover:bg-[#FCE7F3] sm:min-w-[290px]"
                        >
                            <span>Cek Pesanan Lainnya Di Sini</span>
                            <svg
                                className={`h-5 w-5 shrink-0 text-[#E11D48] transition-transform duration-200 ${
                                    isDropdownOpen ? 'rotate-180' : ''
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
                                    {orderList.length === 0 && (
                                        <p className="px-4 py-3 text-xs text-[#706F6C]">
                                            Belum ada pesanan.
                                        </p>
                                    )}
                                    {orderList.map((order) => {
                                        const isSelected =
                                            order.orderNumber ===
                                            selectedOrder?.orderNumber;
                                        const isHighlighted =
                                            order.orderNumber ===
                                            highlightedNumber;
                                        return (
                                            <button
                                                key={order.orderNumber}
                                                type="button"
                                                onClick={() =>
                                                    handleSelectOrder(order)
                                                }
                                                className={`flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left transition ${
                                                    isSelected
                                                        ? 'bg-[#FDF2F5]'
                                                        : 'hover:bg-[#FFF5F7]'
                                                } ${
                                                    isHighlighted
                                                        ? 'ring-1 ring-[#E11D48] ring-inset'
                                                        : ''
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
                                                setSearchOrder(e.target.value)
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

                {!selectedOrder ? (
                    <div className="mt-6 rounded-2xl border border-[#F3E8EC] bg-white px-6 py-12 text-center">
                        <p className="text-sm font-semibold text-[#1B1B18]">
                            Belum ada pesanan.
                        </p>
                        <p className="mt-1 text-xs text-[#706F6C]">
                            Pesanan yang kamu buat akan muncul di sini.
                        </p>
                    </div>
                ) : (
                    <TrackedOrderDetail
                        order={selectedOrder}
                        onCancelOrder={onCancelOrder}
                        paymentMethods={paymentMethods}
                        adminWhatsappNumber={adminWhatsappNumber}
                    />
                )}
            </div>
        </AppLayout>
    );
}

function TrackedOrderDetail({
    order,
    onCancelOrder,
    paymentMethods = [],
    adminWhatsappNumber = '',
}: {
    order: TrackedOrder;
    onCancelOrder?: (order: TrackedOrder) => void;
    paymentMethods?: PaymentMethodInstruction[];
    adminWhatsappNumber?: string;
}) {
    const panel = statusPanel(order.status);
    const methodLabel = deliveryLabel(order);
    const cancelled = isCancelledStatus(order.status);
    const cancellationInfo = cancelled ? getCancellationInfo(order) : null;
    const shippingTrackingLink =
        order.status === 'Dikirim'
            ? safeTrackingLink(order.tautanPengiriman)
            : null;

    const canCancel = order.canCancel === true;
    const isCompactRightCard =
        panel === 'dibuat' || panel === 'diterima' || cancelled;

    const qrisInstruction = paymentMethods.find(
        (method) => method.metode_bayar === 'QRIS',
    );
    const bcaInstruction = paymentMethods.find(
        (method) => method.metode_bayar === 'BCA_TRANSFER',
    );
    const qrisTersedia = Boolean(qrisInstruction);
    const bcaTersedia = Boolean(bcaInstruction);
    const qrisImage = qrisImageSource(qrisInstruction?.qr_image_path);

    const [paymentMethod, setPaymentMethod] =
        React.useState<PaymentMethodTab | null>(
            qrisTersedia ? 'qris' : bcaTersedia ? 'bca' : null,
        );
    const [qrisImageGagal, setQrisImageGagal] = React.useState(false);
    const [proofFile, setProofFile] = React.useState<File | null>(null);
    const [proofError, setProofError] = React.useState<string | null>(null);
    const [isUploadingProof, setIsUploadingProof] = React.useState(false);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    React.useEffect(() => {
        if (paymentMethod === 'qris' && !qrisTersedia) {
            setPaymentMethod(bcaTersedia ? 'bca' : null);
        } else if (paymentMethod === 'bca' && !bcaTersedia) {
            setPaymentMethod(qrisTersedia ? 'qris' : null);
        }
    }, [paymentMethod, qrisTersedia, bcaTersedia]);

    React.useEffect(() => {
        setQrisImageGagal(false);
    }, [qrisInstruction?.qr_image_path]);

    const paymentAttempts = [...(order.paymentAttempts ?? [])].sort((a, b) => {
        const aId = Number(a.pembayaranId);
        const bId = Number(b.pembayaranId);
        return (
            (Number.isFinite(bId) ? bId : 0) - (Number.isFinite(aId) ? aId : 0)
        );
    });
    const latestPayment = paymentAttempts[0] ?? null;
    const paymentRejected = latestPayment?.statusValidasi === 'Tidak Valid';
    const paymentPending = latestPayment?.statusValidasi === 'Menunggu';
    const paymentValid = latestPayment?.statusValidasi === 'Valid';
    const paymentRejectedReason = latestPayment?.catatanValidasi?.trim();
    const paymentExpired = isPastDeadline(order.batasPembayaranPada);
    const canUploadProof =
        order.status === 'Diterima' &&
        paymentMethod !== null &&
        !paymentPending &&
        !paymentValid &&
        !paymentExpired &&
        (!latestPayment || paymentRejected);

    const [isCancelModalOpen, setIsCancelModalOpen] = React.useState(false);
    const [isCancelling, setIsCancelling] = React.useState(false);

    React.useEffect(() => {
        setProofFile(null);
        setProofError(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    }, [order.orderNumber]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        if (!file) return;

        const maxBytes = 5 * 1024 * 1024;
        if (file.size > maxBytes) {
            setProofError('Ukuran berkas maksimal 5 MB.');
            e.target.value = '';
            return;
        }

        setProofFile(file);
        setProofError(null);
    };

    const handleUploadProof = () => {
        if (!proofFile || !canUploadProof || paymentMethod === null) return;

        setIsUploadingProof(true);
        setProofError(null);

        const uploadUrl = paymentRejected
            ? `/pembayaran/${encodeURIComponent(order.id)}/bukti-ulang`
            : `/pembayaran/${encodeURIComponent(order.id)}/bukti`;

        router.post(
            uploadUrl,
            {
                metode_bayar: paymentMethod === 'bca' ? 'BCA_TRANSFER' : 'QRIS',
                bukti: proofFile,
            },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    setProofFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                },
                onError: (errors) => {
                    setProofError(
                        inertiaErrorMessage(errors, 'Gagal mengunggah bukti.'),
                    );
                },
                onFinish: () => {
                    setIsUploadingProof(false);
                },
            },
        );
    };

    const handleConfirmCancel = () => {
        if (onCancelOrder) {
            onCancelOrder(order);
            setIsCancelModalOpen(false);
            return;
        }

        setIsCancelling(true);
        router.post(
            `/pembayaran/${encodeURIComponent(order.id)}/batal`,
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setIsCancelling(false);
                    setIsCancelModalOpen(false);
                },
            },
        );
    };

    const breakdownText =
        panel === 'diterima' ? buildPaymentBreakdown(order) : '';

    const orderWhatsAppUrl = buildOrderWhatsAppUrl(
        adminWhatsappNumber,
        buildOrderWhatsAppMessage(
            {
                customerName: order.customerName,
                orderNumber: order.orderNumber,
                status: order.status,
                total: order.total,
                schedule: formatDate(order.tanggalPelaksanaan),
            },
            'admin',
        ),
    );

    return (
        <>
            <OrderTimeline
                currentStatus={order.status as OrderStatus}
                cancellationLabel={cancellationInfo?.timelineLabel ?? null}
            />

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                {panel === 'dibuat' ? (
                    <div className="flex flex-col justify-between lg:col-span-7 lg:rounded-2xl lg:border lg:border-[#F3E8EC] lg:bg-white lg:p-8">
                        <div className="rounded-2xl bg-[#FDF2F5] p-6 lg:rounded-none lg:bg-transparent lg:p-0">
                            <h2 className="text-xl font-bold text-[#1B1B18] lg:text-lg">
                                Pesananmu belum diterima.
                            </h2>
                            <p className="mt-1 text-xs text-[#706F6C]">
                                Menunggu konfirmasi dari admin
                            </p>
                        </div>
                        <div className="my-6 flex items-center justify-center lg:my-10">
                            <img
                                src="/images/status/gambar-status-dibuat.png"
                                alt="Pesananmu belum diterima"
                                className="max-h-80 w-auto object-contain"
                            />
                        </div>
                    </div>
                ) : panel === 'diterima' ? (
                    <div className="rounded-2xl border border-[#F3E8EC] bg-white p-6 sm:p-8 lg:col-span-7">
                        <h2 className="text-xl font-bold text-[#1B1B18] sm:text-2xl">
                            {paymentRejected
                                ? 'Pembayaran Anda tidak valid'
                                : 'Pesananmu sudah diterima'}
                        </h2>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#706F6C]">
                            {paymentRejected
                                ? `Alasan: ${
                                      paymentRejectedReason ||
                                      'Bukti pembayaran tidak valid.'
                                  }`
                                : paymentPending
                                  ? 'Bukti pembayaran sudah diunggah dan sedang diperiksa admin.'
                                  : paymentValid
                                    ? 'Pembayaran Anda valid. Pesanan sedang diproses.'
                                    : 'Diskusi selesai, rincian biaya sudah disepakati. Konfirmasi untuk melanjutkan pembayaran melalui transfer.'}
                        </p>

                        {paymentRejected && (
                            <p className="mt-3 text-xl font-bold text-[#E11D48] sm:text-2xl">
                                Silahkan unggah ulang bukti bayar yang valid!
                            </p>
                        )}

                        {/* Ringkasan Total Pembayaran */}
                        <div className="mt-6 flex flex-col justify-between gap-2 rounded-2xl bg-[#FDF2F5] px-6 py-4 sm:flex-row sm:items-center">
                            <div>
                                <p className="text-xs font-medium text-[#706F6C]">
                                    Total pembayaran
                                </p>
                                {breakdownText && (
                                    <p className="mt-1 text-[11px] text-[#706F6C]">
                                        {breakdownText}
                                    </p>
                                )}
                            </div>
                            <p className="text-xl font-bold text-[#1B1B18] sm:text-2xl">
                                {formatRupiah(order.total)}
                            </p>
                        </div>

                        {/* Tab Metode Pembayaran: BCA & QRIS */}
                        <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-2xl bg-[#FDF2F5] p-1.5">
                            <button
                                type="button"
                                disabled={!bcaTersedia}
                                aria-disabled={!bcaTersedia}
                                onClick={() => {
                                    if (bcaTersedia) setPaymentMethod('bca');
                                }}
                                className={`flex items-center justify-center rounded-xl py-3 transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                    paymentMethod === 'bca'
                                        ? 'border border-[#F5DCE3] bg-white shadow-2xs'
                                        : 'bg-transparent hover:bg-white/50'
                                }`}
                            >
                                <img
                                    src="/images/bca-logo.png"
                                    alt="BCA"
                                    className="h-6 w-auto object-contain"
                                />
                            </button>

                            <button
                                type="button"
                                disabled={!qrisTersedia}
                                aria-disabled={!qrisTersedia}
                                onClick={() => {
                                    if (qrisTersedia) setPaymentMethod('qris');
                                }}
                                className={`flex items-center justify-center rounded-xl py-3 transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                    paymentMethod === 'qris'
                                        ? 'border border-[#F5DCE3] bg-white shadow-2xs'
                                        : 'bg-transparent hover:bg-white/50'
                                }`}
                            >
                                <img
                                    src="/images/qris-logo.png"
                                    alt="QRIS"
                                    className="h-6 w-auto object-contain"
                                />
                            </button>
                        </div>

                        {(!qrisTersedia || !bcaTersedia) && (
                            <div className="mt-2 space-y-1 text-[11px] leading-relaxed text-[#706F6C]">
                                {!qrisTersedia && (
                                    <p>QRIS belum dikonfigurasi.</p>
                                )}
                                {!bcaTersedia && (
                                    <p>Transfer BCA belum dikonfigurasi.</p>
                                )}
                            </div>
                        )}

                        {/* Detail Rekening BCA atau QRIS Statis */}
                        {paymentMethod === 'bca' ? (
                            <div className="mt-4 rounded-2xl border border-[#F5DCE3] bg-white px-6 py-9 text-center">
                                {bcaInstruction ? (
                                    <>
                                        <p className="text-base font-bold tracking-wide text-[#1B1B18] sm:text-lg">
                                            {bcaInstruction.nama_bank ?? 'BCA'}{' '}
                                            · {bcaInstruction.nomor_rekening} ·
                                            a.n.{' '}
                                            {
                                                bcaInstruction.nama_pemilik_rekening
                                            }
                                        </p>
                                        {bcaInstruction.instruksi && (
                                            <p className="mt-3 text-xs leading-relaxed text-[#706F6C]">
                                                {bcaInstruction.instruksi}
                                            </p>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-xs text-[#706F6C]">
                                        Transfer BCA belum dikonfigurasi.
                                    </p>
                                )}
                            </div>
                        ) : paymentMethod === 'qris' ? (
                            qrisImage && !qrisImageGagal ? (
                                <div className="mt-4 flex items-center justify-center rounded-2xl bg-[#FDF2F5] p-6 sm:p-8">
                                    <img
                                        src={qrisImage}
                                        alt="QRIS Statis Pacotta"
                                        onError={() => setQrisImageGagal(true)}
                                        className="max-h-[420px] w-auto rounded-xl object-contain"
                                    />
                                </div>
                            ) : (
                                <div className="mt-4 rounded-2xl border border-[#F5DCE3] bg-white px-6 py-9 text-center">
                                    <p className="text-xs text-[#706F6C]">
                                        {qrisImageGagal
                                            ? 'Gambar QRIS tidak tersedia.'
                                            : 'QRIS belum dikonfigurasi.'}
                                    </p>
                                </div>
                            )
                        ) : (
                            <div className="mt-4 rounded-2xl border border-[#F5DCE3] bg-white px-6 py-9 text-center">
                                <p className="text-xs text-[#706F6C]">
                                    Metode pembayaran belum dikonfigurasi.
                                    Hubungi admin.
                                </p>
                            </div>
                        )}

                        {/* Unggah Bukti Transfer */}
                        {canUploadProof && (
                            <div className="mt-4 rounded-2xl border border-[#F5DCE3] bg-white p-4 sm:px-6 sm:py-5">
                                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                    <div className="flex items-center gap-3.5">
                                        <svg
                                            className="h-5 w-5 shrink-0 text-[#E11D48]"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2.2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        >
                                            <line
                                                x1="12"
                                                y1="19"
                                                x2="12"
                                                y2="5"
                                            />
                                            <polyline points="5 12 12 5 19 12" />
                                        </svg>
                                        <div>
                                            <p className="text-sm font-bold text-[#1B1B18]">
                                                Unggah Bukti Transfer
                                            </p>
                                            <p className="mt-0.5 text-xs text-[#706F6C]">
                                                JPG, PNG, atau PDF · Maksimal 5
                                                MB
                                            </p>
                                        </div>
                                    </div>

                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                                        onChange={handleFileChange}
                                        className="hidden"
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            fileInputRef.current?.click()
                                        }
                                        className="shrink-0 cursor-pointer rounded-xl border border-[#F5DCE3] bg-white px-5 py-2.5 text-xs font-semibold text-[#1B1B18] transition hover:bg-[#FFF9FA]"
                                    >
                                        Pilih berkas
                                    </button>
                                </div>

                                {proofFile && (
                                    <div className="mt-4 flex flex-col justify-between gap-3 border-t border-[#F5DCE3] pt-3.5 sm:flex-row sm:items-center">
                                        <div className="flex items-center gap-2 text-xs text-[#1B1B18]">
                                            <span className="truncate font-medium">
                                                {proofFile.name}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setProofFile(null);
                                                    if (fileInputRef.current) {
                                                        fileInputRef.current.value =
                                                            '';
                                                    }
                                                }}
                                                className="cursor-pointer font-bold text-[#E11D48] hover:underline"
                                            >
                                                Hapus
                                            </button>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={isUploadingProof}
                                            onClick={handleUploadProof}
                                            className="cursor-pointer rounded-xl bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#BE123C] disabled:opacity-50"
                                        >
                                            {isUploadingProof
                                                ? 'Mengunggah...'
                                                : 'Kirim Bukti Pembayaran'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {proofError && (
                            <p className="mt-3 text-[11px] text-[#D91B5C]">
                                {proofError}
                            </p>
                        )}

                        {paymentPending && !canUploadProof && (
                            <p className="mt-3 text-[11px] text-[#706F6C]">
                                Tidak ada upload ulang sampai admin memutuskan
                                proof `Menunggu`.
                            </p>
                        )}
                    </div>
                ) : panel === 'dikirim' ? (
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
                ) : panel === 'diambil' ? (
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
                ) : panel === 'selesai' ? (
                    <div className="flex flex-col justify-between lg:col-span-7 lg:rounded-2xl lg:border lg:border-[#F3E8EC] lg:bg-white lg:p-8">
                        <div className="rounded-2xl bg-[#FDF2F5] p-6 lg:rounded-none lg:bg-transparent lg:p-0">
                            <h2 className="text-xl font-bold text-[#1B1B18] lg:text-lg">
                                Pesananmu selesai.
                            </h2>
                            <p className="mt-1 text-xs text-[#706F6C]">
                                Terimakasih sudah memesan, kami tunggu orderan
                                nya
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
                ) : panel === 'lainnya' && cancellationInfo ? (
                    <div className="flex min-h-[340px] flex-col justify-center rounded-2xl border border-[#F3E8EC] bg-white px-7 py-10 sm:px-10 sm:py-12 lg:col-span-7">
                        <h2 className="text-xl font-bold text-[#1B1B18] sm:text-[22px]">
                            {cancellationInfo.heading}
                        </h2>
                        <p className="mt-1.5 text-xs text-[#706F6C]">
                            {cancellationInfo.subtitle}
                        </p>

                        {cancellationInfo.highlightText && (
                            <p className="my-9 text-center text-lg font-bold text-[#1B1B18] sm:text-xl">
                                {cancellationInfo.highlightText}
                            </p>
                        )}

                        <p
                            className={`${
                                cancellationInfo.highlightText ? '' : 'mt-8'
                            } text-sm leading-relaxed text-[#52524E]`}
                        >
                            {cancellationInfo.bodyText}
                        </p>
                    </div>
                ) : (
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
                )}

                {/* Detail pesanan */}
                <div className="lg:col-span-5">
                    <div className="rounded-2xl bg-[#FDF2F5] p-6">
                        {/* Desktop */}
                        <div className="hidden lg:block">
                            <h2 className="text-base font-bold text-[#1B1B18]">
                                Untuk momen istimewamu
                            </h2>

                            <OrderItemsDesktop
                                order={order}
                                compact={isCompactRightCard}
                            />

                            <div className="mt-5 space-y-1.5">
                                <p className="text-[10px] font-bold tracking-wider text-[#E11D48] uppercase">
                                    {cancelled ? 'JADWAL AWAL' : methodLabel} •{' '}
                                    {formatDate(
                                        order.tanggalPelaksanaan,
                                    ).toUpperCase()}
                                </p>
                                <p className="text-xs font-semibold text-[#1B1B18]">
                                    {order.customerName} • {order.customerPhone}
                                </p>
                                {order.metodePengambilan === 'delivery' && (
                                    <p className="text-xs leading-relaxed text-[#706F6C]">
                                        {order.deliveryAddress ??
                                            'Alamat belum diisi'}
                                    </p>
                                )}
                            </div>

                            {!isCompactRightCard && (
                                <div className="mt-5 flex items-center justify-between text-xs">
                                    <span className="text-[#706F6C]">
                                        Total
                                    </span>
                                    <span className="font-semibold text-[#1B1B18]">
                                        {formatRupiah(order.total)}
                                    </span>
                                </div>
                            )}

                            <div className="mt-6 space-y-2.5">
                                {shippingTrackingLink && (
                                    <a
                                        href={shippingTrackingLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex w-full items-center justify-between rounded-xl bg-[#E11D48] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#BE123C]"
                                    >
                                        <span>
                                            Lacak Pengiriman Kue mu di sini!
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
                                {adminWhatsappNumber && (
                                    <a
                                        href={orderWhatsAppUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-xs font-semibold transition ${
                                            isCompactRightCard
                                                ? 'bg-[#E11D48] text-white hover:bg-[#BE123C]'
                                                : 'bg-white text-[#1B1B18] hover:bg-[#FFF9FA]'
                                        }`}
                                    >
                                        <span>Diskusi via WhatsApp</span>
                                        <svg
                                            className={`h-3.5 w-3.5 ${
                                                isCompactRightCard
                                                    ? 'text-white'
                                                    : 'text-[#1B1B18]'
                                            }`}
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
                            </div>
                        </div>

                        {/* Mobile */}
                        <div className="block lg:hidden">
                            <h2 className="text-lg font-bold text-[#1B1B18]">
                                Seluruh pesananmu
                            </h2>
                            <p className="mt-0.5 text-xs text-[#706F6C]">
                                Rincian bahan, additional, dan quantity
                            </p>

                            <OrderItemsMobile order={order} />

                            <div className="mt-5 space-y-1.5">
                                <p className="text-[10px] font-bold tracking-wider text-[#E11D48] uppercase">
                                    {cancelled ? 'JADWAL AWAL' : methodLabel} •{' '}
                                    {formatDate(
                                        order.tanggalPelaksanaan,
                                    ).toUpperCase()}
                                </p>
                                <p className="text-xs leading-relaxed text-[#706F6C]">
                                    {order.customerName}
                                    <br />
                                    {order.metodePengambilan === 'delivery'
                                        ? (order.deliveryAddress ??
                                          'Alamat belum diisi')
                                        : 'Ambil di toko'}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Mobile actions */}
                    <div className="mt-4 space-y-2.5 lg:hidden">
                        {shippingTrackingLink && (
                            <a
                                href={shippingTrackingLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex w-full items-center justify-between rounded-2xl bg-[#E11D48] px-5 py-4 text-xs font-semibold text-white transition hover:bg-[#BE123C]"
                            >
                                <span>Lacak Pengiriman Kue mu di sini!</span>
                                <svg
                                    className="h-3.5 w-3.5 text-white"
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
                        )}
                        {adminWhatsappNumber && (
                            <a
                                href={orderWhatsAppUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`flex w-full items-center justify-between rounded-2xl px-5 py-4 text-xs font-semibold transition ${
                                    isCompactRightCard
                                        ? 'bg-[#E11D48] text-white hover:bg-[#BE123C]'
                                        : 'border border-[#F3E8EC] bg-white text-[#1B1B18]'
                                }`}
                            >
                                <span>Diskusi via WhatsApp</span>
                                <svg
                                    className={`h-3.5 w-3.5 ${
                                        isCompactRightCard
                                            ? 'text-white'
                                            : 'text-[#1B1B18]'
                                    }`}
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
                        )}
                    </div>

                    {/* Batalkan pesanan (khusus status Dibuat dan Diterima) */}
                    {canCancel && (
                        <div className="mt-6 rounded-2xl bg-[#FDF2F5] p-6">
                            <h3 className="text-base font-bold text-[#1B1B18]">
                                Batalkan pesanan jika berubah pikiran
                            </h3>
                            <button
                                type="button"
                                onClick={() => setIsCancelModalOpen(true)}
                                className="mt-4 w-full cursor-pointer rounded-xl bg-[#383734] px-4 py-3.5 text-left text-xs font-semibold text-white transition hover:bg-[#1B1B18]"
                            >
                                Batalkan pesanan
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal Konfirmasi Pembatalan Pesanan */}
            {isCancelModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
                    <div className="w-full max-w-md rounded-2xl border border-[#F3E8EC] bg-white p-6 shadow-xl">
                        <p className="text-[11px] font-bold tracking-wider text-[#E11D48] uppercase">
                            KONFIRMASI PEMBATALAN
                        </p>
                        <h3 className="mt-1.5 text-lg font-bold text-[#1B1B18]">
                            Batalkan pesanan #{order.orderNumber}?
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-[#706F6C]">
                            Pesanan yang sudah dibatalkan akan dihentikan dan
                            tidak dapat dilanjutkan kembali. Apakah kamu yakin
                            ingin membatalkan pesanan ini?
                        </p>

                        <div className="mt-6 flex items-center justify-end gap-2.5">
                            <button
                                type="button"
                                disabled={isCancelling}
                                onClick={() => setIsCancelModalOpen(false)}
                                className="cursor-pointer rounded-xl border border-[#F3E8EC] bg-white px-4 py-2.5 text-xs font-semibold text-[#1B1B18] transition hover:bg-[#FFF9FA] disabled:opacity-50"
                            >
                                Kembali
                            </button>
                            <button
                                type="button"
                                disabled={isCancelling}
                                onClick={handleConfirmCancel}
                                className="cursor-pointer rounded-xl bg-[#E11D48] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#BE123C] disabled:opacity-50"
                            >
                                {isCancelling
                                    ? 'Membatalkan...'
                                    : 'Ya, Batalkan Pesanan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

function OrderItemsDesktop({
    order,
    compact = false,
}: {
    order: TrackedOrder;
    compact?: boolean;
}) {
    if (order.items.length === 0) return null;
    return (
        <>
            {order.items.map((item) => {
                const subtitleParts: string[] = [];
                if (item.jumlah > 1) subtitleParts.push(`×${item.jumlah}`);
                if (item.catatanItem) subtitleParts.push(item.catatanItem);
                if (item.customKarakter?.catatan)
                    subtitleParts.push(item.customKarakter.catatan);
                if (item.additionalItems.length > 0) {
                    subtitleParts.push(
                        item.additionalItems
                            .map(
                                (a) =>
                                    `${a.namaItem}${
                                        a.jumlah > 1 ? ` ×${a.jumlah}` : ''
                                    }`,
                            )
                            .join(', '),
                    );
                }

                return (
                    <div
                        key={item.itemId}
                        className={`mt-4 flex ${
                            compact ? 'items-center' : 'items-start'
                        } gap-3.5 border-b border-[#F5DCE3] pb-5 first:mt-4`}
                    >
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
                            <img
                                src={item.imageUrl}
                                alt={item.namaMenu}
                                className="h-full w-full object-cover"
                            />
                        </div>
                        <div className="flex-1">
                            <p className="text-sm font-bold text-[#1B1B18]">
                                {item.namaMenu}
                            </p>
                            {compact ? (
                                subtitleParts.length > 0 && (
                                    <p className="mt-1 text-xs text-[#706F6C]">
                                        {subtitleParts.join(' · ')}
                                    </p>
                                )
                            ) : (
                                <>
                                    <p className="mt-0.5 text-xs text-[#706F6C]">
                                        {item.jumlah} ×{' '}
                                        {formatRupiah(item.hargaSatuan)}
                                    </p>
                                    {item.additionalItems.length > 0 && (
                                        <p className="mt-0.5 text-[11px] text-[#706F6C]">
                                            Additional:{' '}
                                            {item.additionalItems
                                                .map(
                                                    (a) =>
                                                        `${a.namaItem}${
                                                            a.jumlah > 1
                                                                ? ` ×${a.jumlah}`
                                                                : ''
                                                        }`,
                                                )
                                                .join(', ')}
                                        </p>
                                    )}
                                    {item.catatanItem && (
                                        <p className="mt-0.5 text-[11px] text-[#706F6C]">
                                            Catatan: {item.catatanItem}
                                        </p>
                                    )}
                                    {item.customKarakter?.catatan && (
                                        <p className="mt-0.5 text-[11px] text-[#706F6C]">
                                            Kustomisasi:{' '}
                                            {item.customKarakter.catatan}
                                        </p>
                                    )}
                                    {item.customKarakter?.fotoReferensiUrl && (
                                        <a
                                            href={
                                                item.customKarakter
                                                    .fotoReferensiUrl
                                            }
                                            target="_blank"
                                            rel="noreferrer"
                                            className="mt-1 inline-flex text-[11px] font-semibold text-[#E11D48] underline-offset-2 hover:underline"
                                        >
                                            Lihat foto custom
                                        </a>
                                    )}
                                    <p className="mt-1 text-right text-xs font-semibold text-[#1B1B18]">
                                        {formatRupiah(item.subtotal)}
                                    </p>
                                </>
                            )}
                        </div>
                    </div>
                );
            })}
        </>
    );
}

function OrderItemsMobile({ order }: { order: TrackedOrder }) {
    if (order.items.length === 0) return null;
    return (
        <div className="mt-5 space-y-6 border-b border-[#F5DCE3] pb-6">
            {order.items.map((item) => (
                <div key={item.itemId} className="flex items-start gap-3.5">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
                        <img
                            src={item.imageUrl}
                            alt={item.namaMenu}
                            className="h-full w-full object-cover"
                        />
                    </div>
                    <div className="flex-1">
                        <p className="text-sm font-bold text-[#1B1B18]">
                            {item.namaMenu}
                        </p>
                        {item.additionalItems.length > 0 && (
                            <p className="mt-0.5 text-[11px] leading-snug text-[#706F6C]">
                                {item.additionalItems
                                    .map((a) => a.namaItem)
                                    .join(', ')}{' '}
                                ·
                            </p>
                        )}
                        {item.catatanItem && (
                            <p className="mt-0.5 text-[11px] text-[#706F6C]">
                                Catatan: {item.catatanItem}
                            </p>
                        )}
                        {item.customKarakter?.fotoReferensiUrl && (
                            <a
                                href={item.customKarakter.fotoReferensiUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-1 inline-flex text-[11px] font-semibold text-[#E11D48] underline-offset-2 hover:underline"
                            >
                                Lihat foto custom
                            </a>
                        )}
                        <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="text-[#706F6C]">Harga / kue</span>
                            <span className="font-semibold text-[#1B1B18]">
                                {formatRupiah(item.hargaSatuan)}
                            </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-xs">
                            <span className="text-[#706F6C]">
                                Jumlah{' '}
                                <strong className="ml-2 text-[#1B1B18]">
                                    {item.jumlah}
                                </strong>
                            </span>
                            <span className="text-[#706F6C]">
                                Subtotal{' '}
                                <strong className="ml-1 text-sm text-[#1B1B18]">
                                    {formatRupiah(item.subtotal)}
                                </strong>
                            </span>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
