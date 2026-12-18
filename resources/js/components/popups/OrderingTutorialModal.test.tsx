import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { OrderingTutorialModal } from '@/components/popups/OrderingTutorialModal';

describe('OrderingTutorialModal', () => {
    it('renders the tutorial video inside a dialog when open', () => {
        const html = renderToString(
            <OrderingTutorialModal isOpen onClose={() => undefined} />,
        );

        expect(html).toContain('role="dialog"');
        expect(html).toContain('aria-modal="true"');
        expect(html).toContain('Tutorial pesan kue');
        expect(html).toContain('<video');
        expect(html).toContain('src="/videos/tutorial_pesan_kue_pacotta.mp4"');
        expect(html).toContain('controls');
        expect(html).toContain('preload="metadata"');
        expect(html).toContain('playsInline');
    });

    it('renders nothing when closed', () => {
        const html = renderToString(
            <OrderingTutorialModal isOpen={false} onClose={() => undefined} />,
        );

        expect(html).toBe('');
    });
});
