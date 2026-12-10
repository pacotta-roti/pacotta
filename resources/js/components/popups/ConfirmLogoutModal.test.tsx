import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ConfirmLogoutModal } from '@/components/popups/ConfirmLogoutModal';

function renderModal(processing = false): string {
    return renderToString(
        <ConfirmLogoutModal
            isOpen
            onClose={() => undefined}
            onConfirm={() => undefined}
            processing={processing}
            error={null}
        />,
    );
}

describe('ConfirmLogoutModal', () => {
    it('renders a logout confirmation with cancel and log out actions', () => {
        const html = renderModal();

        expect(html).toContain('role="dialog"');
        expect(html).toContain('aria-modal="true"');
        expect(html).toContain('Konfirmasi logout');
        expect(html).toContain('Apakah Anda yakin ingin keluar dari akun?');
        expect(html).toContain('Log out');
        expect(html).toContain('Batal');
        expect(html).toContain('<svg');
        expect(html).toContain('bg-[#D91B5C]');
    });

    it('renders nothing when closed', () => {
        const html = renderToString(
            <ConfirmLogoutModal
                isOpen={false}
                onClose={() => undefined}
                onConfirm={() => undefined}
            />,
        );

        expect(html).toBe('');
    });

    it('disables confirmation and cancellation while processing', () => {
        const html = renderModal(true);

        expect(html).toContain('disabled=""');
        expect(html).toContain('aria-busy="true"');
    });
});
