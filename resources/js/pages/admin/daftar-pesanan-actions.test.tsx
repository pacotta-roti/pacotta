import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { BackendOrder } from '@/pages/admin/daftar-pesanan';

let renderedOrder: BackendOrder | null = null;

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    router: {
        post: () => undefined,
        patch: () => undefined,
        delete: () => undefined,
        visit: () => undefined,
    },
    usePage: () => ({
        props: {
            appUrl: 'http://localhost',
            harusSegeraDikirim: [],
            orders: {
                data: renderedOrder ? [renderedOrder] : [],
                current_page: 1,
                last_page: 1,
                per_page: 15,
                total: renderedOrder ? 1 : 0,
                first_page_url: '',
                last_page_url: '',
                next_page_url: null,
                prev_page_url: null,
                path: '',
                from: renderedOrder ? 1 : 0,
                to: renderedOrder ? 1 : 0,
            },
            completedOrders: {
                data: [],
                current_page: 1,
                last_page: 1,
                per_page: 15,
                total: 0,
                first_page_url: '',
                last_page_url: '',
                next_page_url: null,
                prev_page_url: null,
                path: '',
                from: 0,
                to: 0,
            },
            statusCounts: {},
            statuses: {},
            filters: {},
        },
    }),
}));

vi.mock('@/components/layout/AdminLayout', () => ({
    AdminLayout: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock('@/components/popups/RejectOrderModal', () => ({
    RejectOrderModal: () => null,
}));

vi.mock('@/components/popups/ShipOrderModal', () => ({
    ShipOrderModal: () => null,
}));

vi.mock('@/components/popups/OrderDetailModal', () => ({
    OrderDetailModal: () => null,
}));

const { default: DaftarPesanan } = await import('@/pages/admin/daftar-pesanan');

function paymentOrder(): BackendOrder {
    return {
        id: '1',
        order_number: 'PCT-TEST',
        status: 'Diterima',
        customer_name: 'Naya',
        customer_phone: '6281234567890',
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
        pembayaran: [
            {
                pembayaran_id: '10',
                metode_bayar: 'QRIS',
                status_validasi: 'Menunggu',
                diunggah_pada: '2026-12-10 11:00:00',
                divalidasi_pada: null,
                catatan_validasi: null,
                admin_id: null,
                bukti_url: '/admin/pembayaran/10/bukti',
            },
        ],
        items: [],
    };
}

describe('Daftar Pesanan action column', () => {
    it('keeps proof viewing in Detail while retaining accept, reject, and discussion actions', () => {
        renderedOrder = paymentOrder();

        const html = renderToString(<DaftarPesanan />);

        expect(html).not.toContain('Lihat Bukti Bayar');
        expect(html).toContain('Terima bukti PCT-TEST');
        expect(html).toContain('Tolak bukti PCT-TEST');
        expect(html).toContain('Diskusi via WhatsApp');
        expect(html).toContain('Lihat detail');
    });
});
