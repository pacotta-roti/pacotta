import { describe, expect, it } from 'vitest';
import type { OrderStatus } from '@/types';
import {
    buildOrderWhatsAppMessage,
    buildOrderWhatsAppUrl,
    normalizeWhatsAppNumber,
    type OrderWhatsAppRecipient,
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

const RECIPIENTS = ['customer', 'admin'] satisfies OrderWhatsAppRecipient[];

const order = {
    customerName: 'Budi Santoso',
    orderNumber: 'PCT-000001',
    total: 100_000,
    schedule: '10 Desember 2026',
};

function messageFor(
    status: string,
    recipient: OrderWhatsAppRecipient = 'admin',
) {
    return buildOrderWhatsAppMessage({ ...order, status }, recipient);
}

function expectRequiredFields(message: string, status: string) {
    expect(message).toContain(`Nama pembeli: ${order.customerName}`);
    expect(message).toContain(`ID Pesanan: ${order.orderNumber}`);
    expect(message).toContain(`Status: ${status}`);
    expect(message).toContain('Total: Rp100.000');
    expect(message).toContain(`Jadwal: ${order.schedule}`);
}

function openingLines(recipient: OrderWhatsAppRecipient): string[] {
    return STATUSES.map(
        (status) => messageFor(status, recipient).split('\n')[2],
    );
}

describe('buildOrderWhatsAppMessage', () => {
    describe.each(RECIPIENTS)('recipient %s', (recipient) => {
        it.each(STATUSES)('membuat template khusus status %s', (status) => {
            expectRequiredFields(messageFor(status, recipient), status);
        });

        it('memakai baris pembuka berbeda untuk setiap status', () => {
            expect(new Set(openingLines(recipient)).size).toBe(STATUSES.length);
        });
    });

    it.each(STATUSES)(
        'membuat template Admin→Pembeli dan Pembeli→Admin berbeda untuk %s',
        (status) => {
            const customerLine = messageFor(status, 'customer').split('\n')[2];
            const adminLine = messageFor(status, 'admin').split('\n')[2];

            expect(customerLine).not.toBe(adminLine);
        },
    );

    it('tetap membuat template saat status Selesai', () => {
        expect(messageFor('Selesai', 'customer')).toContain(
            'Pesananmu sudah selesai. Terima kasih sudah memesan di pacotta',
        );
        expect(messageFor('Selesai', 'admin')).toContain(
            'Saya ingin menanyakan sesuatu tentang pesanan saya yang sudah selesai.',
        );
    });

    it('memakai kalimat natural sesuai arah percakapan', () => {
        expect(messageFor('Diterima', 'customer')).toContain(
            'Pesananmu telah diterima admin. Silakan cek instruksi pembayaran',
        );
        expect(messageFor('Diterima', 'admin')).toContain(
            'Saya ingin memastikan pembayaran pesanan saya yang sudah diterima.',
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

    it('menyediakan fallback khusus arah untuk status tidak dikenali', () => {
        expect(messageFor('StatusBaru', 'customer')).toContain(
            'Pesananmu saat ini berstatus StatusBaru. Saya kabari jika ada update ya.',
        );
        expect(messageFor('StatusBaru', 'admin')).toContain(
            'Saya ingin menanyakan pesanan saya yang saat ini berstatus StatusBaru.',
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
