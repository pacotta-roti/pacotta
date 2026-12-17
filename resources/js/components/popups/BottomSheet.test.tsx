import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BottomSheet } from '@/components/popups/BottomSheet';

describe('BottomSheet', () => {
    it('renders the sheet content and close control when open', () => {
        const html = renderToString(
            <BottomSheet
                open
                onClose={() => undefined}
                title="TINJAU PESANAN"
                labelledBy="bottom-sheet-title"
            >
                <p>Konten pesanan</p>
            </BottomSheet>,
        );

        expect(html).toContain('role="dialog"');
        expect(html).toContain('TINJAU PESANAN');
        expect(html).toContain('Konten pesanan');
        expect(html).toContain('aria-label="Tutup"');
        expect(html).toContain('bottom-0');
    });

    it('renders nothing when closed', () => {
        const html = renderToString(
            <BottomSheet
                open={false}
                onClose={() => undefined}
                title="TINJAU PESANAN"
            >
                <p>Konten pesanan</p>
            </BottomSheet>,
        );

        expect(html).toBe('');
    });
});
