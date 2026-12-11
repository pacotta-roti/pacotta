// src/pages/Pemesanan.tsx
import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, Info } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { OrderConfirmationModal } from '@/components/popups/OrderConfirmationModal';
import { OrderSummaryCard } from '@/components/ecommerce/OrderSummaryCard';
import { formatRupiah } from '@/data/dummy';
import { getMinimumScheduledDate } from '@/lib/orderScheduling';
import { buildTrackingUrl } from '@/lib/orderTracking';
import { buildOrderWhatsAppUrl } from '@/lib/whatsapp';
import type { Auth, CartItem } from '@/types';

type DeliveryOption = 'delivery' | 'pick_up';

interface OrderFormState {
    recipientName: string;
    customerPhone: string;
    deliveryType: DeliveryOption;
    deliveryAddress: string;
    scheduledDate: string;
}

interface OrderFormErrors {
    recipientName?: string;
    customerPhone?: string;
    deliveryAddress?: string;
    scheduledDate?: string;
}

interface CustomKarakterPayload {
    item_id: number;
    foto_referensi_path?: string | null;
    catatan?: string | null;
}

interface OrderSubmitPayload {
    nama_pembeli?: string;
    kontak_pembeli?: string;
    metode_pengambilan: DeliveryOption;
    alamat_pengiriman?: string | null;
    tanggal_pelaksanaan: string;
    custom_karakter?: CustomKarakterPayload[];
}

const FORM_ID = 'form-pemesanan-pacotta';

function firstErrorMessage(value: unknown): string | undefined {
    if (Array.isArray(value)) {
        return typeof value[0] === 'string' ? value[0] : undefined;
    }

    return typeof value === 'string' ? value : undefined;
}

