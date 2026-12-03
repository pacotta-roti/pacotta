// src/pages/auth/Login.tsx
import { Head, Link, router } from "@inertiajs/react";
import { ArrowRight } from "lucide-react";
import React, { useState } from "react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { AuthInput } from "@/components/ui/AuthInput";

interface LoginFormState {
    email: string;
    password: string;
}

interface LoginFormErrors {
    email?: string;
    password?: string;
}

export default function Login() {
    const [form, setForm] = useState<LoginFormState>({
        email: "",
        password: "",
    });
    const [errors, setErrors] = useState<LoginFormErrors>({});

    const updateField = <K extends keyof LoginFormState>(
        field: K,
        value: LoginFormState[K],
    ) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        if (errors[field]) {
            setErrors((prev) => ({ ...prev, [field]: undefined }));
        }
    };

    const validate = (): boolean => {
        const nextErrors: LoginFormErrors = {};
        if (!form.email.trim()) {
            nextErrors.email = "Email wajib diisi.";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
            nextErrors.email = "Format email tidak valid.";
        }

        if (!form.password) {
            nextErrors.password = "Sandi wajib diisi.";
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!validate()) return;

        // Ganti dengan Inertia useForm().post('/login') saat terhubung backend
        alert(`Berhasil masuk sebagai ${form.email} (data dummy)`);
        router.visit("/");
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
                    <AuthInput
                        id="login-email"
                        label="Email"
                        type="email"
                        autoComplete="email"
                        placeholder="nama@email.com"
                        value={form.email}
                        onChange={(e) => updateField("email", e.target.value)}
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
                            value={form.password}
                            onChange={(e) =>
                                updateField("password", e.target.value)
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
                        className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#D91B5C] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#BE164F] active:scale-[0.99]"
                    >
                        <span>Masuk</span>
                        <ArrowRight className="h-4 w-4" />
                    </button>

                    <p className="pt-2 text-center text-xs text-[#7A7275]">
                        Belum punya akun?{" "}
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
