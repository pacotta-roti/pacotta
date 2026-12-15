import { router } from '@inertiajs/react';
import React, { useEffect, useState } from 'react';

interface FriendlyError {
    title: string;
    message: string;
}

function ErrorCard({
    error,
    onClose,
    onRetry,
}: {
    error: FriendlyError;
    onClose: () => void;
    onRetry: () => void;
}) {
    return (
        <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="app-error-title"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1.5px]"
        >
            <div className="w-full max-w-md rounded-[24px] border border-[#F5E3EA] bg-white p-6 shadow-xl sm:p-7">
                <p className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
                    PACOTTA
                </p>
                <h2
                    id="app-error-title"
                    className="mt-2 text-2xl font-semibold tracking-tight text-[#1E1E1E]"
                >
                    {error.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#52524E]">
                    {error.message}
                </p>

                <div className="mt-6 grid grid-cols-2 gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer rounded-xl border border-[#F3DCE4] bg-white py-3 text-xs font-semibold text-[#D91B5C] transition-colors hover:bg-[#FDF2F5]"
                    >
                        Tutup
                    </button>
                    <button
                        type="button"
                        onClick={onRetry}
                        className="cursor-pointer rounded-xl bg-[#D91B5C] py-3 text-xs font-semibold text-white transition-colors hover:bg-[#BE164F]"
                    >
                        Coba lagi
                    </button>
                </div>
            </div>
        </div>
    );
}

function FullPageError({ onRetry }: { onRetry: () => void }) {
    return (
        <main className="flex min-h-screen items-center justify-center bg-[#FFF9FB] p-4">
            <div className="w-full max-w-md rounded-[24px] border border-[#F5E3EA] bg-white p-6 text-center shadow-xl sm:p-8">
                <p className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
                    PACOTTA
                </p>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#1E1E1E]">
                    Website sedang bermasalah
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#52524E]">
                    Terjadi kesalahan saat menampilkan halaman. Coba muat ulang
                    website.
                </p>
                <button
                    type="button"
                    onClick={onRetry}
                    className="mt-6 w-full cursor-pointer rounded-xl bg-[#D91B5C] py-3 text-xs font-semibold text-white transition-colors hover:bg-[#BE164F]"
                >
                    Coba lagi
                </button>
            </div>
        </main>
    );
}

export class AppErrorBoundary extends React.Component<
    { children: React.ReactNode },
    { hasError: boolean }
> {
    state = { hasError: false };

    static getDerivedStateFromError(): { hasError: boolean } {
        return { hasError: true };
    }

    componentDidCatch(error: Error, info: React.ErrorInfo): void {
        console.error('Render error', error, info);
    }

    render(): React.ReactNode {
        if (this.state.hasError) {
            return (
                <FullPageError
                    onRetry={() => {
                        this.setState({ hasError: false });
                        window.location.reload();
                    }}
                />
            );
        }

        return this.props.children;
    }
}

export function AppErrorFeedback({ children }: { children: React.ReactNode }) {
    const [error, setError] = useState<FriendlyError | null>(null);

    useEffect(() => {
        const offNetworkError = router.on('networkError', () => {
            setError({
                title: 'Koneksi terputus',
                message:
                    'Website sedang bermasalah atau koneksi internet terputus. Periksa koneksi lalu coba lagi.',
            });

            // Cegah dialog error bawaan Inertia agar tidak dobel.
            return false;
        });

        const offHttpException = router.on('httpException', (event) => {
            const status = event.detail.response.status;

            // 4xx (validasi 422, 404, 419, ...) tetap ditangani alur Inertia
            // normal agar pesan validasi halaman tidak tertutup modal global.
            if (status < 500) return;

            setError({
                title: 'Website sedang bermasalah',
                message: 'Server sedang bermasalah. Coba beberapa saat lagi.',
            });

            return false;
        });

        return () => {
            offNetworkError();
            offHttpException();
        };
    }, []);

    return (
        <>
            {children}
            {error && (
                <ErrorCard
                    error={error}
                    onClose={() => setError(null)}
                    onRetry={() => {
                        setError(null);
                        router.reload();
                    }}
                />
            )}
        </>
    );
}
