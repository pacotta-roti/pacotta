import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    adminOrderWhatsAppUrl,
    type BackendOrder,
} from '@/pages/admin/daftar-pesanan';

function order(status: string): BackendOrder {
    return {
        id: '17',
        order_number: 'PCT-BBB222',
        status,
        customer_name: 'Naya',
        customer_phone: '081234567890',
        customer_email: null,
        delivery_type: 'pick_up',
        delivery_address: null,
        tanggal_pelaksanaan: '2026-12-12',
        batas_pembayaran_pada: '2026-12-11 19:00:00',
        total_harga: 100000,
        biaya_pengiriman: 0,
        biaya_tambahan: 0,
        catatan_penolakan: null,
        created_at: '2026-12-10 10:00:00',
        dibayar_pada: null,
        dibatalkan_pada: null,
        dibatalkan_oleh: null,
        alasan_pembatalan: null,
        admin_finalisasi_id: null,
        tautan_pengiriman: null,
        pembayaran: [],
        items: [],
    };
}

function whatsappText(url: string): string {
    return new URL(url).searchParams.get('text') ?? '';
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('adminOrderWhatsAppUrl', () => {
    it('adds a matching order tracking URL with payment proof instructions when status is Diterima', () => {
        vi.stubGlobal('window', {
            location: { origin: 'https://pacotta.test' },
        });

        const message = whatsappText(adminOrderWhatsAppUrl(order('Diterima')));

        expect(message).toContain(
            'Upload bukti pembayaran melalui tautan berikut:',
        );
        expect(message).toContain(
            'https://pacotta.test/lacak-pesanan?nomor_pesanan=PCT-BBB222',
        );
    });

    it('uses shared appUrl when browser origin is unavailable', () => {
        const message = whatsappText(
            adminOrderWhatsAppUrl(order('Diterima'), 'https://pacotta.test'),
        );

        expect(message).toContain(
            'https://pacotta.test/lacak-pesanan?nomor_pesanan=PCT-BBB222',
        );
    });

    it.each([
        'Dibuat',
        'Diproses',
        'Dikirim',
        'Diambil',
        'Selesai',
        'Ditolak',
        'Dibatalkan',
    ])('does not add a payment proof URL when status is %s', (status) => {
        vi.stubGlobal('window', {
            location: { origin: 'https://pacotta.test' },
        });

        const message = whatsappText(adminOrderWhatsAppUrl(order(status)));

        expect(message).not.toContain('/lacak-pesanan?nomor_pesanan=');
        expect(message).not.toContain(
            'Upload bukti pembayaran melalui tautan berikut:',
        );
    });
});
