// resources/js/components/ui/InfoTooltip.tsx
import { Info } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

interface InfoTooltipProps {
    label: string;
    content: string;
    className?: string;
}

export function InfoTooltip({ label, content, className }: InfoTooltipProps) {
    const [open, setOpen] = useState(false);
    const tooltipId = useId();
    const containerRef = useRef<HTMLSpanElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;

        const handlePointerDown = (event: PointerEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;

            setOpen(false);
            buttonRef.current?.focus();
        };

        document.addEventListener('pointerdown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

    return (
        <span
            ref={containerRef}
            className={cn('relative inline-flex shrink-0', className)}
        >
            <button
                ref={buttonRef}
                type="button"
                aria-label={`Info ${label}`}
                aria-expanded={open}
                aria-describedby={open ? tooltipId : undefined}
                onClick={() => setOpen((previous) => !previous)}
                className="flex h-4 w-4 items-center justify-center rounded-full border border-[#E2E2E2] text-[#8A8A8E] transition-colors hover:border-[#D91B5C] hover:text-[#D91B5C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D91B5C]"
            >
                <Info className="h-2.5 w-2.5" aria-hidden="true" />
            </button>

            {open && (
                <span
                    id={tooltipId}
                    role="tooltip"
                    className="absolute top-full left-1/2 z-30 mt-2 w-64 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-xl border border-[#F6E2E9] bg-white p-3 text-left text-[11px] leading-relaxed font-normal text-[#5F5A5C] shadow-[0_8px_24px_rgba(30,30,30,0.12)]"
                >
                    {content}
                </span>
            )}
        </span>
    );
}
