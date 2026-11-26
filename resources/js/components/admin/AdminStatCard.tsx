import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

export interface AdminStatCardProps extends HTMLAttributes<HTMLDivElement> {
    title: string;
    value: string | number;
    change?: number;
    changeLabel?: string;
}

export function AdminStatCard({
    className,
    title,
    value,
    change,
    changeLabel,
    ...props
}: AdminStatCardProps) {
    const isPositive = change !== undefined ? change >= 0 : true;
    const trendIcon = isPositive ? (
        <ArrowUpRight className="h-4 w-4" />
    ) : (
        <ArrowDownRight className="h-4 w-4" />
    );
    const trendColor = isPositive ? 'text-[#166534]' : 'text-[#991B1B]';

    return (
        <div
            className={cn(
                'rounded-xl border border-[#D4C3B3] bg-[#FFFFFF] p-6 dark:border-[#374151] dark:bg-[#1F2937]',
                className,
            )}
            {...props}
        >
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                        {title}
                    </p>
                    <p className="mt-1 text-2xl font-bold text-[#111827] dark:text-[#E5E7EB]">
                        {value}
                    </p>
                </div>
                {change !== undefined && (
                    <div className="flex items-center gap-1">
                        {trendIcon}
                        <p className={cn('text-sm font-medium', trendColor)}>
                            {change}% {changeLabel ?? 'change'}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
