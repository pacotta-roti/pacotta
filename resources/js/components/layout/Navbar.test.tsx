import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Navbar } from '@/components/layout/Navbar';

const testState = vi.hoisted(() => ({
    authUser: null as null | { name: string },
}));

vi.mock('@inertiajs/react', () => ({
    Link: ({
        children,
        href,
        role,
        onClick,
        className,
    }: {
        children: React.ReactNode;
        href: string;
        role?: string;
        onClick?: () => void;
        className?: string;
    }) => (
        <a href={href} role={role} onClick={onClick} className={className}>
            {children}
        </a>
    ),
    router: { post: vi.fn() },
    usePage: () => ({
        url: '/',
        props: {
            auth: { user: testState.authUser },
        },
    }),
}));

describe('Navbar profile', () => {
    it('shows a default circular avatar for logged-in users without a photo', () => {
        testState.authUser = { name: 'Naya' };

        const html = renderToString(
            <Navbar cartItemCount={3} mobileBackHref="/katalog" />,
        );

        expect(html).toContain('aria-label="Buka menu profil"');
        expect(html).toContain('aria-haspopup="menu"');
        expect(html).toContain('aria-expanded="false"');
        expect(html).toContain('rounded-full');
        expect(html).toContain('h-9 w-9');
        expect(html).not.toContain('<img');
        expect(html).toContain('Kembali');
        expect(html).toContain('aria-label="3 item di keranjang"');
        expect(html).toContain('>3</span>');
    });

    it('does not render the profile avatar for guests', () => {
        testState.authUser = null;

        const html = renderToString(<Navbar />);

        expect(html).not.toContain('Buka menu profil');
        expect(html).not.toContain('Pengaturan');
        expect(html).not.toContain('Log out');
    });

    it('keeps the existing navigation and right-side layout intact', () => {
        testState.authUser = { name: 'Naya' };

        const html = renderToString(<Navbar cartItemCount={1} />);

        expect(html).toContain('KATALOG');
        expect(html).toContain('KERANJANG');
        expect(html).toContain('LACAK PESANAN');
        expect(html).toContain('Beranda');
        expect(html).toContain('Keranjang');
        expect(html).toContain('Lacak');
    });
});
