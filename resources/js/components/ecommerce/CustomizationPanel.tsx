// src/components/ecommerce/CustomizationPanel.tsx
import React, { useRef, useState } from 'react';
import { ArrowRight, Check, Minus, Plus, Upload, X } from 'lucide-react';

import { InfoTooltip } from '@/components/ui/InfoTooltip';
import { CustomCharacterPriceNote } from '@/components/ecommerce/CustomCharacterPriceNote';
import type { AdditionalOption, CatalogProduct } from '@/types/product';

import { formatRupiah } from '@/lib/format';

export interface CustomOrderPayload {
    product: CatalogProduct;
    selectedAdditionalItems: AdditionalOption[];
    enableCustomDesign: boolean;
    referenceFile: File | null;
    kitchenNote: string;
    quantity: number;
    subtotal: number;
}

interface CustomizationPanelProps {
    product: CatalogProduct;
    onAddToCart: (payload: CustomOrderPayload) => void;
    onClose?: () => void;
    isSubmitting?: boolean;
    submitError?: string | null;
}

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_REFERENCE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf'];
const ALLOWED_REFERENCE_MIME_TYPES = [
    'image/jpeg',
    'image/png',
    'application/pdf',
];

function isSupportedReferenceFile(file: File): boolean {
    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    const mimeType = file.type.toLowerCase();

    return (
        ALLOWED_REFERENCE_EXTENSIONS.includes(extension) &&
        (mimeType === '' || ALLOWED_REFERENCE_MIME_TYPES.includes(mimeType))
    );
}

