import { Head, router } from "@inertiajs/react";
import React from "react";
import { OrderTimeline } from "@/components/ecommerce/OrderTimeline";
import { AppLayout } from "@/components/layout/AppLayout";
import { formatRupiah } from "@/lib/format";
import type { OrderStatus, TrackedOrder } from "@/types";

interface LacakPesananProps {
    /** Fase 5: pesanan milik `auth.user`, diurutkan terbaru lebih dulu. */
    orders: TrackedOrder[];
    /** `nomor_pesanan` yang ditandai (mis. pesanan baru dibuat). */
    highlightNomorPesanan?: string | null;
    /** Opsional: handler kustom saat pembatalan pesanan dikonfirmasi. */
    onCancelOrder?: (order: TrackedOrder) => void;
}

type StatusPanel = "diproses" | "dikirim" | "diambil" | "selesai" | "lainnya";

function formatDate(value: string | null | undefined): string {
    if (!value) return "-";
    const date = new Date(value.includes("T") ? value : `${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}

function statusPanel(status: string): StatusPanel {
    const s = status.toLowerCase();
    if (s === "dikirim") return "dikirim";
    if (s === "diambil") return "diambil";
    if (s === "selesai") return "selesai";
    if (s === "ditolak" || s === "dibatalkan") return "lainnya";
    // Dibuat / Diterima / Diproses / lainnya -> panel "diproses".
    return "diproses";
}

function deliveryLabel(order: TrackedOrder): string {
    return order.metodePengambilan === "delivery" ? "DELIVERY" : "PICK UP";
}

export default function LacakPesanan({
    orders,
    highlightNomorPesanan = null,
    onCancelOrder,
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
            (o) => o.status.toLowerCase() === "diproses",
        );
        return diproses ?? orderList[0];
    }, [orderList, highlightNomorPesanan]);

    const [searchOrder, setSearchOrder] = React.useState("");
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
        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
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
            alert("Pesanan tidak ditemukan. Periksa kembali nomor pesanan.");
        }
    };

    const handleSelectOrder = (order: TrackedOrder) => {
        setSelectedOrder(order);
        setIsDropdownOpen(false);
    };

    return (
        <AppLayout>
            <Head title="Lacak Pesanan" />

            <div className="mx-auto max-w-5xl px-4 py-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <p className="text-[11px] font-bold tracking-wider text-[#E11D48] uppercase">
                            DARI DAPUR KAMI, UNTUKMU
                        </p>
                        {selectedOrder && (
                            <>
                                <p className="mt-1 text-xs font-medium text-[#E11D48] sm:hidden">
                                    #{selectedOrder.orderNumber} / Dibuat{" "}
                                    {formatDate(selectedOrder.createdAt)}
                                </p>
                                <p className="mt-1.5 hidden text-xs text-[#706F6C] sm:block">
                                    #{selectedOrder.orderNumber} / Dibuat{" "}
                                    {formatDate(selectedOrder.createdAt)}
                                </p>
                            </>
                        )}
                        <h1 className="mt-1 text-4xl leading-tight font-bold text-[#1B1B18] sm:text-4xl">
                            Ikuti perjalanan manisnya.
                        </h1>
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
                                                        ? "bg-[#FDF2F5]"
                                                        : "hover:bg-[#FFF5F7]"
                                                } ${
                                                    isHighlighted
                                                        ? "ring-1 ring-[#E11D48] ring-inset"
                                                        : ""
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
                    />
                )}
            </div>
        </AppLayout>
    );
}

function TrackedOrderDetail({
    order,
    onCancelOrder,
}: {
    order: TrackedOrder;
    onCancelOrder?: (order: TrackedOrder) => void;
}) {
    const panel = statusPanel(order.status);
    const methodLabel = deliveryLabel(order);

    const normalizedStatus = order.status.toLowerCase();
    const canCancel =
        normalizedStatus === "dibuat" || normalizedStatus === "diterima";

    const [isCancelModalOpen, setIsCancelModalOpen] = React.useState(false);
    const [isCancelling, setIsCancelling] = React.useState(false);

    const handleConfirmCancel = () => {
        if (onCancelOrder) {
            onCancelOrder(order);
            setIsCancelModalOpen(false);
            return;
        }

        setIsCancelling(true);
        router.post(
            `/pesanan/${encodeURIComponent(order.orderNumber)}/batalkan`,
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

    return (
        <>
            <OrderTimeline currentStatus={order.status as OrderStatus} />

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                {panel === "dikirim" ? (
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
                ) : panel === "diambil" ? (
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
                ) : panel === "selesai" ? (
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
                ) : panel === "lainnya" ? (
                    <div className="flex flex-col justify-between lg:col-span-7 lg:rounded-2xl lg:border lg:border-[#F3E8EC] lg:bg-white lg:p-8">
                        <div className="rounded-2xl bg-[#FDF2F5] p-6 lg:rounded-none lg:bg-transparent lg:p-0">
                            <h2 className="text-xl font-bold text-[#1B1B18] lg:text-lg">
                                {order.status}
                            </h2>
                            <p className="mt-1 text-xs text-[#706F6C]">
                                Status pesananmu: {order.status}
                            </p>
                        </div>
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

                            <OrderItemsDesktop order={order} />

                            <div className="mt-5 space-y-1.5">
                                <p className="text-[10px] font-bold tracking-wider text-[#E11D48] uppercase">
                                    {methodLabel} •{" "}
                                    {formatDate(
                                        order.tanggalPelaksanaan,
                                    ).toUpperCase()}
                                </p>
                                <p className="text-xs font-semibold text-[#1B1B18]">
                                    {order.customerName} • {order.customerPhone}
                                </p>
                                {order.metodePengambilan === "delivery" && (
                                    <p className="text-xs leading-relaxed text-[#706F6C]">
                                        {order.deliveryAddress ??
                                            "Alamat belum diisi"}
                                    </p>
                                )}
                            </div>

                            <div className="mt-5 flex items-center justify-between text-xs">
                                <span className="text-[#706F6C]">Total</span>
                                <span className="font-semibold text-[#1B1B18]">
                                    {formatRupiah(order.total)}
                                </span>
                            </div>

                            <div className="mt-6 space-y-2.5">
                                {order.status === "Dikirim" && (
                                    <a
                                        href="#lacak-pengiriman"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex w-full items-center justify-between rounded-xl bg-[#E11D48] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#BE123C]"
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
                                {order.customerPhone && (
                                    <a
                                        href={`https://wa.me/${order.customerPhone.replace(/\D/g, "").replace(/^0/, "62")}`}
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
                                    {methodLabel} •{" "}
                                    {formatDate(
                                        order.tanggalPelaksanaan,
                                    ).toUpperCase()}
                                </p>
                                <p className="text-xs leading-relaxed text-[#706F6C]">
                                    {order.customerName}
                                    <br />
                                    {order.metodePengambilan === "delivery"
                                        ? (order.deliveryAddress ??
                                          "Alamat belum diisi")
                                        : "Ambil di toko"}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Mobile actions */}
                    <div className="mt-4 space-y-2.5 lg:hidden">
                        {order.status === "Dikirim" && (
                            <a
                                href="#lacak-pengiriman"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex w-full items-center justify-between rounded-2xl bg-[#E11D48] px-5 py-4 text-xs font-semibold text-white transition hover:bg-[#BE123C]"
                            >
                                <span>Lacak Pengiriman Kue mu disini</span>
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
                        {order.customerPhone && (
                            <a
                                href={`https://wa.me/${order.customerPhone.replace(/\D/g, "").replace(/^0/, "62")}`}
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
                                    ? "Membatalkan..."
                                    : "Ya, Batalkan Pesanan"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

function OrderItemsDesktop({ order }: { order: TrackedOrder }) {
    if (order.items.length === 0) return null;
    return (
        <>
            {order.items.map((item) => (
                <div
                    key={item.itemId}
                    className="mt-4 flex items-start gap-3.5 border-b border-[#F5DCE3] pb-5 first:mt-4"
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
                        <p className="mt-0.5 text-xs text-[#706F6C]">
                            {item.jumlah} × {formatRupiah(item.hargaSatuan)}
                        </p>
                        {item.additionalItems.length > 0 && (
                            <p className="mt-0.5 text-[11px] text-[#706F6C]">
                                Additional:{" "}
                                {item.additionalItems
                                    .map(
                                        (a) =>
                                            `${a.namaItem}${
                                                a.jumlah > 1
                                                    ? ` ×${a.jumlah}`
                                                    : ""
                                            }`,
                                    )
                                    .join(", ")}
                            </p>
                        )}
                        {item.catatanItem && (
                            <p className="mt-0.5 text-[11px] text-[#706F6C]">
                                Catatan: {item.catatanItem}
                            </p>
                        )}
                        {item.customKarakter?.catatan && (
                            <p className="mt-0.5 text-[11px] text-[#706F6C]">
                                Kustomisasi: {item.customKarakter.catatan}
                            </p>
                        )}
                        <p className="mt-1 text-right text-xs font-semibold text-[#1B1B18]">
                            {formatRupiah(item.subtotal)}
                        </p>
                    </div>
                </div>
            ))}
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
                                    .join(", ")}{" "}
                                ·
                            </p>
                        )}
                        {item.catatanItem && (
                            <p className="mt-0.5 text-[11px] text-[#706F6C]">
                                Catatan: {item.catatanItem}
                            </p>
                        )}
                        <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="text-[#706F6C]">Harga / kue</span>
                            <span className="font-semibold text-[#1B1B18]">
                                {formatRupiah(item.hargaSatuan)}
                            </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-xs">
                            <span className="text-[#706F6C]">
                                Jumlah{" "}
                                <strong className="ml-2 text-[#1B1B18]">
                                    {item.jumlah}
                                </strong>
                            </span>
                            <span className="text-[#706F6C]">
                                Subtotal{" "}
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
