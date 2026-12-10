import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Save, Trash2, UserRound } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { ConfirmDeleteAccountModal } from '@/components/popups/ConfirmDeleteAccountModal';
import { AuthInput } from '@/components/ui/AuthInput';
import type { Auth } from '@/types';

interface PengaturanAkunProps {
    auth: Auth;
    cartItemCount?: number;
    [key: string]: unknown;
}

export default function PengaturanAkun() {
    const page = usePage<PengaturanAkunProps>();
    const user = page.props.auth?.user ?? null;

    const profileForm = useForm({
        name: user?.name ?? '',
        email: user?.email ?? '',
        no_whatsapp: user?.no_whatsapp ?? '',
    });
    const passwordForm = useForm({
        current_password: '',
        password: '',
    });
    const [deleteConfirmationOpen, setDeleteConfirmationOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const deletingRef = useRef(false);
    const deleteButtonRef = useRef<HTMLButtonElement | null>(null);

    const handleProfileSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        profileForm.put('/akun/pengaturan', {
            preserveScroll: true,
        });
    };

    const handlePasswordSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        passwordForm.put('/akun/password', {
            preserveScroll: true,
            onSuccess: () => {
                passwordForm.reset('current_password', 'password');
            },
        });
    };

    const closeDeleteConfirmation = () => {
        if (deletingRef.current || deleting) return;

        setDeleteConfirmationOpen(false);
        setDeleteError(null);
        deleteButtonRef.current?.focus();
    };

    const openDeleteConfirmation = () => {
        setDeleteError(null);
        setDeleteConfirmationOpen(true);
    };

    const handleConfirmDelete = () => {
        if (deletingRef.current || deleting) return;

        deletingRef.current = true;
        setDeleting(true);
        setDeleteError(null);

        router.delete('/akun', {
            onSuccess: () => {
                setDeleteConfirmationOpen(false);
            },
            onError: () => {
                setDeleteError('Gagal menghapus akun. Silakan coba lagi.');
            },
            onFinish: () => {
                deletingRef.current = false;
                setDeleting(false);
            },
        });
    };

    if (!user) return null;

    return (
        <AppLayout cartItemCount={page.props.cartItemCount ?? 0}>
            <Head title="Pengaturan Akun — pacotta" />

            <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
                <header className="mb-7">
                    <div className="mb-3 flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#F3DCE4] bg-[#FDF2F5] text-[#D91B5C]">
                            <UserRound className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <p className="text-[10px] font-bold tracking-[0.12em] text-[#D91B5C] uppercase">
                            AKUN
                        </p>
                    </div>
                    <h1 className="text-[30px] leading-tight font-bold tracking-tight text-[#1E1E1E] sm:text-[34px]">
                        Pengaturan Akun
                    </h1>
                    <p className="mt-2 text-sm leading-relaxed text-[#7A7275]">
                        Perbarui biodata, keamanan, dan status akun Anda.
                    </p>
                </header>

                <div className="space-y-6">
                    <section className="rounded-3xl border border-[#F5ECEF] bg-white p-5 shadow-sm sm:p-7">
                        <div className="mb-5">
                            <h2 className="text-lg font-bold text-[#1E1E1E]">
                                Biodata
                            </h2>
                            <p className="mt-1 text-xs leading-relaxed text-[#7A7275]">
                                Nama, email, dan nomor WhatsApp yang terdaftar.
                            </p>
                        </div>

                        <form
                            onSubmit={handleProfileSubmit}
                            noValidate
                            className="space-y-4"
                        >
                            <AuthInput
                                id="pengaturan-nama"
                                label="Nama"
                                type="text"
                                autoComplete="name"
                                placeholder="Masukkan nama lengkap"
                                required
                                maxLength={100}
                                value={profileForm.data.name}
                                onChange={(event) =>
                                    profileForm.setData(
                                        'name',
                                        event.target.value,
                                    )
                                }
                                error={profileForm.errors.name}
                            />

                            <AuthInput
                                id="pengaturan-email"
                                label="Email"
                                type="email"
                                autoComplete="email"
                                placeholder="nama@email.com"
                                required
                                maxLength={255}
                                value={profileForm.data.email}
                                onChange={(event) =>
                                    profileForm.setData(
                                        'email',
                                        event.target.value,
                                    )
                                }
                                error={profileForm.errors.email}
                            />

                            <AuthInput
                                id="pengaturan-no-whatsapp"
                                label="Nomor WhatsApp"
                                type="tel"
                                autoComplete="tel"
                                placeholder="Contoh: 0812 3456 7890"
                                required
                                maxLength={20}
                                value={profileForm.data.no_whatsapp}
                                onChange={(event) =>
                                    profileForm.setData(
                                        'no_whatsapp',
                                        event.target.value,
                                    )
                                }
                                error={profileForm.errors.no_whatsapp}
                                helperText="Format internasional 6281234567890 juga diterima."
                            />

                            <div className="flex flex-col items-start justify-between gap-3 pt-1 sm:flex-row sm:items-center">
                                <div aria-live="polite">
                                    {profileForm.recentlySuccessful && (
                                        <p
                                            role="status"
                                            className="text-xs font-medium text-[#D91B5C]"
                                        >
                                            Biodata berhasil diperbarui.
                                        </p>
                                    )}
                                </div>
                                <button
                                    type="submit"
                                    disabled={profileForm.processing}
                                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D91B5C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE164F] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <Save
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        {profileForm.processing
                                            ? 'Menyimpan...'
                                            : 'Simpan perubahan'}
                                    </span>
                                </button>
                            </div>
                        </form>
                    </section>

                    <section className="rounded-3xl border border-[#F5ECEF] bg-white p-5 shadow-sm sm:p-7">
                        <div className="mb-5">
                            <h2 className="text-lg font-bold text-[#1E1E1E]">
                                Perbarui password
                            </h2>
                            <p className="mt-1 text-xs leading-relaxed text-[#7A7275]">
                                Masukkan password lama dan password baru.
                                Password baru minimal 8 karakter.
                            </p>
                        </div>

                        <form
                            onSubmit={handlePasswordSubmit}
                            noValidate
                            className="space-y-4"
                        >
                            <AuthInput
                                id="pengaturan-password-lama"
                                label="Password lama"
                                type="password"
                                autoComplete="current-password"
                                placeholder="Masukkan password lama"
                                required
                                value={passwordForm.data.current_password}
                                onChange={(event) =>
                                    passwordForm.setData(
                                        'current_password',
                                        event.target.value,
                                    )
                                }
                                error={passwordForm.errors.current_password}
                                showPasswordToggle
                            />

                            <AuthInput
                                id="pengaturan-password-baru"
                                label="Password baru"
                                type="password"
                                autoComplete="new-password"
                                placeholder="Masukkan password baru"
                                required
                                minLength={8}
                                value={passwordForm.data.password}
                                onChange={(event) =>
                                    passwordForm.setData(
                                        'password',
                                        event.target.value,
                                    )
                                }
                                error={passwordForm.errors.password}
                                showPasswordToggle
                            />

                            <div className="flex flex-col items-start justify-between gap-3 pt-1 sm:flex-row sm:items-center">
                                <div aria-live="polite">
                                    {passwordForm.recentlySuccessful && (
                                        <p
                                            role="status"
                                            className="text-xs font-medium text-[#D91B5C]"
                                        >
                                            Password berhasil diperbarui.
                                        </p>
                                    )}
                                </div>
                                <button
                                    type="submit"
                                    disabled={passwordForm.processing}
                                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D91B5C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE164F] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <Save
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        {passwordForm.processing
                                            ? 'Memproses...'
                                            : 'Perbarui password'}
                                    </span>
                                </button>
                            </div>
                        </form>
                    </section>

                    <section className="rounded-3xl border border-[#D91B5C]/30 bg-white p-5 shadow-sm sm:p-7">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div>
                                <h2 className="text-lg font-bold text-[#1E1E1E]">
                                    Hapus Akun
                                </h2>
                                <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#7A7275]">
                                    Akun akan dinonaktifkan dan Anda akan
                                    logout. Riwayat pesanan yang wajib disimpan
                                    tidak akan dihapus.
                                </p>
                            </div>
                            <button
                                ref={deleteButtonRef}
                                type="button"
                                onClick={openDeleteConfirmation}
                                disabled={deleting}
                                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D91B5C] bg-white px-4 py-2.5 text-sm font-semibold text-[#D91B5C] transition-colors hover:bg-[#FDF2F5] hover:text-[#BE164F] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <Trash2
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                />
                                <span>Hapus Akun</span>
                            </button>
                        </div>
                    </section>
                </div>
            </div>

            <ConfirmDeleteAccountModal
                isOpen={deleteConfirmationOpen}
                onClose={closeDeleteConfirmation}
                onConfirm={handleConfirmDelete}
                processing={deleting}
                error={deleteError}
            />
        </AppLayout>
    );
}
