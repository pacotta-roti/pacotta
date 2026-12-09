import type { OrderStatus } from '@/types';
import { formatRupiah } from './format';

export type OrderWhatsAppInput = {
    customerName: string;
    orderNumber: string;
    status: string;
    total: number;
    schedule: string | null | undefined;
};

export type OrderWhatsAppRecipient = 'customer' | 'admin';

const STATUS_LINES: Record<OrderStatus, string> = {
    Dibuat: 'Pesanan sudah masuk dan menunggu konfirmasi admin.',
    Diterima: 'Pesanan telah diterima admin.',
    Diproses: 'Pesanan sedang diproses.',
    Dikirim: 'Pesanan telah dikirim.',
    Diambil: 'Pesanan siap diambil.',
    Selesai: 'Pesanan telah selesai. Terima kasih sudah memesan.',
    Ditolak: 'Pesanan tidak dapat dilanjutkan dan telah ditolak.',
    Dibatalkan: 'Pesanan telah dibatalkan.',
};

function statusLine(status: string): string {
    const knownStatus = STATUS_LINES[status as OrderStatus];

    return knownStatus ?? `Pesanan saat ini berstatus ${status || '-'}.`;
}

export function normalizeWhatsAppNumber(raw: string): string {
    const digits = raw.replace(/\D/g, '');

    if (digits.startsWith('0')) {
        return `62${digits.slice(1)}`;
    }

    if (digits.startsWith('8')) {
        return `62${digits}`;
    }

    return digits;
}

export function buildOrderWhatsAppMessage(
    order: OrderWhatsAppInput,
    recipient: OrderWhatsAppRecipient,
): string {
    const customerName = order.customerName.trim();
    const orderNumber = order.orderNumber.trim();
    const status = order.status.trim();
    const schedule = order.schedule?.trim() || '-';
    const total = Number.isFinite(order.total) ? order.total : 0;
    const salutation =
        recipient === 'customer'
            ? `Halo ${customerName || 'Pembeli'},`
            : 'Halo admin pacotta,';

    return [
        salutation,
        '',
        statusLine(status),
        '',
        `Nama pembeli: ${customerName || '-'}`,
        `ID Pesanan: ${orderNumber || '-'}`,
        `Status: ${status || '-'}`,
        `Total: ${formatRupiah(total)}`,
        `Jadwal: ${schedule}`,
    ].join('\n');
}

export function buildOrderWhatsAppUrl(phone: string, message: string): string {
    const normalizedPhone = normalizeWhatsAppNumber(phone);

    return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}
