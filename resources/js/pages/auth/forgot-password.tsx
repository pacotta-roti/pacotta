// src/pages/auth/ForgotPassword.tsx
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import React, { useState } from 'react';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { AuthInput } from '@/components/ui/AuthInput';

interface ForgotPasswordProps {
    portal?: 'pembeli' | 'admin';
}

export default function ForgotPassword({
    portal = 'pembeli',
}: ForgotPasswordProps) {
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const endpoint =
        portal === 'admin' ? '/admin/lupa-password' : '/lupa-password';
    const loginUrl = portal === 'admin' ? '/admin/login' : '/login';

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setStatusMessage(null);

        post(endpoint, {
            onSuccess: () => {
                setStatusMessage(
                    'Jika email terdaftar dan aktif, tautan reset password telah dikirim.',
                );
            },
        });
    };

    return (
        <>
            <Head title="Lupa Password — pacotta" />

            <AuthLayout
                title="Lupa password?"
                subtitle="Masukkan email terdaftar untuk menerima tautan pengaturan ulang sandi."
                showMobilePromoCard
                portal={portal}
            >
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                    {statusMessage && (
                        <div className="rounded-2xl bg-[#FDF2F5] px-4 py-3 text-xs leading-relaxed font-medium text-[#D91B5C]">
                            {statusMessage}
                        </div>
                    )}

                    <AuthInput
                        id="forgot-email"
                        label="Email"
                        type="email"
                        autoComplete="email"
                        placeholder="nama@email.com"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        error={errors.email}
                    />

                    <button
                        type="submit"
                        disabled={processing}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#D91B5C] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#BE164F] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <span>
                            {processing ? 'Mengirim...' : 'Kirim tautan reset'}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                    </button>

                    <p className="pt-1 text-center text-xs text-[#7A7275]">
                        Sudah ingat sandi?{' '}
                        <Link
                            href={loginUrl}
                            className="font-semibold text-[#D91B5C] transition-colors hover:text-[#B5144B]"
                        >
                            Kembali masuk
                        </Link>
                    </p>
                </form>
            </AuthLayout>
        </>
    );
}
