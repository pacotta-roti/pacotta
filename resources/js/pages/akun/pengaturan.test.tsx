import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import PengaturanAkun from '@/pages/akun/pengaturan';

const testState = vi.hoisted(() => ({
    authUser: null as null | {
        id: number;
        name: string;
        email: string;
        no_whatsapp: string | null;
    },
}));

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    router: { delete: vi.fn() },
    useForm: (initial: Record<string, string>) => ({
        data: initial,
        errors: {},
        processing: false,
        recentlySuccessful: false,
        setData: vi.fn(),
        put: vi.fn(),
        reset: vi.fn(),
    }),
    usePage: () => ({
        url: '/akun/pengaturan',
        props: {
            auth: { user: testState.authUser },
            cartItemCount: 2,
        },
    }),
}));

vi.mock('@/components/layout/AppLayout', () => ({
    AppLayout: ({ children }: { children: React.ReactNode }) => children,
}));

describe('PengaturanAkun', () => {
    it('renders account settings, editable biodata, password, and account deletion', () => {
        testState.authUser = {
            id: 1,
            name: 'Nama Akun',
            email: 'nama@example.com',
            no_whatsapp: '6281234567890',
        };

        const html = renderToString(<PengaturanAkun />);

        expect(html).toContain('Pengaturan Akun');
        expect(html).toContain('Biodata');
        expect(html).toContain('Nama');
        expect(html).toContain('Email');
        expect(html).toContain('Nomor WhatsApp');
        expect(html).toContain('value="Nama Akun"');
        expect(html).toContain('value="nama@example.com"');
        expect(html).toContain('value="6281234567890"');
        expect(html).toContain('Simpan perubahan');

        expect(html).toContain('Perbarui password');
        expect(html).toContain('Password lama');
        expect(html).toContain('Password baru');
        expect(html).toContain('autoComplete="current-password"');
        expect(html).toContain('autoComplete="new-password"');
        expect(html).toContain('minLength="8"');
        expect(html).not.toContain('password_confirmation');
        expect(html).not.toContain('Ulangi password baru');

        expect(html).toContain('Hapus Akun');
        expect(html).not.toContain('Konfirmasi logout');
    });

    it('renders nothing for guests', () => {
        testState.authUser = null;

        expect(renderToString(<PengaturanAkun />)).toBe('');
    });
});
