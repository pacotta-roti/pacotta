// src/pages/auth/Register.tsx
import { Head, Link, router } from "@inertiajs/react";
import { ArrowRight } from "lucide-react";
import React, { useState } from "react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { AuthInput } from "@/components/ui/AuthInput";

interface RegisterFormState {
    name: string;
    phone: string;
    email: string;
    password: string;
    passwordConfirmation: string;
}

interface RegisterFormErrors {
    name?: string;
    phone?: string;
    email?: string;
    password?: string;
    passwordConfirmation?: string;
}

export default function Register() {
    const [form, setForm] = useState<RegisterFormState>({
        name: "",
        phone: "",
        email: "",
        password: "",
        passwordConfirmation: "",
    });
    const [errors, setErrors] = useState<RegisterFormErrors>({});

    const updateField = <K extends keyof RegisterFormState>(
        field: K,
        value: RegisterFormState[K],
    ) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        if (errors[field]) {
            setErrors((prev) => ({ ...prev, [field]: undefined }));
        }
    };

    const validate = (): boolean => {
        const nextErrors: RegisterFormErrors = {};

        if (!form.name.trim()) {
            nextErrors.name = "Nama lengkap wajib diisi.";
        }

        const cleanedPhone = form.phone.replace(/\D/g, "");
        if (!cleanedPhone) {
            nextErrors.phone = "Nomor HP wajib diisi.";
        } else if (cleanedPhone.length < 9) {
            nextErrors.phone = "Nomor HP tidak valid.";
        }

        if (!form.email.trim()) {
            nextErrors.email = "Email wajib diisi.";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
            nextErrors.email = "Format email tidak valid.";
        }

        if (!form.password) {
            nextErrors.password = "Sandi wajib diisi.";
        } else if (form.password.length < 8) {
            nextErrors.password = "Sandi minimal 8 karakter.";
        }

        if (!form.passwordConfirmation) {
            nextErrors.passwordConfirmation = "Verifikasi sandi wajib diisi.";
        } else if (form.password !== form.passwordConfirmation) {
            nextErrors.passwordConfirmation = "Konfirmasi sandi tidak cocok.";
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!validate()) return;

        // Ganti dengan Inertia useForm().post('/register') saat terhubung backend
        alert(`Akun ${form.name} berhasil dibuat (data dummy)`);
        router.visit("/login");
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
                        value={form.name}
                        onChange={(e) => updateField("name", e.target.value)}
                        error={errors.name}
                    />

                    <AuthInput
                        id="register-phone"
                        label="Nomor HP"
                        type="tel"
                        autoComplete="tel"
                        placeholder="Contoh: 0812 3456 7890"
                        value={form.phone}
                        onChange={(e) => updateField("phone", e.target.value)}
                        error={errors.phone}
                    />

                    <AuthInput
                        id="register-email"
                        label="Email"
                        type="email"
                        autoComplete="email"
                        placeholder="nama@email.com"
                        value={form.email}
                        onChange={(e) => updateField("email", e.target.value)}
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
                        value={form.password}
                        onChange={(e) =>
                            updateField("password", e.target.value)
                        }
                        error={errors.password}
                    />

                    <AuthInput
                        id="register-password-confirm"
                        label="Verifikasi sandi"
                        type="password"
                        autoComplete="new-password"
                        placeholder="Ulangi sandi"
                        showPasswordToggle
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
                        <span>Daftar</span>
                        <ArrowRight className="h-4 w-4" />
                    </button>

                    <p className="pt-2 text-center text-xs text-[#7A7275]">
                        Sudah punya akun?{" "}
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
