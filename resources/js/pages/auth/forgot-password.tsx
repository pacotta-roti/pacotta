// src/pages/auth/ForgotPassword.tsx
import { Head, Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import React, { useState } from 'react';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { AuthInput } from '@/components/ui/AuthInput';

export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState<string | undefined>(undefined);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setStatusMessage(null);

        if (!email.trim()) {
            setError('Email wajib diisi.');
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setError('Format email tidak valid.');
            return;
        }

        setError(undefined);
        // Ganti dengan Inertia useForm().post('/lupa-password') saat terhubung backend
        setStatusMessage(
            `Tautan pengaturan ulang sandi telah dikirim ke ${email}.`,
        );
    };

    return (
        <>
            <Head title="Lupa Password — pacotta" />

            <AuthLayout
                title="Lupa password?"
                subtitle="Masukkan email terdaftar untuk menerima tautan pengaturan ulang sandi."
                showMobilePromoCard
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
                        value={email}
                        onChange={(e) => {
                            setEmail(e.target.value);
                            if (error) setError(undefined);
                        }}
                        error={error}
                    />

                    <button
                        type="submit"
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#D91B5C] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#BE164F] active:scale-[0.99]"
                    >
                        <span>Kirim tautan reset</span>
                        <ArrowRight className="h-4 w-4" />
                    </button>

                    <p className="pt-1 text-center text-xs text-[#7A7275]">
                        Sudah ingat sandi?{' '}
                        <Link
                            href="/login"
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
