import { describe, expect, it } from 'vitest';
import { resolveMenuImage } from './kelola-menu';

const FALLBACK_IMAGE = '/images/strawberry-shortcake.png';

describe('resolveMenuImage', () => {
    it('returns the default image when no image is provided', () => {
        expect(resolveMenuImage(null)).toBe(FALLBACK_IMAGE);
        expect(resolveMenuImage('')).toBe(FALLBACK_IMAGE);
    });

    it('places bare filenames inside the menu storage directory', () => {
        expect(resolveMenuImage('fudgy-cake_the-og.png')).toBe(
            '/storage/menu/fudgy-cake_the-og.png',
        );
    });

    it('keeps menu-prefixed disk paths inside the menu directory', () => {
        expect(resolveMenuImage('menu/fudgy-cake_the-og.png')).toBe(
            '/storage/menu/fudgy-cake_the-og.png',
        );
    });

    it('supports jpg and jpeg filenames', () => {
        expect(resolveMenuImage('foo.jpg')).toBe('/storage/menu/foo.jpg');
        expect(resolveMenuImage('menu/foo.jpeg')).toBe(
            '/storage/menu/foo.jpeg',
        );
    });

    it('does not rewrite paths that are already public URLs', () => {
        expect(resolveMenuImage('/storage/menu/foo.png')).toBe(
            '/storage/menu/foo.png',
        );
        expect(resolveMenuImage('/images/strawberry-shortcake.png')).toBe(
            FALLBACK_IMAGE,
        );
    });

    it('does not rewrite external URLs', () => {
        expect(resolveMenuImage('https://example.com/foo.png')).toBe(
            'https://example.com/foo.png',
        );
        expect(resolveMenuImage('http://example.com/foo.png')).toBe(
            'http://example.com/foo.png',
        );
    });
});
