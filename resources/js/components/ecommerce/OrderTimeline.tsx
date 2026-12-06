import type { OrderStatus } from "@/types";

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
    const normalizedStatus = currentStatus.toLowerCase();
    const isCancelledOrRejected =
        normalizedStatus === "dibatalkan" || normalizedStatus === "ditolak";

    if (isCancelledOrRejected) {
        const rightLabel =
            cancellationLabel ??
            (normalizedStatus === "ditolak"
                ? "Dibatalkan oleh admin"
                : "Dibatalkan");

        return (
            <div className="mt-6 rounded-2xl border border-[#F3E8EC] bg-white px-6 py-8 sm:px-16 sm:py-9">
                <div className="relative mx-auto flex max-w-2xl items-start justify-between">
                    {/* Garis penghubung penuh di antara dua titik */}
                    <div className="absolute top-4 right-[25%] left-[25%] h-[2px] bg-[#E11D48]" />

                    {/* Langkah 1: Dibuat */}
                    <div className="relative z-10 flex w-1/2 flex-col items-center text-center">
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
                        <span className="mt-3 text-xs font-medium text-[#1B1B18]">
                            Dibuat
                        </span>
                    </div>

                    {/* Langkah 2: Status Pembatalan */}
                    <div className="relative z-10 flex w-1/2 flex-col items-center text-center">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E11D48] text-white shadow-xs">
                            <svg
                                className="h-3.5 w-3.5"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <line x1="18" y1="6" x2="6" y2="18" />
                                <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                        </div>
                        <span className="mt-3 text-xs font-bold text-[#E11D48]">
                            {rightLabel}
                        </span>
                    </div>
                </div>
            </div>
        );
    }

    const isDikirimOrDiambil =
        currentStatus === "Dikirim" || currentStatus === "Diambil";

    const steps: OrderTimelineStep[] = [
        { step: 1, label: "Dibuat", statusKey: "Dibuat" },
        { step: 2, label: "Diterima", statusKey: "Diterima" },
        { step: 3, label: "Diproses", statusKey: "Diproses" },
        {
            step: 4,
            label:
                isDikirimOrDiambil || currentStatus === "Selesai"
                    ? "Dikirim / diambil"
                    : "Dikirim / Siap Diambil",
            statusKey: isDikirimOrDiambil ? currentStatus : "Dikirim",
        },
        { step: 5, label: "Selesai", statusKey: "Selesai" },
    ];

    const activeStepIndex = steps.findIndex(
        (s) => s.statusKey.toLowerCase() === normalizedStatus,
    );

    return (
        <div className="mt-6 rounded-2xl border border-[#F3E8EC] bg-white px-4 py-7 sm:px-12 sm:py-8">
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
                                        ? "font-bold text-[#E11D48]"
                                        : idx === 1
                                          ? "font-bold text-[#1B1B18] sm:font-medium sm:text-[#706F6C]"
                                          : "font-medium text-[#706F6C]"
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
