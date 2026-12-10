import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
    ConfirmFinalBillModal,
    type ConfirmFinalBillOrder,
} from '@/components/popups/ConfirmFinalBillModal';

function order(
    referencePath: string,
    referenceUrl = '/admin/custom-karakter/1/foto',
): ConfirmFinalBillOrder {
    return {
        id: '1',
        order_number: 'PCT-TEST',
        customer_name: 'Naya',
        delivery_type: 'pick_up',
        subtotal: 50000,
        items: [
            {
                item_id: '1',
                nama_menu: 'Cake',
                jumlah: 1,
                harga_satuan: 50000,
                additional_items: [],
                custom_karakter: {
                    foto_referensi_url: referenceUrl,
                    foto_referensi_path: referencePath,
                    catatan: null,
                    harga_final: null,
                },
            },
        ],
    };
}

function renderOrder(referencePath: string): string {
    return renderToString(
        <ConfirmFinalBillModal
            order={order(referencePath)}
            availableAdditionalItems={[]}
            onClose={() => undefined}
            onConfirm={() => undefined}
        />,
    );
}

describe('ConfirmFinalBillModal custom reference preview', () => {
    it('renders an image preview and an open-in-new-tab link', () => {
        const html = renderOrder('custom-karakter/1/referensi.png');

        expect(html).toContain('<img');
        expect(html).toContain('src="/admin/custom-karakter/1/foto"');
        expect(html).toContain('Lihat foto referensi');
    });

    it('renders an embedded PDF preview when the reference is PDF', () => {
        const html = renderOrder('custom-karakter/1/referensi.pdf');

        expect(html).toContain('<iframe');
        expect(html).toContain('src="/admin/custom-karakter/1/foto"');
    });
});
