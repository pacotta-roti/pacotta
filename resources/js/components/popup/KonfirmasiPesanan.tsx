import React from "react";

export interface PopupOrderSummary {
    id: string;
    orderNumber: string;
    customerName: string;
    subtotal: number;
}

interface KonfirmasiPesananProps {
    isOpen: boolean;
    order: PopupOrderSummary | null;
    onClose: () => void;
    onConfirm: (payload: {
        orderId: string;
        shippingFee: number;
        customFee: number;
        totalBill: number;
    }) => void;
}

export function KonfirmasiPesanan({
    isOpen,
    order,
    onClose,
    onConfirm,
}: KonfirmasiPesananProps) {
    const [shippingInput, setShippingInput] = React.useState("20000");
    const [customInput, setCustomInput] = React.useState("20000");

    React.useEffect(() => {
        if (isOpen) {
            setShippingInput("0");
            setCustomInput("0");
        }
    }, [isOpen, order]);

    if (!isOpen || !order) return null;

    const parseNumeric = (raw: string) => {
        const digitsOnly = raw.replace(/\D/g, "");
        return digitsOnly ? Number(digitsOnly) : 0;
    };

    const formatRupiah = (amount: number) =>
        `Rp${amount.toLocaleString("id-ID")}`;

    const shippingFee = parseNumeric(shippingInput);
    const customFee = parseNumeric(customInput);
    const totalBill = order.subtotal + shippingFee + customFee;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onConfirm({
            orderId: order.id,
            shippingFee,
            customFee,
            totalBill,
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
            <div className="w-full max-w-[460px] rounded-3xl border border-[#F3E8EC] bg-white p-6 shadow-xl sm:p-8">
                <p className="text-[11px] font-bold tracking-wider text-[#E11D48] uppercase">
                    KONFIRMASI PESANAN
                </p>
                <h2 className="mt-1.5 text-2xl font-bold text-[#1B1B18] sm:text-[26px]">
                    Tentukan tagihan akhir
                </h2>
                <p className="mt-1 text-xs text-[#706F6C] sm:text-sm">
                    {order.orderNumber} · {order.customerName}
                </p>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    {/* Subtotal Pesanan */}
                    <div className="flex items-center justify-between rounded-2xl border border-[#F5DCE3] bg-[#FDF2F5] px-4 py-3.5 sm:px-5 sm:py-4">
                        <span className="text-xs text-[#706F6C] sm:text-sm">
                            Subtotal pesanan
                        </span>
                        <span className="text-base font-bold text-[#1B1B18] sm:text-lg">
                            {formatRupiah(order.subtotal)}
                        </span>
                    </div>

                    {/* Harga Ongkir */}
                    <div>
                        <label className="block text-xs font-bold text-[#1B1B18] sm:text-sm">
                            Harga ongkir *
                        </label>
                        <input
                            type="text"
                            inputMode="numeric"
                            value={formatRupiah(shippingFee)}
                            onChange={(e) => setShippingInput(e.target.value)}
                            className="mt-2 w-full rounded-2xl border border-[#F3E8EC] bg-white px-4 py-3 text-sm text-[#1B1B18] transition focus:border-[#E11D48] focus:outline-none"
                            required
                        />
                        <p className="mt-1.5 text-xs text-[#706F6C]">
                            Dihitung manual via Shopee Instan.
                        </p>
                    </div>

                    {/* Harga Custom */}
                    <div>
                        <label className="block text-xs font-bold text-[#1B1B18] sm:text-sm">
                            Harga custom *
                        </label>
                        <input
                            type="text"
                            inputMode="numeric"
                            value={formatRupiah(customFee)}
                            onChange={(e) => setCustomInput(e.target.value)}
                            className="mt-2 w-full rounded-2xl border border-[#F3E8EC] bg-white px-4 py-3 text-sm text-[#1B1B18] transition focus:border-[#E11D48] focus:outline-none"
                            required
                        />
                    </div>

                    {/* Total Tagihan Akhir */}
                    <div className="flex items-center justify-between rounded-2xl border border-[#F5DCE3] bg-[#FDF2F5] px-4 py-4 sm:px-5 sm:py-5">
                        <span className="text-xs font-bold text-[#1B1B18] sm:text-sm">
                            Total tagihan akhir
                        </span>
                        <span className="text-xl font-bold text-[#1B1B18] sm:text-2xl">
                            {formatRupiah(totalBill)}
                        </span>
                    </div>

                    <p className="text-xs leading-relaxed text-[#706F6C]">
                        Setelah konfirmasi, pesanan masuk ke Daftar pesanan
                        dengan status Menunggu pembayaran.
                    </p>

                    {/* Action Buttons */}
                    <div className="flex items-center justify-between gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-1/2 rounded-xl border border-[#F3E8EC] bg-white px-5 py-3 text-xs font-semibold text-[#E11D48] transition hover:bg-[#FDF2F5] sm:w-auto sm:min-w-[110px]"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            className="w-1/2 rounded-xl bg-[#E11D48] px-6 py-3 text-xs font-semibold text-white transition hover:bg-[#BE123C] sm:w-auto sm:min-w-[150px]"
                        >
                            Konfirmasi
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
