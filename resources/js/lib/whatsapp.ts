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

const CUSTOMER_STATUS_LINES: Record<OrderStatus, string> = {
    Dibuat: 'Pesananmu sudah masuk. Kami sedang konfirmasi ketersediaan dan rincian pesananmu ya.',
    Diterima:
        'Pesananmu telah diterima admin. Silakan cek instruksi pembayaran di halaman pesanan ya.',
    Diproses:
        'Pembayaranmu sudah valid dan pesananmu sedang kami proses. Terima kasih sudah menunggu ya.',
    Dikirim: 'Pesananmu sudah dikirim. Terima kasih sudah menunggu ya.',
    Diambil:
        'Pesananmu sudah siap diambil di toko. Silakan datang mengambilnya ya.',
    Selesai:
        'Pesananmu sudah selesai. Terima kasih sudah memesan di pacotta, kami tunggu pesanan berikutnya ya.',
    Ditolak:
        'Maaf, pesananmu tidak dapat dilanjutkan. Kamu bisa kirim pesan ini kalau perlu penjelasan ya.',
    Dibatalkan:
        'Maaf, pesananmu telah dibatalkan. Kamu bisa kirim pesan ini kalau ada pertanyaan ya.',
};

const ADMIN_STATUS_LINES: Record<OrderStatus, string> = {
    Dibuat: 'Saya ingin menanyakan perkembangan pesanan saya yang masih menunggu konfirmasi.',
    Diterima:
        'Saya ingin memastikan pembayaran pesanan saya yang sudah diterima.',
    Diproses:
        'Saya ingin menanyakan progres pesanan saya yang sedang diproses.',
    Dikirim:
        'Saya ingin memastikan status pengiriman pesanan saya yang sudah dikirim.',
    Diambil: 'Saya ingin mengambil pesanan saya yang sudah siap diambil.',
    Selesai:
        'Saya ingin menanyakan sesuatu tentang pesanan saya yang sudah selesai.',
    Ditolak: 'Saya ingin menanyakan penjelasan pesanan saya yang ditolak.',
    Dibatalkan: 'Saya ingin menanyakan pembatalan pesanan saya.',
};

function statusLine(status: string, recipient: OrderWhatsAppRecipient): string {
    const lines =
        recipient === 'customer' ? CUSTOMER_STATUS_LINES : ADMIN_STATUS_LINES;
    const knownStatus = lines[status as OrderStatus];

    if (knownStatus) return knownStatus;

    const renderedStatus = status || '-';

    if (recipient === 'customer') {
        return `Pesananmu saat ini berstatus ${renderedStatus}. Saya kabari jika ada update ya.`;
    }

    return `Saya ingin menanyakan pesanan saya yang saat ini berstatus ${renderedStatus}.`;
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
        statusLine(status, recipient),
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
