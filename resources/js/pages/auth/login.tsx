// src/pages/auth/Login.tsx
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import React from 'react';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { AuthInput } from '@/components/ui/AuthInput';

export default function Login() {
    const { flash } = usePage<{
        flash?: { success?: string | null };
    }>().props;

    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
    });

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        post('/login', {
            onFinish: () => reset('password'),
        });
    };

    return (
        <>
            <Head title="Masuk — pacotta" />

            <AuthLayout
                title={
                    <>
                        Selamat datang
                        <br className="lg:hidden" /> kembali.
                    </>
                }
                subtitle="Masuk untuk melanjutkan momen manismu."
                showMobilePromoCard
            >
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    {flash?.success && (
                        <div className="rounded-2xl bg-[#FDF2F5] px-4 py-3 text-xs leading-relaxed font-medium text-[#D91B5C]">
                            {flash.success}
                        </div>
                    )}

                    <AuthInput
                        id="login-email"
                        label="Email"
                        type="email"
                        autoComplete="email"
                        placeholder="nama@email.com"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        error={errors.email}
                    />

                    <div>
                        <AuthInput
                            id="login-password"
                            label="Sandi"
                            type="password"
                            autoComplete="current-password"
                            placeholder="Masukkan sandi"
                            showPasswordToggle
                            value={data.password}
                            onChange={(e) =>
                                setData('password', e.target.value)
                            }
                            error={errors.password}
                        />

                        <div className="mt-2.5 text-right">
                            <Link
                                href="/lupa-password"
                                className="text-xs font-semibold text-[#D91B5C] transition-colors hover:text-[#B5144B]"
                            >
                                Lupa password
                            </Link>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#D91B5C] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#BE164F] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <span>{processing ? 'Memproses...' : 'Masuk'}</span>
                        <ArrowRight className="h-4 w-4" />
                    </button>

                    <p className="pt-2 text-center text-xs text-[#7A7275]">
                        Belum punya akun?{' '}
                        <Link
                            href="/register"
                            className="font-semibold text-[#D91B5C] transition-colors hover:text-[#B5144B]"
                        >
                            Daftar sekarang
                        </Link>
                    </p>
                </form>
            </AuthLayout>
        </>
    );
}
