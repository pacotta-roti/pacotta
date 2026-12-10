import { describe, expect, it } from 'vitest';
import { getMinimumScheduledDate } from './orderScheduling';

describe('getMinimumScheduledDate', () => {
    it('allows tomorrow before the 19:00 WIB cutoff', () => {
        expect(getMinimumScheduledDate(new Date('2026-12-10T11:59:59Z'))).toBe(
            '2026-12-11',
        );
    });

    it('requires the day after tomorrow at the 19:00 WIB cutoff', () => {
        expect(getMinimumScheduledDate(new Date('2026-12-10T12:00:00Z'))).toBe(
            '2026-12-12',
        );
    });

    it('requires the day after tomorrow after the 19:00 WIB cutoff', () => {
        expect(getMinimumScheduledDate(new Date('2026-12-10T12:00:01Z'))).toBe(
            '2026-12-12',
        );
    });

    it('uses the Asia/Jakarta calendar date', () => {
        expect(getMinimumScheduledDate(new Date('2026-12-09T17:30:00Z'))).toBe(
            '2026-12-11',
        );
    });

    it('handles month and year boundaries', () => {
        expect(getMinimumScheduledDate(new Date('2026-12-31T12:00:00Z'))).toBe(
            '2027-01-02',
        );
    });
});
