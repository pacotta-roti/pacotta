import { describe, expect, it } from 'vitest';
import type { OrderStatus } from '@/types';
import {
    buildOrderWhatsAppMessage,
    buildOrderWhatsAppUrl,
    normalizeWhatsAppNumber,
} from './whatsapp';

const STATUSES = [
    'Dibuat',
    'Diterima',
    'Diproses',
    'Dikirim',
    'Diambil',
    'Selesai',
    'Ditolak',
    'Dibatalkan',
] satisfies OrderStatus[];

const order = {
    customerName: 'Budi Santoso',
    orderNumber: 'PCT-000001',
    total: 100_000,
    schedule: '10 Desember 2026',
};

function messageFor(status: string, recipient: 'customer' | 'admin' = 'admin') {
    return buildOrderWhatsAppMessage({ ...order, status }, recipient);
}

describe('buildOrderWhatsAppMessage', () => {
    it.each(STATUSES)('membuat template khusus status %s', (status) => {
        const message = messageFor(status);

        expect(message).toContain(`Nama pembeli: ${order.customerName}`);
        expect(message).toContain(`ID Pesanan: ${order.orderNumber}`);
        expect(message).toContain(`Status: ${status}`);
        expect(message).toContain('Total: Rp100.000');
        expect(message).toContain(`Jadwal: ${order.schedule}`);
    });

    it('memakai baris pembuka berbeda untuk setiap status', () => {
        const openingLines = STATUSES.map(
            (status) => messageFor(status).split('\n')[2],
        );

        expect(new Set(openingLines).size).toBe(STATUSES.length);
    });

    it('tetap membuat template saat status Selesai', () => {
        expect(messageFor('Selesai')).toContain(
            'Pesanan telah selesai. Terima kasih sudah memesan.',
        );
    });

    it('memilih salam sesuai penerima', () => {
        expect(messageFor('Diterima', 'customer')).toMatch(
            /^Halo Budi Santoso,/,
        );
        expect(messageFor('Diterima', 'admin')).toMatch(/^Halo admin pacotta,/);
    });

    it('menampilkan jadwal kosong sebagai strip', () => {
        const message = buildOrderWhatsAppMessage(
            { ...order, status: 'Diterima', schedule: null },
            'customer',
        );

        expect(message).toContain('Jadwal: -');
    });

    it('menyediakan fallback untuk status tidak dikenali', () => {
        expect(messageFor('StatusBaru')).toContain(
            'Pesanan saat ini berstatus StatusBaru.',
        );
    });
});

describe('buildOrderWhatsAppUrl', () => {
    it('membuat hyperlink wa.me dengan teks terencode', () => {
        const message = messageFor('Diterima') + '\n&pertanyaan=test?';
        const url = new URL(buildOrderWhatsAppUrl('081234567890', message));

        expect(url.origin).toBe('https://wa.me');
        expect(url.pathname).toBe('/6281234567890');
        expect(url.searchParams.get('text')).toBe(message);
        expect(url.searchParams.get('pertanyaan')).toBeNull();
    });
});

describe('normalizeWhatsAppNumber', () => {
    it.each([
        ['081234567890', '6281234567890'],
        ['0812-3456-7890', '6281234567890'],
        ['+62 812-3456-7890', '6281234567890'],
        ['6281234567890', '6281234567890'],
        ['81234567890', '6281234567890'],
        ['', ''],
    ])('menormalisasi %s menjadi %s', (input, expected) => {
        expect(normalizeWhatsAppNumber(input)).toBe(expected);
    });
});
