// src/pages/Pemesanan.tsx
import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, Info } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { OrderConfirmationModal } from '@/components/popups/OrderConfirmationModal';
import { OrderSummaryCard } from '@/components/ecommerce/OrderSummaryCard';
import { dummyCart, dummyStore, formatRupiah } from '@/data/dummy';
import type { CartItem, CartAdditional } from '@/types';

type DeliveryOption = 'delivery' | 'pickup';

interface OrderFormState {
    customerName: string;
    customerPhone: string;
    deliveryType: DeliveryOption;
    deliveryAddress: string;
    scheduledDate: string;
    scheduledTimeSlot: string;
}

interface OrderFormErrors {
    customerName?: string;
    customerPhone?: string;
    deliveryAddress?: string;
    scheduledDate?: string;
    scheduledTimeSlot?: string;
}

interface OrderItemPayload {
    menu_id: number;
    jumlah: number;
    catatan_item?: string | null;
    additional_items: Array<{
        additional_id: number;
        jumlah: number;
    }>;
}

interface CustomKarakterPayload {
    item_id: number;
    foto_referensi_path?: string | null;
    catatan?: string | null;
}

interface OrderSubmitPayload {
    nama_pembeli: string;
    kontak_pembeli: string;
    metode_pengambilan: DeliveryOption;
    alamat_pengiriman?: string | null;
    tanggal_pelaksanaan: string;
    items: OrderItemPayload[];
    custom_karakter?: CustomKarakterPayload[];
}

interface PemesananProps {
    cartItems?: CartItem[];
}

const TIME_SLOTS = [
    '10.00â€“12.00',
    '12.00â€“14.00',
    '14.00â€“16.00',
    '16.00â€“18.00',
    '18.00â€“20.00',
];

const FORM_ID = 'form-pemesanan-pacotta';

