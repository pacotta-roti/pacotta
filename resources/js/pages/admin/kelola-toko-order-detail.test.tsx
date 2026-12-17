import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { OrderDetailModal } from '@/components/popups/OrderDetailModal';
import { orderDetail, type KelolaTokoOrder } from '@/pages/admin/kelola-toko';

describe('Kelola Toko order detail custom reference', () => {
    it('renders the custom character image preview from backend references', () => {
        const order = makeOrder();

        const html = renderToString(
            <OrderDetailModal
                order={orderDetail(order)}
                onClose={() => undefined}
            />,
        );

        expect(html).toContain('<img');
        expect(html).toContain('src="/admin/custom-karakter/1/foto"');
        expect(html).toContain('Foto referensi custom');
    });

    it('renders the kitchen note independently from the custom reference', () => {
        const order = makeOrder({ kitchenNote: 'Krim jangan terlalu manis' });

        const html = renderToString(
            <OrderDetailModal
                order={orderDetail(order)}
                onClose={() => undefined}
            />,
        );

        expect(html).toContain('Catatan dapur:');
        expect(html).toContain('Krim jangan terlalu manis');
        expect((html.match(/Krim jangan terlalu manis/g) ?? []).length).toBe(1);
        expect(html).not.toContain('Catatan custom:');
    });

    it('renders the custom note separately from the kitchen note', () => {
        const order = makeOrder({
            kitchenNote: 'Krim jangan terlalu manis',
            customNote: 'Pakai karakter kelinci',
        });

        const html = renderToString(
            <OrderDetailModal
                order={orderDetail(order)}
                onClose={() => undefined}
            />,
        );

        expect(html).toContain('Catatan dapur:');
        expect(html).toContain('Krim jangan terlalu manis');
        expect(html).toContain('Catatan custom:');
        expect(html).toContain('Pakai karakter kelinci');
        expect((html.match(/Pakai karakter kelinci/g) ?? []).length).toBe(1);
    });
});

function makeOrder({
    kitchenNote = null,
    customNote = null,
}: {
    kitchenNote?: string | null;
    customNote?: string | null;
} = {}): KelolaTokoOrder {
    return {
        id: '1',
        order_number: 'PCT-TEST',
        status: 'Dibuat',
        customer_name: 'Naya',
        customer_phone: '6281234567890',
        delivery_type: 'pick_up',
        delivery_address: null,
        tanggal_pelaksanaan: '2026-12-12',
        batas_pembayaran_pada: '2026-12-11 19:00:00',
        subtotal: 50000,
        biaya_pengiriman: 0,
        biaya_tambahan: 0,
        total_harga: 50000,
        catatan_penolakan: null,
        created_at: '2026-12-10 10:00:00',
        has_pending_custom: true,
        items: [
            {
                item_id: '1',
                menu_id: '1',
                nama_menu: 'Cake',
                jumlah: 1,
                catatan_item: kitchenNote,
                harga_satuan: 50000,
                additional_items: [],
                custom_karakter: {
                    custom_id: '1',
                    foto_referensi_path: 'custom-karakter/1/referensi.png',
                    foto_referensi_url: '/admin/custom-karakter/1/foto',
                    catatan: customNote,
                    harga_final: null,
                    ditetapkan_pada: null,
                    admin_id: null,
                },
            },
        ],
    };
}
