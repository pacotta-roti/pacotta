import React, { useEffect, useState } from 'react';
import { PopupDialog } from '@/components/popups/PopupDialog';
import { formatRpNoSpace } from '@/data/adminDummy';

export interface ConfirmFinalBillCustom {
    foto_referensi_url: string | null;
    foto_referensi_path?: string | null;
    catatan: string | null;
    harga_final: number | null;
}

export interface ConfirmFinalBillAdditionalItem {
    additional_id: string;
    nama_item: string;
    jumlah?: number;
    harga_satuan?: number;
}

export interface ConfirmFinalBillAdditionalOption {
    additional_id: string;
    nama_item: string;
    harga_satuan: number;
}

export interface ConfirmFinalBillItem {
    item_id: string;
    nama_menu: string;
    jumlah: number;
    harga_satuan: number;
    /** Catatan dapur untuk baris kue ini; independen dari custom karakter. */
    catatan_item?: string | null;
    additional_items: ConfirmFinalBillAdditionalItem[];
    custom_karakter: ConfirmFinalBillCustom | null;
}

export interface ConfirmFinalBillOrder {
    id: string;
    order_number: string;
    customer_name: string;
    delivery_type: 'delivery' | 'pick_up';
    subtotal: number;
    biaya_pengiriman?: number;
    items: ConfirmFinalBillItem[];
}

export type ConfirmFinalBillAdditionalSelection = {
    item_id: number;
    additional_ids: number[];
};

export interface ConfirmFinalBillPayload {
    biaya_pengiriman: number;
    custom_harga: Array<{ item_id: number; harga_final: number }>;
    additional_selection: ConfirmFinalBillAdditionalSelection[];
}

export interface ConfirmFinalBillModalProps {
    order: ConfirmFinalBillOrder | null;
    availableAdditionalItems: ConfirmFinalBillAdditionalOption[];
    onClose: () => void;
    onConfirm: (orderId: string, payload: ConfirmFinalBillPayload) => void;
}

function parseAmount(raw: string): number | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (trimmed.includes('-')) return null;

    const digits = trimmed.replace(/\D/g, '');
    if (!digits) return null;

    const value = Number.parseInt(digits, 10);
    return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function customKey(itemId: string): string {
    return itemId;
}

function referenceExtension(path: string | null | undefined): string {
    return path?.split('.').pop()?.toLowerCase() ?? '';
}

function isImageReference(
    custom: ConfirmFinalBillCustom | null | undefined,
): boolean {
    if (!custom?.foto_referensi_url) return false;
    if (!custom.foto_referensi_path) return true;

    return ['jpg', 'jpeg', 'png'].includes(
        referenceExtension(custom.foto_referensi_path),
    );
}

function isPdfReference(
    custom: ConfirmFinalBillCustom | null | undefined,
): boolean {
    if (!custom?.foto_referensi_url) return false;
    if (!custom.foto_referensi_path) return false;

    return referenceExtension(custom.foto_referensi_path) === 'pdf';
}

function initialCustomInputs(
    order: ConfirmFinalBillOrder,
): Record<string, string> {
    const inputs: Record<string, string> = {};

    for (const item of order.items) {
        if (!item.custom_karakter) continue;

        const price = item.custom_karakter.harga_final;
        inputs[customKey(item.item_id)] =
            price === null || price === undefined ? '' : formatRpNoSpace(price); // `0` tetap `Rp0`, bukan dianggap kosong.
    }

    return inputs;
}

function initialAdditionalSelections(
    order: ConfirmFinalBillOrder,
): Record<string, string[]> {
    const selections: Record<string, string[]> = {};

    for (const item of order.items) {
        selections[item.item_id] = (item.additional_items ?? []).map(
            (additional) => additional.additional_id,
        );
    }

    return selections;
}

