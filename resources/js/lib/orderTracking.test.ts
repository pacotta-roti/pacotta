import { describe, expect, it } from 'vitest';
import { buildTrackingUrl } from '@/lib/orderTracking';

describe('buildTrackingUrl', () => {
    it('menyertakan nomor pesanan sebagai query', () => {
        expect(buildTrackingUrl('PCT-SXV1GZAU')).toBe(
            '/lacak-pesanan?nomor_pesanan=PCT-SXV1GZAU',
        );
    });

    it('kembali ke halaman lacak tanpa query bila nomor kosong', () => {
        expect(buildTrackingUrl(null)).toBe('/lacak-pesanan');
        expect(buildTrackingUrl(undefined)).toBe('/lacak-pesanan');
        expect(buildTrackingUrl('   ')).toBe('/lacak-pesanan');
    });

    it('meng-encode karakter khusus pada nomor pesanan', () => {
        expect(buildTrackingUrl('PCT A&B')).toBe(
            '/lacak-pesanan?nomor_pesanan=PCT%20A%26B',
        );
    });
});
