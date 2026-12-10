import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ConfirmDeleteAccountModal } from '@/components/popups/ConfirmDeleteAccountModal';

function renderModal(processing = false): string {
    return renderToString(
        <ConfirmDeleteAccountModal
            isOpen
            onClose={() => undefined}
            onConfirm={() => undefined}
            processing={processing}
            error={null}
        />,
    );
}

describe('ConfirmDeleteAccountModal', () => {
    it('renders an account deletion confirmation with cancel and delete actions', () => {
        const html = renderModal();

        expect(html).toContain('role="dialog"');
        expect(html).toContain('aria-modal="true"');
        expect(html).toContain('Hapus Akun');
        expect(html).toContain('Apakah Anda yakin ingin menghapus akun?');
        expect(html).toContain('Batal');
        expect(html).toContain('<svg');
        expect(html).toContain('Akun akan dinonaktifkan');
        expect(html).toContain('Riwayat');
        expect(html).toContain('pesanan');
    });

    it('renders nothing when closed', () => {
        const html = renderToString(
            <ConfirmDeleteAccountModal
                isOpen={false}
                onClose={() => undefined}
                onConfirm={() => undefined}
            />,
        );

        expect(html).toBe('');
    });

    it('disables actions while processing', () => {
        const html = renderModal(true);

        expect(html).toContain('disabled=""');
        expect(html).toContain('aria-busy="true"');
    });
});
