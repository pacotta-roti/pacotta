import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { KelolaTokoOrder } from '@/pages/admin/kelola-toko';

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    router: {
        post: () => undefined,
    },
}));

vi.mock('@/components/layout/AdminLayout', () => ({
    AdminLayout: ({ children }: { children: React.ReactNode }) => children,
}));

const { default: KelolaToko } = await import('@/pages/admin/kelola-toko');

function order(index: number): KelolaTokoOrder {
    return {
        id: `order-${index}`,
        order_number: `PCT-MOBILE-${index}`,
        status: 'Dibuat',
        customer_name: `Pelanggan ${index}`,
        customer_phone: `08120000000${index}`,
        delivery_type: 'pick_up',
        delivery_address: null,
        tanggal_pelaksanaan: '2026-12-12',
        batas_pembayaran_pada: '2026-12-11 19:00:00',
        subtotal: 50000,
        biaya_pengiriman: 0,
        total_harga: 50000,
        catatan_penolakan: null,
        created_at: '2026-12-10 10:00:00',
        has_pending_custom: false,
        items: [],
    };
}

describe('Kelola Toko mobile queue', () => {
    it('shows every incoming order without the review and payment tabs', () => {
        const orders = [1, 2, 3, 4].map(order);

        const html = renderToString(
            <KelolaToko orders={orders} available_additional_items={[]} />,
        );

        for (const incoming of orders) {
            expect(html).toContain(incoming.order_number);
        }

        expect(html).not.toContain('Perlu ditinjau 08');
        expect(html).not.toContain('Bukti bayar 03');
    });
});
