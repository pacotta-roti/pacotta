import { normalizeWhatsAppNumber } from './whatsapp';

export interface SearchableOrder {
    customer_name: string;
    order_number: string;
    customer_phone: string;
}

/**
 * Pencarian pesanan yang konsisten untuk daftar admin: nama, nomor pesanan,
 * dan nomor WhatsApp dengan normalisasi `62…`, `08…`, `+62…`, spasi/tanda
 * hubung.
 */
export function matchesOrderSearch(
    order: SearchableOrder,
    query: string,
): boolean {
    const q = query.trim().toLowerCase();

    if (!q) return true;

    if (order.customer_name.toLowerCase().includes(q)) return true;
    if (order.order_number.toLowerCase().includes(q)) return true;

    const normalizedQuery = normalizeWhatsAppNumber(q);

    if (normalizedQuery === '') return false;

    const normalizedPhone = normalizeWhatsAppNumber(order.customer_phone ?? '');

    return normalizedPhone.includes(normalizedQuery);
}
