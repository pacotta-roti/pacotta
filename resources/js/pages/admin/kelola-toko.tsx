import { Head } from '@inertiajs/react';
import AdminLayout from '@/components/layout/AdminLayout';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { dummyStore } from '@/data/dummy';

export default function AdminKelolaToko() {
    return (
        <AdminLayout>
            <Head title="Kelola Toko - Admin" />
            <div className="max-w-2xl space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-[#111827] dark:text-[#E5E7EB]">
                        Kelola Toko
                    </h1>
                    <p className="text-[#6B7280] dark:text-[#9CA3AF]">
                        Atur informasi toko dan pengaturan toko Anda.
                    </p>
                </div>

                <Card>
                    <form className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2">
                            <Input
                                label="Nama Toko"
                                defaultValue={dummyStore.name}
                            />
                            <Input
                                label="Telepon"
                                defaultValue={dummyStore.phone}
                            />
                        </div>
                        <Input label="Email" defaultValue={dummyStore.email} />
                        <Input
                            label="Alamat"
                            defaultValue={dummyStore.address}
                        />
                        <Input
                            label="Jam Buka"
                            defaultValue={dummyStore.openingHours}
                        />
                        <div className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                id="isActive"
                                defaultChecked={dummyStore.isActive}
                                className="rounded border-[#D4C3B3] text-[#8B4513] focus:ring-[#8B4513] dark:border-[#374151] dark:bg-[#1F2937] dark:text-[#E5E7EB]"
                            />
                            <label
                                htmlFor="isActive"
                                className="text-sm text-[#111827] dark:text-[#E5E7EB]"
                            >
                                Toko aktif
                            </label>
                        </div>
                        <Button type="submit">Simpan Perubahan</Button>
                    </form>
                </Card>
            </div>
        </AdminLayout>
    );
}
