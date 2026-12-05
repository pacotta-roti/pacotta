// src/pages/auth/Register.tsx
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import React from 'react';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { AuthInput } from '@/components/ui/AuthInput';

export default function Register() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        no_whatsapp: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        post('/register');
    };

    return (
        <>
            <Head title="Daftar — pacotta" />

            <AuthLayout
                title="Buat akun baru"
                subtitle="Simpan detailmu, pesan kue jadi lebih mudah."
                heroTitle={
                    <>
                        Sedikit manis,
                        <br />
                        banyak cerita.
                    </>
                }
                heroSubtitle={
                    <>
                        Kue artisan untuk merayakan hal-hal kecil.
                        <br />
                        Buat akun dan mulai cerita manismu bersama kami.
                    </>
                }
                showMobilePromoCard={false}
            >
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    <AuthInput
                        id="register-name"
                        label="Nama"
                        type="text"
                        autoComplete="name"
                        placeholder="Masukkan nama lengkap"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        error={errors.name}
                    />

                    <AuthInput
                        id="register-phone"
                        label="Nomor HP"
                        type="tel"
                        autoComplete="tel"
                        placeholder="Contoh: 0812 3456 7890"
                        value={data.no_whatsapp}
                        onChange={(e) => setData('no_whatsapp', e.target.value)}
                        error={errors.no_whatsapp}
                    />

                    <AuthInput
                        id="register-email"
                        label="Email"
                        type="email"
                        autoComplete="email"
                        placeholder="nama@email.com"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        error={errors.email}
                    />

                    <AuthInput
                        id="register-password"
                        label="Sandi"
                        type="password"
                        autoComplete="new-password"
                        placeholder="Buat sandi"
                        showPasswordToggle
                        helperText="Jangan bagikan sandimu kepada siapa pun."
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        error={errors.password}
                    />

                    <AuthInput
                        id="register-password-confirm"
                        label="Verifikasi sandi"
                        type="password"
                        autoComplete="new-password"
                        placeholder="Ulangi sandi"
                        showPasswordToggle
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
                        <span>{processing ? 'Memproses...' : 'Daftar'}</span>
                        <ArrowRight className="h-4 w-4" />
                    </button>

                    <p className="pt-2 text-center text-xs text-[#7A7275]">
                        Sudah punya akun?{' '}
                        <Link
                            href="/login"
                            className="font-semibold text-[#D91B5C] transition-colors hover:text-[#B5144B]"
                        >
                            Masuk
                        </Link>
                    </p>
                </form>
            </AuthLayout>
        </>
    );
}