export function CustomizationPanel({
    product,
    onAddToCart,
    onClose,
    isSubmitting = false,
    submitError = null,
}: CustomizationPanelProps) {
    const [selectedAdditionalItemIds, setSelectedAdditionalItemIds] = useState<
        string[]
    >([]);
    const [enableCustomDesign, setEnableCustomDesign] = useState(false);
    const [referenceFile, setReferenceFile] = useState<File | null>(null);
    const [fileError, setFileError] = useState<string | null>(null);
    const [kitchenNote, setKitchenNote] = useState('');
    const [quantity, setQuantity] = useState(1);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const toggleAdditionalItem = (id: string) => {
        setSelectedAdditionalItemIds((previous) =>
            previous.includes(id)
                ? previous.filter((itemId) => itemId !== id)
                : [...previous, id],
        );
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        setFileError(null);
        if (!file) return;

        if (file.size === 0) {
            setReferenceFile(null);
            e.target.value = '';
            setFileError('Berkas kosong. Pilih berkas referensi lain.');
            return;
        }

        if (file.size > MAX_FILE_SIZE_BYTES) {
            setReferenceFile(null);
            e.target.value = '';
            setFileError('Ukuran berkas melebihi batas maksimal 5 MB.');
            return;
        }

        if (!isSupportedReferenceFile(file)) {
            setReferenceFile(null);
            e.target.value = '';
            setFileError(
                'Format berkas tidak didukung. Gunakan JPG, JPEG, PNG, atau PDF.',
            );
            return;
        }

        setReferenceFile(file);
    };

    const availableAdditionalItems = product.additionalItems ?? [];

    const selectedAdditionalItems = availableAdditionalItems.filter((item) =>
        selectedAdditionalItemIds.includes(item.id),
    );

    const additionalTotal = selectedAdditionalItems.reduce(
        (total, item) => total + item.price,
        0,
    );

    const subtotal = (product.price + additionalTotal) * quantity;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (isSubmitting) return;

        setFileError(null);

        if (enableCustomDesign && referenceFile === null) {
            setFileError(
                'Foto referensi wajib diupload bila custom design dicentang.',
            );
            return;
        }

        onAddToCart({
            product,
            selectedAdditionalItems,
            enableCustomDesign,
            referenceFile: enableCustomDesign ? referenceFile : null,
            kitchenNote,
            quantity,
            subtotal,
        });
    };

    return (
        <form
            id="panel-kustomisasi"
            onSubmit={handleSubmit}
            className="relative -mx-4 bg-[#FDF2F5] px-4 py-8 sm:mx-0 sm:rounded-3xl lg:max-h-[calc(100vh-96px)] lg:overflow-y-auto lg:border lg:border-[#F9E3EB] lg:bg-white lg:p-6 lg:shadow-[0_2px_16px_rgba(217,27,92,0.04)]"
        >
            {/* Tombol Tutup Panel (Opsional agar user bisa batal memilih) */}
            {onClose && (
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup panel kustomisasi"
                    className="absolute top-6 right-5 flex h-7 w-7 items-center justify-center rounded-full text-[#9A9A9A] transition-colors hover:bg-[#FCE8EF] hover:text-[#D91B5C]"
                >
                    <X className="h-4 w-4" />
                </button>
            )}

            {/* Header Panel */}
            <p className="text-[11px] font-bold tracking-[0.08em] text-[#D91B5C] uppercase">
                SENTUHAN PERSONAL
            </p>

            <h2 className="mt-2 text-[26px] leading-tight font-semibold tracking-tight text-[#1E1E1E]">
                Buat jadi milikmu.
            </h2>
            <p className="mt-1 text-sm text-[#7A7275]">
                Additional &amp; catatan
            </p>

            {/* Preview Produk Terpilih (Thumbnail + Judul + Ukuran) */}
            <div className="mt-6 flex items-center gap-4 border-b border-[#FCE8EF] pb-6">
                <div className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-2xl bg-[#F7F4F3]">
                    <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-cover"
                    />
                </div>
                <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-[#1E1E1E]">
                        {product.name}
                    </p>
                    {product.sizeSpec && (
                        <p className="mt-0.5 text-sm text-[#8A8A8E]">
                            {product.sizeSpec}
                        </p>
                    )}
                </div>
            </div>

            {/* Sub-section Additional */}
            <div className="mt-5">
                <h3 className="text-sm font-semibold text-[#1E1E1E]">
                    Additional &amp; Catatan
                </h3>
                <p className="mt-0.5 text-[11px] text-[#9A9A9A]">
                    Menu sudah dipilih. Saatnya berkreasi.
                </p>

                <p className="mt-2 text-[11px] leading-relaxed text-[#7A7275] lg:hidden">
                    {product.detailedDescription || product.description}
                </p>

                {/* Daftar Additional Item dari Database */}
                <div className="mt-4 space-y-2.5">
                    {availableAdditionalItems.length > 0 ? (
                        availableAdditionalItems.map((additional) => {
                            const checked = selectedAdditionalItemIds.includes(
                                additional.id,
                            );
                            const checkboxId = `additional-${additional.id}`;

                            return (
                                <div
                                    key={additional.id}
                                    className="flex items-center justify-between gap-3 py-1"
                                >
                                    <span className="flex min-w-0 items-center gap-3">
                                        <input
                                            id={checkboxId}
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() =>
                                                toggleAdditionalItem(
                                                    additional.id,
                                                )
                                            }
                                            className="h-4 w-4 cursor-pointer rounded accent-[#D91B5C]"
                                        />

                                        <label
                                            htmlFor={checkboxId}
                                            className="cursor-pointer text-xs font-medium text-[#1E1E1E] select-none"
                                        >
                                            {additional.label}
                                        </label>

                                        {additional.description && (
                                            <InfoTooltip
                                                label={additional.label}
                                                content={additional.description}
                                            />
                                        )}
                                    </span>

                                    <span className="shrink-0 text-xs text-[#8A8A8E]">
                                        {additional.price > 0
                                            ? `+${formatRupiah(additional.price)}`
                                            : 'Gratis'}
                                    </span>
                                </div>
                            );
                        })
                    ) : (
                        <p className="rounded-xl bg-white px-3 py-4 text-center text-xs text-[#9A9A9A]">
                            Belum ada additional item untuk menu ini.
                        </p>
                    )}
                </div>
            </div>

            {/* Custom Character atau Design */}
            <div className="mt-5">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#1E1E1E]">
                        Custom Character atau Design (Opsional)
                    </span>
                    <button
                        type="button"
                        role="checkbox"
                        aria-checked={enableCustomDesign}
                        aria-label="Aktifkan custom design"
                        onClick={() => {
                            const nextEnabled = !enableCustomDesign;
                            setEnableCustomDesign(nextEnabled);
                            setFileError(null);

                            if (!nextEnabled) {
                                setReferenceFile(null);
                                if (fileInputRef.current) {
                                    fileInputRef.current.value = '';
                                }
                            }
                        }}
                        className={`flex h-4 w-4 items-center justify-center rounded-[4px] border-2 transition-colors ${
                            enableCustomDesign
                                ? 'border-[#D91B5C] bg-[#D91B5C] text-white'
                                : 'border-[#C9B4BC] bg-white'
                        }`}
                    >
                        {enableCustomDesign && (
                            <Check className="h-3 w-3" strokeWidth={3} />
                        )}
                    </button>
                </div>

                <CustomCharacterPriceNote className="mt-2" />

                {enableCustomDesign && (
                    <div className="mt-3">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".jpg,.jpeg,.png,.pdf"
                            aria-required={enableCustomDesign}
                            aria-invalid={fileError !== null}
                            aria-describedby={
                                fileError ? 'custom-reference-error' : undefined
                            }
                            onChange={handleFileChange}
                            className="hidden"
                        />

                        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#EFEFEF] bg-white p-3.5">
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFF5F8] text-[#D91B5C]">
                                    <Upload className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate text-xs font-semibold text-[#1E1E1E]">
                                        {referenceFile
                                            ? referenceFile.name
                                            : 'Unggah File Referensi'}
                                    </p>
                                    <p className="text-[10px] leading-tight text-[#9A9A9A]">
                                        JPG, JPEG, PNG, atau PDF · Maksimal 5 MB
                                        · Wajib jika dicentang
                                    </p>
                                </div>
                            </div>

                            {referenceFile ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setReferenceFile(null);
                                        setFileError(null);
                                        if (fileInputRef.current)
                                            fileInputRef.current.value = '';
                                    }}
                                    className="shrink-0 rounded-lg border border-[#EAEAEA] p-1.5 text-[#787880] hover:text-[#D91B5C]"
                                    aria-label="Hapus berkas"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                    className="shrink-0 rounded-lg border border-[#EAEAEA] bg-white px-3 py-1.5 text-[11px] font-medium text-[#1E1E1E] transition-colors hover:bg-[#FAFAFA]"
                                >
                                    Pilih berkas
                                </button>
                            )}
                        </div>

                        {fileError && (
                            <p
                                id="custom-reference-error"
                                className="mt-1.5 text-[11px] text-[#D91B5C]"
                            >
                                {fileError}
                            </p>
                        )}
                    </div>
                )}
            </div>

            {/* Catatan untuk Dapur */}
            <div className="mt-5">
                <label
                    htmlFor="kitchen-note"
                    className="mb-2 block text-xs font-medium text-[#1E1E1E]"
                >
                    Catatan untuk dapur
                </label>
                <textarea
                    id="kitchen-note"
                    rows={3}
                    maxLength={1000}
                    value={kitchenNote}
                    onChange={(e) => setKitchenNote(e.target.value)}
                    placeholder='Tulisan "Happy birthday, Naya" dan krim tidak terlalu manis, ya.'
                    className="w-full resize-none rounded-xl border border-[#EFEFEF] bg-white p-3 text-xs leading-relaxed text-[#1E1E1E] placeholder:text-[#A3A3A3] focus:border-[#D91B5C] focus:outline-none lg:bg-[#FAFAFA]"
                />
                <div className="mt-1.5 flex items-start justify-between gap-3">
                    <p className="text-[10px] leading-relaxed text-[#9A9A9A]">
                        Hanya additional yang dapat dikustom. Harga akhir
                        dikonfirmasi oleh admin.
                    </p>
                    <span className="shrink-0 text-[10px] text-[#9A9A9A]">
                        {kitchenNote.length}/1000
                    </span>
                </div>
            </div>

            {/* Stepper Jumlah Kue */}
            <div className="mt-4 flex items-center justify-between border-b border-[#EFEFEF] pb-5">
                <span className="text-xs text-[#787880]">Jumlah kue</span>
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        aria-label="Kurangi jumlah kue"
                        onClick={() =>
                            setQuantity((prev) => Math.max(1, prev - 1))
                        }
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-[#F6E2E9] bg-white text-[#D91B5C] transition-colors hover:bg-[#D91B5C] hover:text-white disabled:opacity-40"
                        disabled={quantity <= 1}
                    >
                        <Minus className="h-3 w-3" strokeWidth={2.5} />
                    </button>
                    <span className="w-5 text-center text-xs font-semibold text-[#1E1E1E]">
                        {quantity}
                    </span>
                    <button
                        type="button"
                        aria-label="Tambah jumlah kue"
                        onClick={() => setQuantity((prev) => prev + 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-[#F6E2E9] bg-white text-[#D91B5C] transition-colors hover:bg-[#D91B5C] hover:text-white"
                    >
                        <Plus className="h-3 w-3" strokeWidth={2.5} />
                    </button>
                </div>
            </div>

            {/* Subtotal */}
            <div className="flex items-baseline justify-between py-4">
                <span className="text-xs text-[#8A8A8E]">
                    Subtotal sementara
                </span>
                <span className="text-lg font-bold tracking-tight text-[#1E1E1E]">
                    {formatRupiah(subtotal)}
                </span>
            </div>

            {submitError && (
                <p
                    role="alert"
                    className="mb-3 rounded-xl border border-[#F3DCE4] bg-[#FDF2F5] px-3 py-2 text-[11px] font-medium text-[#D91B5C]"
                >
                    {submitError}
                </p>
            )}

            {/* CTA Button */}
            <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D91B5C] px-5 py-3 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#BE164F] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 lg:justify-start"
            >
                <span>
                    {isSubmitting
                        ? 'Menyimpan ke keranjang...'
                        : 'Tambahkan ke keranjang'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
            </button>
        </form>
    );
}