export default function Pemesanan() {
    const page = usePage<{
        auth: Auth;
        adminWhatsappNumber?: string;
        cartItems?: CartItem[];
        flash?: { nomor_pesanan?: string | null };
    }>();

    // Source checkout adalah keranjang DB; `PesananController@create`
    // hanya mengirim baris `selected` milik user yang login.
    const items: CartItem[] = page.props.cartItems ?? [];

    const totalCartCount = useMemo(
        () =>
            items.reduce(
                (sum: number, item: CartItem) => sum + item.quantity,
                0,
            ),
        [items],
    );

    const accountName = page.props.auth.user?.name ?? '';

    const [form, setForm] = useState<OrderFormState>({
        // Nama penerima opsional; backend fallback `user.name`.
        recipientName: '',
        // Nomor WhatsApp opsional; prefill registrasi, fallback backend `no_whatsapp`.
        customerPhone: page.props.auth.user?.no_whatsapp ?? '',
        deliveryType: 'delivery',
        deliveryAddress: '',
        scheduledDate: '',
    });

    const [errors, setErrors] = useState<OrderFormErrors>({});
    const [minScheduledDate, setMinScheduledDate] = useState(
        getMinimumScheduledDate,
    );
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [confirmationWhatsAppUrl, setConfirmationWhatsAppUrl] = useState('');
    const [nomorPesananBaru, setNomorPesananBaru] = useState<string | null>(
        null,
    );

    const formattedMinimumDate = useMemo(() => {
        const dateObj = new Date(`${minScheduledDate}T00:00:00`);

        return new Intl.DateTimeFormat('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        }).format(dateObj);
    }, [minScheduledDate]);

    const recipientLabel =
        form.deliveryType === 'delivery' ? 'Nama penerima' : 'Nama pemesan';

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

        // Nomor WhatsApp opsional; hanya validasi bila diisi.
        const cleanedPhone = form.customerPhone.replace(/\D/g, '');
        if (cleanedPhone.length > 0 && cleanedPhone.length < 9) {
            nextErrors.customerPhone = 'Nomor WhatsApp tidak valid.';
        }

        if (form.deliveryType === 'delivery' && !form.deliveryAddress.trim()) {
            nextErrors.deliveryAddress = 'Alamat pengiriman wajib diisi.';
        }

        const scheduledDate = form.scheduledDate.trim();
        const currentMinScheduledDate = getMinimumScheduledDate();
        setMinScheduledDate(currentMinScheduledDate);

        if (!scheduledDate) {
            nextErrors.scheduledDate =
                form.deliveryType === 'delivery'
                    ? 'Tanggal pengiriman wajib diisi.'
                    : 'Tanggal diambil wajib diisi.';
        } else if (scheduledDate < currentMinScheduledDate) {
            nextErrors.scheduledDate =
                'Tanggal yang dipilih tidak tersedia. Pilih tanggal minimal ' +
                currentMinScheduledDate +
                '.';
        }

        // Slot waktu dihilangkan.

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    const buildOrderPayload = (): OrderSubmitPayload => {
        // Custom karakter ditentukan oleh adanya referensi custom di keranjang,
        // bukan oleh catatan dapur. Catatan dapur sudah tersimpan sebagai
        // catatan_item, jadi jangan diduplikasi ke custom_karakter.catatan.
        const customKarakterPayload: CustomKarakterPayload[] = items
            .filter(
                (item: CartItem) =>
                    item.customReference != null || item.customDesign === true,
            )
            .map((item: CartItem) => ({
                item_id: Number(item.id),
            }));

        return {
            // Nama penerima opsional; kosong => backend fallback `user.name`.
            nama_pembeli: form.recipientName.trim() || undefined,
            // Nomor WhatsApp opsional; kosong => backend fallback `no_whatsapp`.
            kontak_pembeli: form.customerPhone.trim(),
            metode_pengambilan: form.deliveryType,
            alamat_pengiriman:
                form.deliveryType === 'delivery'
                    ? form.deliveryAddress.trim() || null
                    : null,
            tanggal_pelaksanaan: form.scheduledDate.trim(),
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

            router.post(
                '/pemesanan',
                payload as unknown as Record<
                    string,
                    string | number | boolean | null
                >,
                {
                    preserveScroll: true,
                    onSuccess: (responsePage) => {
                        setIsSubmitting(false);
                        // Cart item yang sudah masuk pesanan dihapus dari
                        // `items`; pertahankan snapshot daftar kue untuk WA.
                        const flash = (
                            responsePage.props as {
                                flash?: {
                                    nomor_pesanan?: string | null;
                                };
                            }
                        ).flash;
                        setNomorPesananBaru(flash?.nomor_pesanan ?? null);
                        setConfirmationWhatsAppUrl(whatsappUrl);
                        setIsConfirmModalOpen(true);
                    },
                    onError: (errors) => {
                        setIsSubmitting(false);

                        const recipientNameError = firstErrorMessage(
                            errors.nama_pembeli,
                        );
                        const customerPhoneError = firstErrorMessage(
                            errors.kontak_pembeli,
                        );
                        const deliveryAddressError = firstErrorMessage(
                            errors.alamat_pengiriman,
                        );
                        const scheduledDateError = firstErrorMessage(
                            errors.tanggal_pelaksanaan,
                        );
                        const itemsError = firstErrorMessage(errors.items);

                        setErrors((prev) => ({
                            ...prev,
                            recipientName: recipientNameError,
                            customerPhone: customerPhoneError,
                            deliveryAddress: deliveryAddressError,
                            scheduledDate: scheduledDateError,
                        }));

                        setSubmitError(
                            itemsError ??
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
        if (Number.isNaN(dateObj.getTime())) return form.scheduledDate;
        return new Intl.DateTimeFormat('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        }).format(dateObj);
    }, [form.scheduledDate]);

    const whatsappUrl = useMemo(() => {
        const adminWhatsappNumber = page.props.adminWhatsappNumber ?? '';

        const itemLines = items
            .map((item, idx) => {
                const additionalText =
                    item.additional.length > 0
                        ? ` (${item.additional.map((a) => a.label).join(', ')})`
                        : '';
                const perCake =
                    item.product.price +
                    item.additional.reduce((s, a) => s + a.price, 0);
                return `${idx + 1}. ${item.product.name}${additionalText} x${item.quantity} - ${formatRupiah(perCake * item.quantity)}`;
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
            `${recipientLabel}: ${form.recipientName}`,
            `No. WA: ${form.customerPhone}`,
            `Penerimaan: ${methodLabel}`,
            `${scheduleLabel}: ${formattedSchedule}`,
            '',
            'Daftar Kue:',
            itemLines,
        ].join('\n');

        return buildOrderWhatsAppUrl(adminWhatsappNumber, message);
    }, [form, items, formattedSchedule, page.props.adminWhatsappNumber]);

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
            <Head title="Form Pemesanan — pacotta" />

            <div className="mx-auto max-w-[1280px] px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:py-8">
                <Link
                    href="/keranjang"
                    className="mb-4 hidden items-center gap-1.5 text-xs font-medium text-[#7A7275] transition-colors hover:text-[#D91B5C] md:inline-flex"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Kembali ke keranjang</span>
                </Link>

                <p className="mb-2 text-[10px] font-bold tracking-[0.12em] text-[#D91B5C] uppercase md:hidden">
                    DETAIL PEMESANAN
                </p>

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

                <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
                    <form
                        id={FORM_ID}
                        onSubmit={handleSubmit}
                        noValidate
                        className="min-w-0 flex-1 lg:rounded-3xl lg:border lg:border-[#F9E3EB] lg:bg-white lg:p-8"
                    >
                        {submitError && (
                            <div
                                role="alert"
                                className="mb-5 rounded-2xl border border-[#D91B5C] bg-[#FDF2F5] px-4 py-3 text-sm text-[#D91B5C]"
                            >
                                {submitError}
                            </div>
                        )}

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

                            <div className="mb-4">
                                <label
                                    htmlFor="recipient-name"
                                    className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                                >
                                    Nama penerima{' '}
                                    <span className="text-[#8A8A8E]">
                                        (opsional)
                                    </span>
                                </label>
                                <input
                                    id="recipient-name"
                                    type="text"
                                    autoComplete="name"
                                    placeholder={accountName || 'Nama penerima'}
                                    value={form.recipientName}
                                    onChange={(e) =>
                                        updateField(
                                            'recipientName',
                                            e.target.value,
                                        )
                                    }
                                    maxLength={100}
                                    className={`w-full rounded-2xl border bg-white px-4 py-3 text-sm text-[#1E1E1E] placeholder:text-[#A39B9E] focus:outline-none ${
                                        errors.recipientName
                                            ? 'border-[#D91B5C] ring-2 ring-[#D91B5C]/15'
                                            : 'border-[#F7E5EC] focus:border-[#D91B5C]'
                                    }`}
                                />
                                {errors.recipientName ? (
                                    <p className="mt-1.5 text-[11px] text-[#D91B5C]">
                                        {errors.recipientName}
                                    </p>
                                ) : (
                                    <p className="mt-1.5 text-[11px] text-[#8A8A8E]">
                                        Kosongkan untuk memakai nama di akun
                                        Anda
                                        {accountName ? `: ${accountName}` : '.'}
                                    </p>
                                )}
                            </div>

                            <div className="mt-5">
                                <label
                                    htmlFor="customer-phone"
                                    className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                                >
                                    Nomor WhatsApp{' '}
                                    <span className="text-[#8A8A8E]">
                                        (opsional)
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

                            <p className="mt-3 text-[11px] text-[#8A8A8E]">
                                Kosongkan untuk memakai nomor WhatsApp saat
                                registrasi. Nomor aktif untuk diskusi dengan
                                admin.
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
                                        { value: 'pick_up', label: 'Pick-up' },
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

                            <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-[#FDF2F5] px-4 py-3 text-xs font-medium text-[#D91B5C]">
                                <Info className="h-4 w-4 shrink-0" />
                                <span>
                                    {form.deliveryType === 'delivery'
                                        ? 'Ongkir dihitung manual via Shopee Instan'
                                        : 'Pesanan diambil langsung di dapur pacotta sesuai jadwal'}
                                </span>
                            </div>

                            {/* Tanggal pengiriman / Tanggal diambil: native date picker. */}
                            <div className="mt-5">
                                <label
                                    htmlFor="scheduled-date"
                                    className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                                >
                                    {dateLabel}{' '}
                                    <span className="text-[#D91B5C]">*</span>
                                </label>

                                <input
                                    id="scheduled-date"
                                    type="date"
                                    min={minScheduledDate}
                                    value={form.scheduledDate}
                                    onFocus={() =>
                                        setMinScheduledDate(
                                            getMinimumScheduledDate(),
                                        )
                                    }
                                    onChange={(e) =>
                                        updateField(
                                            'scheduledDate',
                                            e.target.value,
                                        )
                                    }
                                    className={`w-full rounded-2xl border bg-white px-4 py-3 text-sm text-[#1E1E1E] placeholder:text-[#A39B9E] focus:outline-none ${
                                        errors.scheduledDate
                                            ? 'border-[#D91B5C] ring-2 ring-[#D91B5C]/15'
                                            : 'border-[#F7E5EC] focus:border-[#D91B5C]'
                                    }`}
                                />

                                <p className="mt-1.5 text-[11px] text-[#8A8A8E]">
                                    Tanggal paling cepat {formattedMinimumDate}.
                                    Tanggal sebelum itu tidak dapat dipilih.
                                </p>

                                {errors.scheduledDate && (
                                    <p className="mt-1.5 text-[11px] text-[#D91B5C]">
                                        {errors.scheduledDate}
                                    </p>
                                )}
                            </div>
                        </section>
                    </form>

                    <aside className="w-full shrink-0 lg:w-[360px] xl:w-[390px]">
                        <OrderSummaryCard
                            items={items}
                            deliveryType={form.deliveryType}
                            formId={FORM_ID}
                            isSubmitting={isSubmitting}
                        />
                    </aside>
                </div>

                <p className="mt-8 hidden text-xs text-[#8A8A8E] lg:block">
                    Dengan melanjutkan, pesanan dikirim untuk ditinjau admin.
                    Pembayaran belum diperlukan.
                </p>
            </div>

            <OrderConfirmationModal
                isOpen={isConfirmModalOpen}
                whatsappUrl={confirmationWhatsAppUrl}
                onClose={() => setIsConfirmModalOpen(false)}
                onGoToTracking={() => {
                    setIsConfirmModalOpen(false);
                    router.visit(buildTrackingUrl(nomorPesananBaru));
                }}
            />
        </AppLayout>
    );
}
