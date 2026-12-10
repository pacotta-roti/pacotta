// src/components/ecommerce/CartItem.tsx
import { Check, Eye, Minus, Plus } from 'lucide-react';
import React, { useState } from 'react';
import { Checkbox } from '@/components/ui/Checkbox';
import { formatRupiah } from '@/data/dummy';
import type { CartItem as CartItemType, CartAdditional } from '@/types';

export interface CartItemProps {
    item: CartItemType;
    onToggleSelect: (itemId: string) => void;
    onQuantityChange: (itemId: string, delta: number) => void;
    onAdditionalChange: (itemId: string, additional: CartAdditional[]) => void;
    onRemove: (itemId: string) => void;
}

export function CartItem({
    item,
    onToggleSelect,
    onQuantityChange,
    onAdditionalChange,
    onRemove,
}: CartItemProps) {
    const [isEditingAdditional, setIsEditingAdditional] = useState(false);

    const additionalPerCake = item.additional.reduce(
        (sum, add) => sum + add.price,
        0,
    );
    const itemSubtotal =
        (item.product.price + additionalPerCake) * item.quantity;

    const handleToggleAdditional = (additional: CartAdditional) => {
        const exists = item.additional.some((a) => a.id === additional.id);
        const updated = exists
            ? item.additional.filter((a) => a.id !== additional.id)
            : [...item.additional, additional];
        onAdditionalChange(item.id, updated);
    };

    const additionalSummary = item.additional.map((a) => a.label).join(' · ');

    // Additional per produk dari DB; tidak ada fallback dummy.
    const availableAdditional: CartAdditional[] =
        (
            item.product as {
                additionalItems?: Array<{
                    id: string;
                    label: string;
                    price: number;
                    additionalId?: number;
                }>;
            }
        ).additionalItems?.map((additional) => {
            const numericId = Number(additional.id);

            return {
                id: additional.id,
                label: additional.label,
                price: additional.price,
                additionalId:
                    additional.additionalId ??
                    (Number.isInteger(numericId) && numericId > 0
                        ? numericId
                        : undefined),
            };
        }) ?? [];

    return (
        <article
            className={`rounded-2xl border bg-white p-5 transition-all duration-150 sm:p-6 ${
                item.selected
                    ? 'border-[#F2BFD0] shadow-[0_4px_18px_rgba(217,27,92,0.06)]'
                    : 'border-[#F9E3EB] hover:border-[#F2D1DC]'
            }`}
        >
            {/* Header Pilihan Checkout */}
            <div className="mb-4 flex items-center justify-between">
                <Checkbox
                    id={`select-${item.id}`}
                    checked={item.selected}
                    onChange={() => onToggleSelect(item.id)}
                    label="Pilih untuk checkout"
                />
            </div>

            {/* Info Produk */}
            <div className="flex items-start gap-4">
                <div className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-2xl bg-[#F7F4F3] sm:h-[76px] sm:w-[76px]">
                    <img
                        src={item.product.image}
                        alt={item.product.name}
                        className="h-full w-full object-cover"
                    />
                </div>

                <div className="min-w-0 flex-1 pt-0.5">
                    <h3 className="text-base font-semibold text-[#1E1E1E]">
                        {item.product.name}
                    </h3>
                    {additionalSummary && (
                        <p className="mt-1 text-xs text-[#7A7275]">
                            {additionalSummary}
                        </p>
                    )}
                    <p className="mt-1.5 hidden text-xs leading-relaxed text-[#9A9A9A] sm:block">
                        {item.notes || item.product.description}
                    </p>
                </div>
            </div>

            {/* Deskripsi pada Mobile (full-width di bawah thumbnail sesuai mockup) */}
            <p className="mt-3.5 text-xs leading-relaxed text-[#8A8A8E] sm:hidden">
                {item.notes || item.product.description}
            </p>

            {item.referenceFileUrl && (
                <a
                    href={item.referenceFileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#F6E2E9] bg-[#FFF7FA] px-3 py-1.5 text-[11px] font-semibold text-[#D91B5C] transition-colors hover:border-[#D91B5C] hover:bg-[#FDF2F5]"
                >
                    <Eye className="h-3.5 w-3.5" />
                    Lihat foto custom
                </a>
            )}

            {/* Detail Harga & Stepper Jumlah */}
            <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-x-10 sm:gap-y-3.5">
                {/* Harga dasar / kue */}
                <div className="flex items-baseline justify-between">
                    <span className="text-xs text-[#8A8A8E]">
                        Harga dasar / kue
                    </span>
                    <span className="text-base font-medium text-[#1E1E1E] sm:text-sm">
                        {formatRupiah(item.product.price)}
                    </span>
                </div>

                {/* Additional / kue */}
                <div className="flex items-baseline justify-between">
                    <span className="text-xs text-[#8A8A8E]">
                        Additional / kue
                    </span>
                    <span className="text-sm font-medium text-[#1E1E1E]">
                        {formatRupiah(additionalPerCake)}
                    </span>
                </div>

                {/* Jumlah */}
                <div className="flex items-center justify-between">
                    <span className="text-xs text-[#8A8A8E]">Jumlah</span>
                    <div className="flex items-center gap-3.5">
                        <button
                            type="button"
                            aria-label={`Kurangi jumlah ${item.product.name}`}
                            onClick={() => onQuantityChange(item.id, -1)}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#F6E2E9] bg-white text-[#D91B5C] transition-colors hover:border-[#D91B5C] hover:bg-[#D91B5C] hover:text-white"
                        >
                            <Minus className="h-3.5 w-3.5" strokeWidth={2.4} />
                        </button>
                        <span className="w-5 text-center text-sm font-medium text-[#1E1E1E]">
                            {item.quantity}
                        </span>
                        <button
                            type="button"
                            aria-label={`Tambah jumlah ${item.product.name}`}
                            onClick={() => onQuantityChange(item.id, 1)}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#F6E2E9] bg-white text-[#D91B5C] transition-colors hover:border-[#D91B5C] hover:bg-[#D91B5C] hover:text-white"
                        >
                            <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                        </button>
                    </div>
                </div>

                {/* Subtotal */}
                <div className="flex items-baseline justify-between">
                    <span className="text-xs text-[#8A8A8E]">Subtotal</span>
                    <span className="text-base font-semibold text-[#1E1E1E]">
                        {formatRupiah(itemSubtotal)}
                    </span>
                </div>
            </div>

            {/* Panel Inline Ubah Additional */}
            {isEditingAdditional && (
                <div className="mt-4 rounded-xl border border-[#F7E5EC] bg-[#FFF9FB] p-3.5">
                    <p className="mb-2.5 text-[11px] font-semibold tracking-wide text-[#7A7275] uppercase">
                        Pilih additional
                    </p>
                    <div className="space-y-2">
                        {availableAdditional.map((additional) => {
                            const active = item.additional.some(
                                (a) => a.id === additional.id,
                            );
                            return (
                                <button
                                    key={additional.id}
                                    type="button"
                                    onClick={() =>
                                        handleToggleAdditional(additional)
                                    }
                                    className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[#FDF2F5]"
                                >
                                    <span className="flex items-center gap-2.5">
                                        <span
                                            className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                                                active
                                                    ? 'border-[#D91B5C] bg-[#D91B5C] text-white'
                                                    : 'border-[#DFCDD3] bg-white'
                                            }`}
                                        >
                                            {active && (
                                                <Check
                                                    className="h-3 w-3"
                                                    strokeWidth={3}
                                                />
                                            )}
                                        </span>
                                        <span className="text-xs font-medium text-[#1E1E1E]">
                                            {additional.label}
                                        </span>
                                    </span>
                                    <span className="text-xs text-[#8A8A8E]">
                                        {additional.price > 0
                                            ? `+${formatRupiah(additional.price)}`
                                            : 'Gratis'}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Aksi Bawah Kartu */}
            <div className="mt-4 flex items-center gap-8 border-t border-[#FAF0F3] pt-3.5 text-xs">
                <button
                    type="button"
                    onClick={() => setIsEditingAdditional((prev) => !prev)}
                    className={`cursor-pointer font-medium transition-colors ${
                        isEditingAdditional
                            ? 'text-[#D91B5C]'
                            : 'text-[#8A8A8E] hover:text-[#1E1E1E]'
                    }`}
                >
                    {isEditingAdditional
                        ? 'Selesai ubah additional'
                        : 'Ubah additional'}
                </button>
                <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    className="cursor-pointer font-medium text-[#8A8A8E] transition-colors hover:text-[#D91B5C]"
                >
                    Hapus
                </button>
            </div>
        </article>
    );
}
