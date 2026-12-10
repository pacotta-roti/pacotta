// src/pages/auth/ResetPassword.tsx
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import React from 'react';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { AuthInput } from '@/components/ui/AuthInput';

interface ResetPasswordProps {
    token?: string;
    email?: string;
    portal?: 'pembeli' | 'admin';
}

export default function ResetPassword({
    token = '',
    email = '',
    portal = 'pembeli',
}: ResetPasswordProps) {
    const { data, setData, post, processing, errors } = useForm({
        email,
        token,
        password: '',
        password_confirmation: '',
    });

    const endpoint =
        portal === 'admin' ? '/admin/reset-password' : '/reset-password';
    const loginUrl = portal === 'admin' ? '/admin/login' : '/login';

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        post(endpoint);
    };

    return (
        <>
            <Head title="Reset Password — pacotta" />

            <AuthLayout
                title="Reset password"
                subtitle="Masukkan password baru dan validasinya"
                showMobilePromoCard
                portal={portal}
            >
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    {errors.email && (
                        <div className="rounded-2xl bg-[#FDF2F5] px-4 py-3 text-xs leading-relaxed font-medium text-[#D91B5C]">
                            {errors.email}
                        </div>
                    )}

                    <AuthInput
                        id="reset-password"
                        label="Masukkan password baru"
                        type="password"
                        autoComplete="new-password"
                        placeholder="••••••••"
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        error={errors.password}
                    />

                    <AuthInput
                        id="reset-password-confirm"
                        label="Validasi password"
                        type="password"
                        autoComplete="new-password"
                        placeholder="••••••••"
                        value={data.password_confirmation}
                        onChange={(e) =>
                            setData('password_confirmation', e.target.value)
                        }
                        error={errors.password_confirmation}
                    />

                    <button
                        type="submit"
                        disabled={processing}
                        className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#D91B5C] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#BE164F] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <span>
                            {processing
                                ? 'Menyimpan...'
                                : 'Simpan password baru'}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                    </button>

                    <p className="pt-2 text-center text-xs text-[#7A7275]">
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