function integerId(value: string): number | null {
    const parsed = Number.parseInt(value, 10);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function attachedAdditional(
    item: ConfirmFinalBillItem,
    additionalId: string,
): ConfirmFinalBillAdditionalItem | undefined {
    return (item.additional_items ?? []).find(
        (additional) => additional.additional_id === additionalId,
    );
}

function additionalUnitPrice(
    item: ConfirmFinalBillItem,
    additionalId: string,
    availableAdditionalItems: ConfirmFinalBillAdditionalOption[],
): number {
    const attached = attachedAdditional(item, additionalId);
    if (attached?.harga_satuan !== undefined) {
        return attached.harga_satuan;
    }

    const option = availableAdditionalItems.find(
        (candidate) => candidate.additional_id === additionalId,
    );

    return option?.harga_satuan ?? 0;
}

function renderedAdditionalItems(
    item: ConfirmFinalBillItem,
    availableAdditionalItems: ConfirmFinalBillAdditionalOption[],
): ConfirmFinalBillAdditionalOption[] {
    const attachedIds = new Set(
        (item.additional_items ?? []).map(
            (additional) => additional.additional_id,
        ),
    );

    const attachedOptions = (item.additional_items ?? []).map((additional) => ({
        additional_id: additional.additional_id,
        nama_item: additional.nama_item,
        harga_satuan: additional.harga_satuan ?? 0,
    }));

    return [
        ...attachedOptions,
        ...availableAdditionalItems.filter(
            (additional) => !attachedIds.has(additional.additional_id),
        ),
    ];
}

export function ConfirmFinalBillModal({
    order,
    availableAdditionalItems,
    onClose,
    onConfirm,
}: ConfirmFinalBillModalProps) {
    const [shippingInput, setShippingInput] = useState('Rp0');
    const [customInputs, setCustomInputs] = useState<Record<string, string>>(
        {},
    );
    const [selectedAdditionalIds, setSelectedAdditionalIds] = useState<
        Record<string, string[]>
    >({});

    useEffect(() => {
        if (!order) return;

        setShippingInput(formatRpNoSpace(order.biaya_pengiriman ?? 0));
        setCustomInputs(initialCustomInputs(order));
        setSelectedAdditionalIds(initialAdditionalSelections(order));
    }, [order]);

    if (!order) return null;

    const isPickup = order.delivery_type === 'pick_up';
    const customLines = order.items.filter(
        (
            item,
        ): item is ConfirmFinalBillItem & {
            custom_karakter: ConfirmFinalBillCustom;
        } => item.custom_karakter !== null,
    );

    const shippingCost = isPickup ? 0 : parseAmount(shippingInput);
    const parsedCustom = customLines.map((item) => ({
        item,
        value: parseAmount(customInputs[customKey(item.item_id)] ?? ''),
    }));

    const customComplete = parsedCustom.every(
        ({ value }) => value !== null && value >= 0,
    );

    const checkedAdditionalIds = (item: ConfirmFinalBillItem): string[] =>
        selectedAdditionalIds[item.item_id] ?? [];

    const subtotalPreview = order.items.reduce((orderTotal, item) => {
        const additionalTotal = checkedAdditionalIds(item).reduce(
            (itemAdditionalTotal, additionalId) =>
                itemAdditionalTotal +
                additionalUnitPrice(
                    item,
                    additionalId,
                    availableAdditionalItems,
                ) *
                    item.jumlah,
            0,
        );

        return orderTotal + item.harga_satuan * item.jumlah + additionalTotal;
    }, 0);

    const customPreview = parsedCustom.reduce(
        (total, { item, value }) =>
            total + (value ?? 0) * Math.max(0, item.jumlah),
        0,
    );

    const rawAdditionalSelection = order.items.map((item) => ({
        itemId: integerId(item.item_id),
        checkedIds: checkedAdditionalIds(item).map(integerId),
    }));

    const additionalSelectionValid = rawAdditionalSelection.every(
        ({ itemId, checkedIds }) =>
            itemId !== null &&
            checkedIds.every((additionalId) => additionalId !== null) &&
            new Set(checkedIds).size === checkedIds.length,
    );

    const additionalSelection: ConfirmFinalBillAdditionalSelection[] =
        rawAdditionalSelection.map(({ itemId, checkedIds }) => ({
            item_id: itemId ?? -1,
            additional_ids: checkedIds.map(
                (additionalId) => additionalId ?? -1,
            ),
        }));

    const canSubmit =
        shippingCost !== null && customComplete && additionalSelectionValid;
    const finalTotal = subtotalPreview + (shippingCost ?? 0) + customPreview;

    const toggleAdditional = (itemId: string, additionalId: string) => {
        setSelectedAdditionalIds((prev) => {
            const current = prev[itemId] ?? [];
            const next = current.includes(additionalId)
                ? current.filter((id) => id !== additionalId)
                : [...current, additionalId];

            return { ...prev, [itemId]: next };
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!canSubmit || shippingCost === null) return;

        onConfirm(order.id, {
            biaya_pengiriman: shippingCost,
            custom_harga: parsedCustom.map(({ item, value }) => ({
                item_id: Number.parseInt(item.item_id, 10),
                harga_final: value ?? 0, // `0` eksplisit gratis, tidak `NULL`.
            })),
            additional_selection: additionalSelection,
        });
    };

    return (
        <PopupDialog
            isOpen={Boolean(order)}
            onClose={onClose}
            labelledBy="final-bill-title"
        >
            <form
                onSubmit={handleSubmit}
                noValidate
                className="max-h-[calc(100dvh-2rem)] min-h-0 w-full overflow-y-auto overscroll-contain rounded-[24px] border border-[#F5E3EA] bg-white p-6 shadow-xl sm:p-7"
            >
                <p className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
                    KONFIRMASI PESANAN
                </p>

                <h2
                    id="final-bill-title"
                    className="mt-2 text-2xl font-semibold tracking-tight text-[#1E1E1E]"
                >
                    Tentukan tagihan akhir
                </h2>

                <p className="mt-1 text-xs text-[#8A8A8E]">
                    {order.order_number} · {order.customer_name}
                </p>
                <p className="mt-1 text-[11px] text-[#8A8A8E]">
                    {isPickup ? 'Pick-up' : 'Delivery'} · total awal pada Kelola
                    Toko adalah provisional; tagihan final dihitung ulang
                    server.
                </p>

                <div className="mt-5 flex items-center justify-between rounded-2xl border border-[#F6E6EC] bg-white px-4 py-3.5">
                    <span className="text-xs text-[#8A8A8E]">
                        Subtotal pesanan
                    </span>
                    <span className="text-lg font-semibold text-[#1E1E1E]">
                        {formatRpNoSpace(subtotalPreview)}
                    </span>
                </div>

                {/* Harga Ongkir */}
                {isPickup ? (
                    <div className="mt-4 rounded-2xl border border-[#F3DCE4] bg-white px-4 py-3 text-sm font-medium text-[#1E1E1E]">
                        Ongkir Gratis (Pick-up) · {formatRpNoSpace(0)}
                    </div>
                ) : (
                    <div className="mt-4">
                        <label
                            htmlFor="modal-shipping-cost"
                            className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                        >
                            Harga ongkir{' '}
                            <span className="text-[#D91B5C]">*</span>
                        </label>
                        <input
                            id="modal-shipping-cost"
                            type="text"
                            value={shippingInput}
                            onChange={(e) => setShippingInput(e.target.value)}
                            onBlur={() =>
                                setShippingInput(
                                    formatRpNoSpace(shippingCost ?? 0),
                                )
                            }
                            className="w-full rounded-2xl border border-[#F3DCE4] bg-white px-4 py-3 text-sm font-medium text-[#1E1E1E] focus:border-[#D91B5C] focus:outline-none"
                        />
                        <p className="mt-1.5 text-[11px] text-[#8A8A8E]">
                            Dihitung manual via Shopee Instant.
                        </p>
                        {shippingCost === null && (
                            <p className="mt-1.5 text-[11px] text-[#D91B5C]">
                                Harga ongkir wajib diisi angka &gt;= 0.
                            </p>
                        )}
                    </div>
                )}

                {/* Pilihan Additional per kue */}
                <div className="mt-4 space-y-3">
                    <div>
                        <h3 className="text-xs font-semibold text-[#1E1E1E]">
                            Pilihan additional per kue
                        </h3>
                        <p className="mt-1 text-[11px] text-[#8A8A8E]">
                            Jumlah additional mengikuti jumlah kue. Harga satuan
                            diambil dari master.
                        </p>
                    </div>

                    {order.items.map((item) => (
                        <div
                            key={item.item_id}
                            className="rounded-2xl border border-[#F3DCE4] p-3"
                        >
                            <p className="mb-2 text-[11px] font-semibold text-[#1E1E1E]">
                                {item.nama_menu} · {item.jumlah} kue
                            </p>

                            {item.catatan_item && (
                                <p className="mb-2 text-[11px] leading-relaxed text-[#8A8A8E]">
                                    <span className="font-semibold text-[#1E1E1E]">
                                        Catatan dapur:
                                    </span>{' '}
                                    {item.catatan_item}
                                </p>
                            )}

                            {renderedAdditionalItems(
                                item,
                                availableAdditionalItems,
                            ).length > 0 ? (
                                <div className="grid gap-2 sm:grid-cols-2">
                                    {renderedAdditionalItems(
                                        item,
                                        availableAdditionalItems,
                                    ).map((additional) => {
                                        const checked = checkedAdditionalIds(
                                            item,
                                        ).includes(additional.additional_id);
                                        const inputId = `modal-additional-${item.item_id}-${additional.additional_id}`;

                                        return (
                                            <label
                                                key={additional.additional_id}
                                                htmlFor={inputId}
                                                className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#F3DCE4] bg-white px-3 py-2 text-[11px]"
                                            >
                                                <span className="flex items-center gap-2">
                                                    <input
                                                        id={inputId}
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() =>
                                                            toggleAdditional(
                                                                item.item_id,
                                                                additional.additional_id,
                                                            )
                                                        }
                                                        className="h-4 w-4 accent-[#D91B5C]"
                                                    />
                                                    <span className="font-medium text-[#1E1E1E]">
                                                        {additional.nama_item}
                                                    </span>
                                                </span>
                                                <span className="shrink-0 text-[#8A8A8E]">
                                                    +
                                                    {formatRpNoSpace(
                                                        additional.harga_satuan,
                                                    )}{' '}
                                                    / kue
                                                </span>
                                            </label>
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="text-[11px] text-[#8A8A8E]">
                                    Belum ada jenis additional aktif.
                                </p>
                            )}
                        </div>
                    ))}
                </div>

                {/* Harga Custom per kue */}
                {customLines.length > 0 && (
                    <div className="mt-4 space-y-3">
                        {customLines.map((item) => {
                            const key = customKey(item.item_id);
                            const rawValue = customInputs[key] ?? '';
                            const value = parseAmount(rawValue);
                            const referenceUrl =
                                item.custom_karakter.foto_referensi_url;

                            return (
                                <div
                                    key={key}
                                    className="rounded-2xl border border-[#F3DCE4] p-3"
                                >
                                    <label
                                        htmlFor={`modal-custom-${key}`}
                                        className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                                    >
                                        Custom Character/Design —{' '}
                                        {item.nama_menu} · {item.jumlah} kue{' '}
                                        <span className="text-[#D91B5C]">
                                            *
                                        </span>
                                    </label>

                                    {referenceUrl && (
                                        <div className="mb-3 space-y-2">
                                            {isImageReference(
                                                item.custom_karakter,
                                            ) && (
                                                <a
                                                    href={referenceUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="block overflow-hidden rounded-xl border border-[#F3DCE4] bg-[#FFF9FB]"
                                                >
                                                    <img
                                                        src={referenceUrl}
                                                        alt={`Referensi custom karakter ${item.nama_menu}`}
                                                        className="max-h-52 w-full object-contain"
                                                    />
                                                </a>
                                            )}

                                            {isPdfReference(
                                                item.custom_karakter,
                                            ) && (
                                                <iframe
                                                    src={referenceUrl}
                                                    title={`Preview referensi custom karakter ${item.nama_menu}`}
                                                    className="h-52 w-full rounded-xl border border-[#F3DCE4] bg-white"
                                                />
                                            )}

                                            <a
                                                href={referenceUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="block text-[11px] font-semibold text-[#D91B5C] hover:underline"
                                            >
                                                Lihat foto referensi
                                            </a>
                                        </div>
                                    )}

                                    {item.custom_karakter.catatan && (
                                        <p className="mb-3 text-[11px] leading-relaxed text-[#8A8A8E]">
                                            <span className="font-semibold text-[#1E1E1E]">
                                                Catatan custom:
                                            </span>{' '}
                                            {item.custom_karakter.catatan}
                                        </p>
                                    )}

                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-[11px] text-[#8A8A8E]">
                                            Harga custom per kue
                                        </span>
                                        <input
                                            id={`modal-custom-${key}`}
                                            type="text"
                                            inputMode="numeric"
                                            value={rawValue}
                                            onChange={(e) => {
                                                setCustomInputs((prev) => ({
                                                    ...prev,
                                                    [key]: e.target.value,
                                                }));
                                            }}
                                            onBlur={() => {
                                                setCustomInputs((prev) => ({
                                                    ...prev,
                                                    [key]:
                                                        value === null
                                                            ? ''
                                                            : formatRpNoSpace(
                                                                  value,
                                                              ),
                                                }));
                                            }}
                                            className="w-full rounded-2xl border border-[#F3DCE4] bg-white px-4 py-3 text-sm font-medium text-[#1E1E1E] focus:border-[#D91B5C] focus:outline-none"
                                        />
                                    </div>

                                    {value === null && rawValue !== '' && (
                                        <p className="mt-1.5 text-[11px] text-[#D91B5C]">
                                            Harga custom wajib angka &gt;= 0.
                                        </p>
                                    )}
                                    {value === null && rawValue === '' && (
                                        <p className="mt-1.5 text-[11px] text-[#D91B5C]">
                                            Harga custom wajib diisi; ketik `0`
                                            jika gratis. `NULL` memblokir
                                            approval.
                                        </p>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Total Tagihan Akhir */}
                <div className="mt-5 flex items-center justify-between rounded-2xl bg-[#FDF2F5] px-4 py-3.5">
                    <span className="text-xs font-semibold text-[#1E1E1E]">
                        Total tagihan akhir
                    </span>
                    <span className="text-lg font-bold text-[#1E1E1E]">
                        {canSubmit
                            ? formatRpNoSpace(finalTotal)
                            : 'Lengkapi harga'}
                    </span>
                </div>

                <p className="mt-3 text-[11px] leading-relaxed text-[#8A8A8E]">
                    Setelah konfirmasi, pesanan masuk ke Daftar pesanan dengan
                    status <strong>Diterima</strong>. Harga custom per kue dan
                    total dihitung + disimpan server secara atomik.
                </p>

                {/* Tombol Batal & Konfirmasi */}
                <div className="sticky bottom-0 z-10 mt-6 grid grid-cols-2 gap-3 border-t border-[#F5E3EA] bg-white pt-4 pb-1">
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer rounded-xl border border-[#F3DCE4] bg-white py-3 text-xs font-semibold text-[#D91B5C] transition-colors hover:bg-[#FDF2F5]"
                    >
                        Batal
                    </button>
                    <button
                        type="submit"
                        disabled={!canSubmit}
                        className="cursor-pointer rounded-xl bg-[#D91B5C] py-3 text-xs font-semibold text-white transition-colors hover:bg-[#BE164F] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Konfirmasi
                    </button>
                </div>
            </form>
        </PopupDialog>
    );
}
