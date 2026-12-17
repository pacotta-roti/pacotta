// resources/js/lib/customCharacter.ts
import { formatRupiah } from '@/lib/format';

export const CUSTOM_CHARACTER_PRICE_MIN = 10_000;
export const CUSTOM_CHARACTER_PRICE_MAX = 30_000;

export const CUSTOM_CHARACTER_PRICE_RANGE = `${formatRupiah(
    CUSTOM_CHARACTER_PRICE_MIN,
)}–${formatRupiah(CUSTOM_CHARACTER_PRICE_MAX)}`;

export const CUSTOM_CHARACTER_PRICE_NOTE = `Kisaran harga custom character ${CUSTOM_CHARACTER_PRICE_RANGE} per kue. Harga final dikonfirmasi admin.`;
