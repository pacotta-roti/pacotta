import type { HTMLAttributes } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AdminPaginationProps extends HTMLAttributes<HTMLDivElement> {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
}

export function AdminPagination({
    currentPage,
    totalPages,
    onPageChange,
    className,
    ...props
}: AdminPaginationProps) {
    if (totalPages <= 1) return null;

    return (
        <div
            className={cn(
                'flex flex-col justify-between gap-4 sm:flex-row sm:items-center',
                className,
            )}
            {...props}
        >
            <div className="flex items-center gap-2 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                Halaman{' '}
                <span className="font-medium text-[#111827] dark:text-[#E5E7EB]">
                    {currentPage}
                </span>{' '}
                dari {totalPages}
            </div>
            <div className="flex items-center gap-1">
                <button
                    onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className={cn(
                        'flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm',
                        currentPage === 1
                            ? 'border-[#E5E7EB] text-[#9CA3AF] dark:border-[#374151] dark:text-[#6B7280]'
                            : 'border-[#D4C3B3] text-[#111827] hover:bg-[#8B4513] hover:text-white dark:border-[#374151] dark:text-[#E5E7EB] dark:hover:bg-[#8B4513]',
                    )}
                >
                    <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                    onClick={() =>
                        onPageChange(Math.min(totalPages, currentPage + 1))
                    }
                    disabled={currentPage === totalPages}
                    className={cn(
                        'flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm',
                        currentPage === totalPages
                            ? 'border-[#E5E7EB] text-[#9CA3AF] dark:border-[#374151] dark:text-[#6B7280]'
                            : 'border-[#D4C3B3] text-[#111827] hover:bg-[#8B4513] hover:text-white dark:border-[#374151] dark:text-[#E5E7EB] dark:hover:bg-[#8B4513]',
                    )}
                >
                    <ChevronRight className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}
