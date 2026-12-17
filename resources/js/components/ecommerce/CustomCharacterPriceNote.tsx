// resources/js/components/ecommerce/CustomCharacterPriceNote.tsx
import { Info } from 'lucide-react';

import { CUSTOM_CHARACTER_PRICE_NOTE } from '@/lib/customCharacter';
import { cn } from '@/lib/utils';

interface CustomCharacterPriceNoteProps {
    className?: string;
}

export function CustomCharacterPriceNote({
    className,
}: CustomCharacterPriceNoteProps) {
    return (
        <p
            className={cn(
                'flex items-start gap-1.5 text-[10px] leading-relaxed text-[#9A9A9A]',
                className,
            )}
        >
            <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{CUSTOM_CHARACTER_PRICE_NOTE}</span>
        </p>
    );
}
