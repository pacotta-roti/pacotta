// src/pages/auth/ResetPassword.tsx
import { Head, Link, router } from "@inertiajs/react";
import { ArrowRight } from "lucide-react";
import React, { useState } from "react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { AuthInput } from "@/components/ui/AuthInput";

interface ResetPasswordProps {
    token?: string;
    email?: string;
}

interface ResetFormState {
    password: string;
    passwordConfirmation: string;
}

interface ResetFormErrors {
    password?: string;
    passwordConfirmation?: string;
}

export default function ResetPassword({
    token = "",
    email = "",
}: ResetPasswordProps) {
    const [form, setForm] = useState<ResetFormState>({
        password: "",
        passwordConfirmation: "",
    });
    const [errors, setErrors] = useState<ResetFormErrors>({});

    const updateField = <K extends keyof ResetFormState>(
        field: K,
        value: ResetFormState[K],
    ) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        if (errors[field]) {
            setErrors((prev) => ({ ...prev, [field]: undefined }));
        }
    };

    const validate = (): boolean => {
        const nextErrors: ResetFormErrors = {};

        if (!form.password) {
            nextErrors.password = "Password baru wajib diisi.";
        } else if (form.password.length < 8) {
            nextErrors.password = "Password minimal 8 karakter.";
        }

        if (!form.passwordConfirmation) {
            nextErrors.passwordConfirmation = "Validasi password wajib diisi.";
        } else if (form.password !== form.passwordConfirmation) {
            nextErrors.passwordConfirmation = "Validasi password tidak cocok.";
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!validate()) return;

        // Siap dikirim bersama `token` dan `email` via Inertia useForm().post('/reset-password')
        void token;
        void email;
        alert("Password berhasil diperbarui (data dummy)");
        router.visit("/login");
    };

    return (
        <>
            <Head title="Reset Password — pacotta" />

            <AuthLayout
                title="Reset password"
                subtitle="Masukkan password baru dan validasinya"
                showMobilePromoCard
            >
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    <AuthInput
                        id="reset-password"
                        label="Masukkan password baru"
                        type="password"
                        autoComplete="new-password"
                        placeholder="••••••••"
                        value={form.password}
                        onChange={(e) =>
                            updateField("password", e.target.value)
                        }
                        error={errors.password}
                    />

                    <AuthInput
                        id="reset-password-confirm"
                        label="Validasi password"
                        type="password"
                        autoComplete="new-password"
                        placeholder="••••••••"
                        value={form.passwordConfirmation}
                        onChange={(e) =>
                            updateField("passwordConfirmation", e.target.value)
                        }
                        error={errors.passwordConfirmation}
                    />

                    <button
                        type="submit"
                        className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#D91B5C] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#BE164F] active:scale-[0.99]"
                    >
                        <span>Kembali ke login</span>
                        <ArrowRight className="h-4 w-4" />
                    </button>

                    <p className="pt-2 text-center text-xs text-[#7A7275]">
                        Sudah ingat sandi?{" "}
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
