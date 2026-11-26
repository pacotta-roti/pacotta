import type { OrderStatus } from '@/types';
import { cn } from '@/lib/utils';

const statuses: OrderStatus[] = [
    'Dibuat',
    'Diterima',
    'Diproses',
    'Dikirim',
    'Diambil',
    'Selesai',
];

const statusLabels: Record<OrderStatus, string> = {
    Dibuat: 'Pesanan Dibuat',
    Diterima: 'Pesanan Diterima',
    Diproses: 'Sedang Diproses',
    Dikirim: 'Sedang Dikirim',
    Diambil: 'Siap Diambil',
    Selesai: 'Pesanan Selesai',
};

interface OrderTimelineProps {
    currentStatus: OrderStatus;
    completedAt?: Record<OrderStatus, string>;
}

export function OrderTimeline({
    currentStatus,
    completedAt,
}: OrderTimelineProps) {
    const currentIndex = statuses.indexOf(currentStatus);

    return (
        <div className="relative">
            <div className="absolute top-4 bottom-4 left-3 w-px bg-[#D4C3B3]" />

            <div className="relative flex flex-col gap-4 px-3">
                {statuses.map((status, index) => {
                    const isCompleted = index <= currentIndex;
                    const isCurrent = index === currentIndex;

                    return (
                        <div key={status} className="flex items-center gap-3">
                            <div
                                className={cn(
                                    'relative flex h-6 w-6 items-center justify-center rounded-full border-2',
                                    isCompleted
                                        ? 'bg-[#8B4513]'
                                        : 'bg-[#D4C3B3]',
                                    isCurrent ? 'ring-2 ring-[#8B4513]' : '',
                                )}
                            >
                                {isCompleted ? (
                                    <svg
                                        className="h-3 w-3 text-white"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={3}
                                            d="M5 13l4 4L19 7"
                                        />
                                    </svg>
                                ) : null}
                            </div>
                            <div
                                className={cn(
                                    'text-sm',
                                    isCompleted
                                        ? 'font-medium text-[#8B4513]'
                                        : 'text-[#706F6C]',
                                )}
                            >
                                {statusLabels[status]}
                            </div>
                            {isCompleted && completedAt?.[status] && (
                                <span className="text-xs text-[#706F6C]">
                                    {completedAt[status]}
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