export default function Pemesanan({ cartItems }: PemesananProps) {
    const page = usePage<{
        cartItems?: CartItem[];
    }>();

    const [storedItems, setStoredItems] = useState<CartItem[] | null>(null);

    // Muat cart items dari sessionStorage (dikirim dari keranjang saat checkout)
    useEffect(() => {
        const stored = sessionStorage.getItem('pacotta_checkout_cart');
        if (stored && !page.props.cartItems && !cartItems) {
            try {
                const parsed = JSON.parse(stored) as CartItem[];
                if (Array.isArray(parsed) && parsed.length > 0) {
                    setStoredItems(parsed);
                    sessionStorage.removeItem('pacotta_checkout_cart');
                }
            } catch {
                // Abaikan jika parse gagal
            }
        }
    }, []);

    // Prioritas: items dari keranjang (sessionStorage/prop) > dummy fallback
    const items: CartItem[] =
        storedItems ?? page.props.cartItems ?? cartItems ?? dummyCart.items;

    const totalCartCount = useMemo(
        () =>
            items.reduce(
                (sum: number, item: CartItem) => sum + item.quantity,
                0,
            ),
        [items],
    );

    const [form, setForm] = useState<OrderFormState>({
        customerName: '',
        customerPhone: '',
        deliveryType: 'delivery',
        deliveryAddress: '',
        scheduledDate: '',
        scheduledTimeSlot: TIME_SLOTS[0],
    });

    const [errors, setErrors] = useState<OrderFormErrors>({});
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

    const updateField = <K extends keyof OrderFormState>(
        field: K,
        value: OrderFormState[K],
    ) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        if (errors[field as keyof OrderFormErrors]) {
            setErrors((prev) => ({ ...prev, [field]: undefined }));
        }
    };

    const validate = (): boolean => {
        const nextErrors: OrderFormErrors = {};

        if (!form.customerName.trim()) {
            nextErrors.customerName = 'Nama lengkap wajib diisi.';
        }

        const cleanedPhone = form.customerPhone.replace(/\D/g, '');
        if (!cleanedPhone) {
            nextErrors.customerPhone = 'Nomor WhatsApp wajib diisi.';
        } else if (cleanedPhone.length < 9) {
            nextErrors.customerPhone = 'Nomor WhatsApp tidak valid.';
        }

        if (form.deliveryType === 'delivery' && !form.deliveryAddress.trim()) {
            nextErrors.deliveryAddress = 'Alamat pengiriman wajib diisi.';
        }

        if (!form.scheduledDate) {
            nextErrors.scheduledDate =
                form.deliveryType === 'delivery'
                    ? 'Tanggal pengiriman wajib diisi.'
                    : 'Tanggal diambil wajib diisi.';
        }

        if (!form.scheduledTimeSlot) {
            nextErrors.scheduledTimeSlot = 'Slot jam wajib dipilih.';
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    const buildOrderPayload = (): OrderSubmitPayload => {
        const itemsPayload: OrderItemPayload[] = items.map(
            (item: CartItem, _index: number) => {
                const additionalItems = (item.additional ?? []).map(
                    (additional: CartAdditional) => ({
                        additional_id: parseInt(additional.id, 10) || 0,
                        jumlah: 1,
                    }),
                );

                return {
                    menu_id: parseInt(item.productId, 10),
                    jumlah: item.quantity,
                    catatan_item: item.notes ?? null,
                    additional_items: additionalItems,
                };
            },
        );

        const customKarakterPayload: CustomKarakterPayload[] = items
            .map((item: CartItem, _index: number) => ({
                item_id: _index + 1, // Placeholder; actual item_id assigned by backend
                foto_referensi_path: null,
                catatan: item.notes ?? null,
            }))
            .filter((c: CustomKarakterPayload) => c.catatan);

        return {
            nama_pembeli: form.customerName.trim(),
            kontak_pembeli: form.customerPhone.trim(),
            metode_pengambilan: form.deliveryType,
            alamat_pengiriman:
                form.deliveryType === 'delivery'
                    ? form.deliveryAddress.trim() || null
                    : null,
            tanggal_pelaksanaan: form.scheduledDate,
            items: itemsPayload,
            custom_karakter:
                customKarakterPayload.length > 0
                    ? customKarakterPayload
                    : undefined,
        };
    };

    const handleSubmit = async (
        e: React.FormEvent<HTMLFormElement>,
    ): Promise<void> => {
        e.preventDefault();
        setSubmitError(null);

        if (items.length === 0) return;

        if (!validate()) return;

        setIsSubmitting(true);

        try {
            const payload = buildOrderPayload();

            await router.post(
                '/pemesanan',
                payload as unknown as Record<
                    string,
                    string | number | boolean | null
                >,
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        setIsSubmitting(false);
                        // Redirect handled by backend redirect to /lacak-pesanan
                    },
                    onError: (errors) => {
                        setIsSubmitting(false);

                        // Map backend validation errors ke form fields
                        if (errors.nama_pembeli) {
                            setErrors((prev) => ({
                                ...prev,
                                customerName: errors.nama_pembeli[0],
                            }));
                        }
                        if (errors.kontak_pembeli) {
                            setErrors((prev) => ({
                                ...prev,
                                customerPhone: errors.kontak_pembeli[0],
                            }));
                        }
                        if (errors.alamat_pengiriman) {
                            setErrors((prev) => ({
                                ...prev,
                                deliveryAddress: errors.alamat_pengiriman[0],
                            }));
                        }
                        if (errors.tanggal_pelaksanaan) {
                            setErrors((prev) => ({
                                ...prev,
                                scheduledDate: errors.tanggal_pelaksanaan[0],
                            }));
                        }

                        setSubmitError(
                            'Gagal membuat pesanan. Silakan periksa kembali isian formulir.',
                        );
                    },
                },
            );
        } catch (error) {
            setIsSubmitting(false);
            setSubmitError('Gagal membuat pesanan. Silakan coba lagi.');
            console.error('Order submission error:', error);
        }
    };

    const formattedSchedule = useMemo(() => {
        if (!form.scheduledDate) return '-';
        const dateObj = new Date(`${form.scheduledDate}T00:00:00`);
        const dateText = Number.isNaN(dateObj.getTime())
            ? form.scheduledDate
            : new Intl.DateTimeFormat('id-ID', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
              }).format(dateObj);
        return `${dateText} Â· ${form.scheduledTimeSlot}`;
    }, [form.scheduledDate, form.scheduledTimeSlot]);

    const whatsappUrl = useMemo(() => {
        const normalizedStorePhone = dummyStore.phone
            .replace(/\D/g, '')
            .replace(/^0/, '62');

        const itemLines = items
            .map((item, idx) => {
                const additionalText =
                    item.additional.length > 0
                        ? ` (${item.additional.map((a) => a.label).join(', ')})`
                        : '';
                const perCake =
                    item.product.price +
                    item.additional.reduce((s, a) => s + a.price, 0);
                return `${idx + 1}. ${item.product.name}${additionalText} x${item.quantity} — ${formatRupiah(perCake * item.quantity)}`;
            })
            .join('\n');

        const methodLabel =
            form.deliveryType === 'delivery'
                ? `Delivery (${form.deliveryAddress})`
                : 'Pick-up di dapur pacotta';

        const scheduleLabel =
            form.deliveryType === 'delivery'
                ? 'Tanggal pengiriman'
                : 'Tanggal diambil';

        const message = [
            'Halo admin pacotta, saya ingin mengonfirmasi kustomisasi pesanan:',
            '',
            `Nama: ${form.customerName}`,
            `No. WA: ${form.customerPhone}`,
            `Penerimaan: ${methodLabel}`,
            `${scheduleLabel}: ${formattedSchedule}`,
            '',
            'Daftar Kue:',
            itemLines,
        ].join('\n');

        return `https://wa.me/${normalizedStorePhone}?text=${encodeURIComponent(message)}`;
    }, [form, items, formattedSchedule]);

    const dateLabel =
        form.deliveryType === 'delivery'
            ? 'Tanggal pengiriman'
            : 'Tanggal diambil';

    return (
        <AppLayout
            cartItemCount={totalCartCount}
            mobileBackHref="/keranjang"
            hideFooter
        >
            <Head title="Form Pemesanan â€” pacotta" />

            <div className="mx-auto max-w-[1280px] px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:py-8">
                {/* Back Link (Desktop) */}
                <Link
                    href="/keranjang"
                    className="mb-4 hidden items-center gap-1.5 text-xs font-medium text-[#7A7275] transition-colors hover:text-[#D91B5C] md:inline-flex"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Kembali ke keranjang</span>
                </Link>

                {/* Eyebrow (Mobile) */}
                <p className="mb-2 text-[10px] font-bold tracking-[0.12em] text-[#D91B5C] uppercase md:hidden">
                    DETAIL PEMESANAN
                </p>

                {/* Page Header */}
                <header className="mb-7 lg:mb-8">
                    <h1 className="text-[36px] leading-[1.12] font-normal tracking-tight text-[#1E1E1E] sm:text-[42px]">
                        <span className="md:hidden">
                            Menuju momen
                            <br />
                            manismu.
                        </span>
                        <span className="hidden md:inline">
                            Selangkah menuju
                            <br />
                            momen manismu.
                        </span>
                    </h1>
                    <p className="mt-3 text-sm text-[#7A7275]">
                        <span className="md:hidden">
                            Lengkapi detail. Bayar setelah pesanan ditinjau
                            admin.
                        </span>
                        <span className="hidden md:inline">
                            Lengkapi detailnya. Kami akan meninjau pesanan
                            sebelum kamu membayar.
                        </span>
                    </p>
                </header>

                {/* Main 2-Column Layout */}
                <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
                    {/* Kolom Kiri: Form Pemesanan */}
                    <form
                        id={FORM_ID}
                        onSubmit={handleSubmit}
                        noValidate
                        className="min-w-0 flex-1 lg:rounded-3xl lg:border lg:border-[#F9E3EB] lg:bg-white lg:p-8"
                    >
                        {/* Section 01: Biodata pemesan */}
                        <section>
                            <div className="mb-5 flex items-baseline gap-2.5">
                                <span className="text-base font-semibold text-[#1E1E1E] lg:text-xs lg:font-bold lg:text-[#D91B5C]">
                                    01
                                </span>
                                <h2 className="text-lg font-medium text-[#1E1E1E]">
                                    Biodata pemesan
                                </h2>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="customer-name"
                                        className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                                    >
                                        Nama lengkap{' '}
                                        <span className="text-[#D91B5C]">
                                            *
                                        </span>
                                    </label>
                                    <input
                                        id="customer-name"
                                        type="text"
                                        autoComplete="name"
                                        placeholder="Aulia Putri"
                                        value={form.customerName}
                                        onChange={(e) =>
                                            updateField(
                                                'customerName',
                                                e.target.value,
                                            )
                                        }
                                        className={`w-full rounded-2xl border bg-white px-4 py-3 text-sm text-[#1E1E1E] placeholder:text-[#A39B9E] focus:outline-none ${
                                            errors.customerName
                                                ? 'border-[#D91B5C] ring-2 ring-[#D91B5C]/15'
                                                : 'border-[#F7E5EC] focus:border-[#D91B5C]'
                                        }`}
                                    />
                                    {errors.customerName && (
                                        <p className="mt-1.5 text-[11px] text-[#D91B5C]">
                                            {errors.customerName}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="customer-phone"
                                        className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                                    >
                                        Nomor WhatsApp{' '}
                                        <span className="text-[#D91B5C]">
                                            *
                                        </span>
                                    </label>
                                    <input
                                        id="customer-phone"
                                        type="tel"
                                        autoComplete="tel"
                                        placeholder="0812 3456 7890"
                                        value={form.customerPhone}
                                        onChange={(e) =>
                                            updateField(
                                                'customerPhone',
                                                e.target.value,
                                            )
                                        }
                                        className={`w-full rounded-2xl border bg-white px-4 py-3 text-sm text-[#1E1E1E] placeholder:text-[#A39B9E] focus:outline-none ${
                                            errors.customerPhone
                                                ? 'border-[#D91B5C] ring-2 ring-[#D91B5C]/15'
                                                : 'border-[#F7E5EC] focus:border-[#D91B5C]'
                                        }`}
                                    />
                                    {errors.customerPhone && (
                                        <p className="mt-1.5 text-[11px] text-[#D91B5C]">
                                            {errors.customerPhone}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <p className="mt-3 text-[11px] text-[#8A8A8E]">
                                <span className="md:hidden">
                                    Nomor aktif untuk diskusi dengan admin.
                                </span>
                                <span className="hidden md:inline">
                                    Pastikan nomor aktif untuk diskusi dengan
                                    admin.
                                </span>
                            </p>
                        </section>

                        <hr className="my-7 border-[#FAF0F3]" />

                        {/* Section 02: Cara menerima pesanan */}
                        <section>
                            <div className="mb-5 flex items-baseline gap-2.5">
                                <span className="text-base font-semibold text-[#1E1E1E] lg:text-xs lg:font-bold lg:text-[#D91B5C]">
                                    02
                                </span>
                                <h2 className="text-lg font-medium text-[#1E1E1E]">
                                    <span className="md:hidden">
                                        Cara menerima
                                    </span>
                                    <span className="hidden md:inline">
                                        Cara menerima pesanan
                                    </span>
                                </h2>
                            </div>

                            {/* Segmented Radio Tabs: Delivery / Pick-up */}
                            <div
                                role="radiogroup"
                                aria-label="Cara menerima pesanan"
                                className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#FDF2F5] p-1.5"
                            >
                                {(
                                    [
                                        {
                                            value: 'delivery',
                                            label: 'Delivery',
                                        },
                                        { value: 'pickup', label: 'Pick-up' },
                                    ] as const
                                ).map((option) => {
                                    const active =
                                        form.deliveryType === option.value;
                                    return (
                                        <button
                                            key={option.value}
                                            type="button"
                                            role="radio"
                                            aria-checked={active}
                                            onClick={() =>
                                                updateField(
                                                    'deliveryType',
                                                    option.value,
                                                )
                                            }
                                            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition-all ${
                                                active
                                                    ? 'bg-white text-[#D91B5C] shadow-[0_2px_8px_rgba(217,27,92,0.08)]'
                                                    : 'text-[#7A7275] hover:text-[#1E1E1E]'
                                            }`}
                                        >
                                            <span
                                                className={`h-2.5 w-2.5 rounded-full transition-colors ${
                                                    active
                                                        ? 'bg-[#D91B5C]'
                                                        : 'border border-[#B3A7AB] bg-transparent'
                                                }`}
                                            />
                                            <span>{option.label}</span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Alamat Pengiriman (khusus Delivery) */}
                            {form.deliveryType === 'delivery' && (
                                <div className="mt-5">
                                    <label
                                        htmlFor="delivery-address"
                                        className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                                    >
                                        Alamat pengiriman{' '}
                                        <span className="text-[#D91B5C]">
                                            *
                                        </span>
                                    </label>
                                    <textarea
                                        id="delivery-address"
                                        rows={3}
                                        placeholder="Jl. Ketintang Baru No. 18, Surabaya"
                                        value={form.deliveryAddress}
                                        onChange={(e) =>
                                            updateField(
                                                'deliveryAddress',
                                                e.target.value,
                                            )
                                        }
                                        className={`w-full resize-none rounded-2xl border bg-white px-4 py-3 text-sm leading-relaxed text-[#1E1E1E] placeholder:text-[#A39B9E] focus:outline-none ${
                                            errors.deliveryAddress
                                                ? 'border-[#D91B5C] ring-2 ring-[#D91B5C]/15'
                                                : 'border-[#F7E5EC] focus:border-[#D91B5C]'
                                        }`}
                                    />
                                    {errors.deliveryAddress && (
                                        <p className="mt-1.5 text-[11px] text-[#D91B5C]">
                                            {errors.deliveryAddress}
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Info Banner */}
                            <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-[#FDF2F5] px-4 py-3 text-xs font-medium text-[#D91B5C]">
                                <Info className="h-4 w-4 shrink-0" />
                                <span>
                                    {form.deliveryType === 'delivery'
                                        ? 'Ongkir dihitung manual via Shopee Instan'
                                        : 'Pesanan diambil langsung di dapur pacotta sesuai jadwal'}
                                </span>
                            </div>

                            {/* Tanggal & Slot Waktu (Label konsisten Desktop & Mobile) */}
                            <div className="mt-5">
                                <label
                                    htmlFor="scheduled-date"
                                    className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                                >
                                    {dateLabel}{' '}
                                    <span className="text-[#D91B5C]">*</span>
                                </label>

                                <div
                                    className={`flex flex-col divide-y divide-[#F7E5EC] overflow-hidden rounded-2xl border bg-white sm:flex-row sm:items-center sm:divide-x sm:divide-y-0 ${
                                        errors.scheduledDate ||
                                        errors.scheduledTimeSlot
                                            ? 'border-[#D91B5C] ring-2 ring-[#D91B5C]/15'
                                            : 'border-[#F7E5EC] focus-within:border-[#D91B5C]'
                                    }`}
                                >
                                    <input
                                        id="scheduled-date"
                                        type="date"
                                        value={form.scheduledDate}
                                        onChange={(e) =>
                                            updateField(
                                                'scheduledDate',
                                                e.target.value,
                                            )
                                        }
                                        className="flex-1 bg-transparent px-4 py-3 text-sm text-[#1E1E1E] focus:outline-none"
                                    />

                                    <select
                                        aria-label="Pilih jam"
                                        value={form.scheduledTimeSlot}
                                        onChange={(e) =>
                                            updateField(
                                                'scheduledTimeSlot',
                                                e.target.value,
                                            )
                                        }
                                        className="bg-transparent px-4 py-3 text-sm text-[#1E1E1E] focus:outline-none sm:w-44"
                                    >
                                        {TIME_SLOTS.map((slot) => (
                                            <option key={slot} value={slot}>
                                                {slot}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {(errors.scheduledDate ||
                                    errors.scheduledTimeSlot) && (
                                    <p className="mt-1.5 text-[11px] text-[#D91B5C]">
                                        {errors.scheduledDate ||
                                            errors.scheduledTimeSlot}
                                    </p>
                                )}
                            </div>
                        </section>
                    </form>

                    {submitError && (
                        <div className="mt-4 rounded-2xl border border-[#D91B5C] bg-[#FDF2F5] px-4 py-3 text-sm text-[#D91B5C]">
                            {submitError}
                        </div>
                    )}

                    {/* Kolom Kanan: Ringkasan Pesanan + Scrollable Cart Items */}
                    <aside className="w-full shrink-0 lg:w-[360px] xl:w-[390px]">
                        <OrderSummaryCard
                            items={items}
                            deliveryType={form.deliveryType}
                            formId={FORM_ID}
                            isSubmitting={isSubmitting}
                        />
                    </aside>
                </div>

                {/* Footnote Bawah (Desktop) */}
                <p className="mt-8 hidden text-xs text-[#8A8A8E] lg:block">
                    Dengan melanjutkan, pesanan dikirim untuk ditinjau admin.
                    Pembayaran belum diperlukan.
                </p>
            </div>

            {/* Modal Konfirmasi Setelah Submit */}
            <OrderConfirmationModal
                isOpen={isConfirmModalOpen}
                whatsappUrl={whatsappUrl}
                onClose={() => setIsConfirmModalOpen(false)}
                onGoToTracking={() => {
                    setIsConfirmModalOpen(false);
                    router.visit('/lacak-pesanan');
                }}
            />
        </AppLayout>
    );
}
