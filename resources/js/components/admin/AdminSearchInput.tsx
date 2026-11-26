import type { InputHTMLAttributes } from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AdminSearchInputProps extends InputHTMLAttributes<HTMLInputElement> {
    placeholder?: string;
}

export function AdminSearchInput({
    className,
    placeholder = 'Cari...',
    ...props
}: AdminSearchInputProps) {
    return (
        <div className={cn('relative', className)}>
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280] dark:text-[#9CA3AF]" />
            <input
                type="text"
                placeholder={placeholder}
                className={cn(
                    'w-full rounded-md border border-[#D4C3B3] bg-[#FFFFFF] py-2 pr-3 pl-9 text-sm text-[#111827] focus:border-transparent focus:ring-2 focus:ring-[#8B4513] focus:outline-none dark:border-[#374151] dark:bg-[#1F2937] dark:text-[#E5E7EB]',
                    className,
                )}
                {...props}
            />
        </div>
    );
}
