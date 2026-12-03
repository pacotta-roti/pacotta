// src/pages/admin/Login.tsx
import { Head, router } from "@inertiajs/react";
import { ArrowRight } from "lucide-react";
import React, { useState } from "react";

interface AdminLoginFormState {
    identifier: string;
    password: string;
}

interface AdminLoginProps {
    /** Opsional: menerima pesan error langsung dari validasi backend Laravel/Inertia */
    authError?: string;
}

/** Kredensial dummy untuk simulasi frontend sebelum tersambung ke backend */
const DUMMY_ADMIN_CREDENTIALS = {
    email: "admin@pacotta.id",
    username: "admin",
    password: "password123",
} as const;

export default function AdminLogin({ authError }: AdminLoginProps) {
    const [form, setForm] = useState<AdminLoginFormState>({
        identifier: "",
        password: "",
    });
    const [showPassword, setShowPassword] = useState(false);
    const [loginFailed, setLoginFailed] = useState<boolean>(Boolean(authError));
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleFieldChange = <K extends keyof AdminLoginFormState>(
        field: K,
        value: AdminLoginFormState[K],
    ) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        if (loginFailed) {
            setLoginFailed(false);
        }
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsSubmitting(true);

        const normalizedIdentifier = form.identifier.trim().toLowerCase();
        const isValidIdentifier =
            normalizedIdentifier === DUMMY_ADMIN_CREDENTIALS.email ||
            normalizedIdentifier === DUMMY_ADMIN_CREDENTIALS.username;
        const isValidPassword =
            form.password === DUMMY_ADMIN_CREDENTIALS.password;

        if (!isValidIdentifier || !isValidPassword) {
            setLoginFailed(true);
            setIsSubmitting(false);
            return;
        }

        setLoginFailed(false);
        setIsSubmitting(false);
        // Ganti dengan Inertia useForm().post('/admin/login') saat backend siap
        router.visit("/admin/dashboard");
    };

    const currentYear = new Date().getFullYear();

    return (
        <>
            <Head title="Masuk Admin — pacotta" />

            <div className="flex min-h-screen flex-col bg-white font-sans text-[#1E1E1E] antialiased">
                {/* Top Header Khusus Ruang Penjual */}
                <header className="w-full bg-white">
                    <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-5 sm:px-6 lg:h-[76px] lg:px-10">
                        <div className="flex items-baseline gap-4">
                            <span className="text-2xl font-bold tracking-tight text-[#1E1E1E]">
                                pacotta
                            </span>
                            <span className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
                                RUANG PENJUAL
                            </span>
                        </div>

                        <p className="hidden text-xs text-[#8A8A8E] sm:block">
                            Dibuat dengan hati. Dikelola sepenuh hati.
                        </p>
                    </div>
                </header>

                {/* Main Split Content */}
                <main className="mx-auto grid w-full max-w-[1280px] flex-1 grid-cols-1 items-stretch gap-8 px-5 pt-2 pb-10 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-10 lg:pb-12">
                    {/* Kolom Kiri (Desktop): Editorial Panel */}
                    <section className="hidden lg:col-span-6 lg:flex">
                        <div className="flex w-full flex-col justify-between rounded-[28px] bg-[#FDF2F5] p-9 xl:p-11">
                            <div>
                                <p className="text-[10px] font-bold tracking-[0.12em] text-[#D91B5C] uppercase">
                                    DI BALIK SETIAP CERITA MANIS
                                </p>

                                <h2 className="mt-4 text-[40px] leading-[1.14] font-normal tracking-tight text-[#1E1E1E] xl:text-[44px]">
                                    Dapur kecil.
                                    <br />
                                    Cerita yang besar.
                                </h2>

                                <p className="mt-4 text-sm leading-relaxed text-[#7A7275]">
                                    Satu tempat untuk merawat setiap pesanan,
                                    <br />
                                    dari keinginan pelanggan hingga gigitan
                                    pertama.
                                </p>

                                <div className="mt-8 overflow-hidden rounded-2xl bg-[#F4ECEA]">
                                    <img
                                        src="/images/strawberry-shortcake.png"
                                        alt="Kue artisan pacotta"
                                        className="aspect-[4/3] w-full object-cover"
                                    />
                                </div>
                            </div>

                            <div className="mt-8">
                                <p className="text-[10px] font-semibold tracking-[0.08em] text-[#8E8588] uppercase">
                                    DIPANGGANG SEGAR / DIBUAT SESUAI PESANAN
                                </p>
                                <p className="mt-2 text-lg font-medium text-[#1E1E1E]">
                                    Manisnya dibuat pelan-pelan.
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* Kolom Kanan: Form Login Admin */}
                    <section className="flex flex-col justify-between py-4 lg:col-span-6 lg:py-6">
                        <div className="mx-auto my-auto w-full max-w-[420px]">
                            <p className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
                                SELAMAT DATANG KEMBALI
                            </p>

                            <h1 className="mt-2.5 text-[30px] leading-[1.18] font-medium tracking-tight text-[#1E1E1E] sm:text-[32px]">
                                Masuk ke ruang admin.
                            </h1>

                            <p className="mt-2 text-sm text-[#7A7275]">
                                Kelola pesanan dan beri sentuhan personal.
                            </p>

                            <form
                                onSubmit={handleSubmit}
                                noValidate
                                className="mt-8 space-y-5"
                            >
                                {/* Username / Email */}
                                <div>
                                    <label
                                        htmlFor="admin-identifier"
                                        className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                                    >
                                        Username/Email
                                    </label>
                                    <input
                                        id="admin-identifier"
                                        type="text"
                                        autoComplete="username"
                                        placeholder="admin@pacotta.id"
                                        value={form.identifier}
                                        aria-invalid={loginFailed}
                                        onChange={(e) =>
                                            handleFieldChange(
                                                "identifier",
                                                e.target.value,
                                            )
                                        }
                                        className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#1E1E1E] transition-colors placeholder:text-[#9E9498] focus:outline-none ${
                                            loginFailed
                                                ? "border-[#D91B5C]/50 focus:border-[#D91B5C]"
                                                : "border-[#EDE6E8] focus:border-[#D91B5C]"
                                        }`}
                                    />
                                </div>

                                {/* Password */}
                                <div>
                                    <label
                                        htmlFor="admin-password"
                                        className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
                                    >
                                        Password
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="admin-password"
                                            type={
                                                showPassword
                                                    ? "text"
                                                    : "password"
                                            }
                                            autoComplete="current-password"
                                            placeholder="••••••••••••"
                                            value={form.password}
                                            aria-invalid={loginFailed}
                                            onChange={(e) =>
                                                handleFieldChange(
                                                    "password",
                                                    e.target.value,
                                                )
                                            }
                                            className={`w-full rounded-xl border bg-white py-3 pr-20 pl-4 text-sm text-[#1E1E1E] transition-colors placeholder:text-[#9E9498] focus:outline-none ${
                                                loginFailed
                                                    ? "border-[#D91B5C]/50 focus:border-[#D91B5C]"
                                                    : "border-[#EDE6E8] focus:border-[#D91B5C]"
                                            }`}
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowPassword((prev) => !prev)
                                            }
                                            className="absolute top-1/2 right-4 -translate-y-1/2 cursor-pointer text-xs font-medium text-[#7A7275] transition-colors hover:text-[#1E1E1E]"
                                        >
                                            {showPassword
                                                ? "Sembunyi"
                                                : "Lihat"}
                                        </button>
                                    </div>
                                </div>

                                {/* Submit Button */}
                                <div className="pt-1">
                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D91B5C] px-5 py-3.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#BE164F] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        <span>
                                            {isSubmitting
                                                ? "Memproses..."
                                                : "Masuk"}
                                        </span>
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </button>

                                    <p className="mt-3.5 text-[11px] text-[#8E8588]">
                                        Akses khusus tim Pacotta. Jaga
                                        kerahasiaan akunmu.
                                    </p>
                                </div>
                            </form>

                            {/* Kotak Error (Muncul Saat Login Gagal) */}
                            {loginFailed && (
                                <div
                                    role="alert"
                                    className="mt-8 rounded-2xl bg-[#FDF2F5] px-5 py-4"
                                >
                                    <p className="text-xs font-semibold text-[#D91B5C]">
                                        Login gagal
                                    </p>
                                    <p className="mt-1.5 text-xs leading-relaxed text-[#B52B56]">
                                        {authError ? (
                                            authError
                                        ) : (
                                            <>
                                                Username/email atau password
                                                tidak sesuai.
                                                <br />
                                                Periksa kembali, lalu coba masuk
                                                lagi.
                                            </>
                                        )}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Copyright Bawah Kolom Kanan */}
                        <footer className="mx-auto mt-10 w-full max-w-[420px] lg:mt-0">
                            <p className="text-[11px] text-[#9A9A9A]">
                                &copy; {currentYear} Pacotta · Ruang penjual
                            </p>
                        </footer>
                    </section>
                </main>
            </div>
        </>
    );
}
