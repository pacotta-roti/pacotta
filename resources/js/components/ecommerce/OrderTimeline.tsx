import type { OrderStatus } from '@/types';

export interface OrderTimelineStep {
    step: number;
    label: string;
    statusKey: string;
}

export interface OrderTimelineProps {
    currentStatus: OrderStatus;
    cancellationLabel?: string | null;
}

export function OrderTimeline({
    currentStatus,
    cancellationLabel = null,
}: OrderTimelineProps) {
    const isDikirimOrDiambil =
        currentStatus === 'Dikirim' || currentStatus === 'Diambil';

    const stepFourLabel =
        currentStatus === 'Dikirim'
            ? 'Dikirim'
            : currentStatus === 'Diambil'
              ? 'Siap Diambil'
              : 'Dikirim / Siap Diambil';

    const steps: OrderTimelineStep[] = [
        { step: 1, label: 'Dibuat', statusKey: 'Dibuat' },
        { step: 2, label: 'Diterima', statusKey: 'Diterima' },
        { step: 3, label: 'Diproses', statusKey: 'Diproses' },
        {
            step: 4,
            label: stepFourLabel,
            statusKey: isDikirimOrDiambil ? currentStatus : 'Dikirim',
        },
        { step: 5, label: 'Selesai', statusKey: 'Selesai' },
    ];

    const activeStepIndex = steps.findIndex(
        (s) => s.statusKey.toLowerCase() === currentStatus.toLowerCase(),
    );

    return (
        <div className="mt-6 rounded-2xl border border-[#F3E8EC] bg-white px-4 py-7 sm:px-12 sm:py-8">
            {cancellationLabel && (
                <p className="mb-4 text-center text-xs font-medium text-[#706F6C]">
                    {cancellationLabel}
                </p>
            )}

            <div className="relative flex items-start justify-between">
                <div className="absolute top-4 right-[10%] left-[10%] h-[2px] bg-[#FCE7F3]">
                    <div
                        className="h-full bg-[#E11D48] transition-all duration-300"
                        style={{
                            width: `${Math.max(0, activeStepIndex) * 25}%`,
                        }}
                    />
                </div>

                {steps.map((item, idx) => {
                    const isDone = idx <= activeStepIndex;
                    const isCurrent = idx === activeStepIndex;
                    return (
                        <div
                            key={item.step}
                            className="relative z-10 flex w-1/5 flex-col items-center text-center"
                        >
                            {isDone ? (
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E11D48] text-white shadow-xs">
                                    <svg
                                        className="h-4 w-4"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="3"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                </div>
                            ) : (
                                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#FCE7F3] bg-[#FFF5F7] text-xs font-semibold text-[#706F6C]">
                                    {item.step}
                                </div>
                            )}
                            <span
                                className={`mt-3 text-[10px] leading-tight sm:text-xs ${
                                    isCurrent
                                        ? 'font-bold text-[#E11D48]'
                                        : idx === 1
                                          ? 'font-bold text-[#1B1B18] sm:font-medium sm:text-[#706F6C]'
                                          : 'font-medium text-[#706F6C]'
                                }`}
                            >
                                {item.label}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
