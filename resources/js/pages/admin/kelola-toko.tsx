import { Head } from '@inertiajs/react';
import React from 'react';
import AdminLayout from '@/components/layout/AdminLayout';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { dummyStore, dummyProducts } from '@/data/dummy';

export default function AdminKelolaToko() {
    const [activeTab, setActiveTab] = React.useState<'info' | 'products'>(
        'info',
    );

    return (
        <AdminLayout>
            <Head title="Kelola Toko - Admin" />
            <div className="max-w-4xl space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-[#111827]">
                        Kelola Toko
                    </h1>
                    <p className="text-[#6B7280]">
                        Atur informasi toko dan produk yang dijual.
                    </p>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-[#D4C3B3]">
                    <button
                        onClick={() => setActiveTab('info')}
                        className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
                            activeTab === 'info'
                                ? 'border-[#8B4513] text-[#8B4513]'
                                : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                        }`}
                    >
                        Informasi Toko
                    </button>
                    <button
                        onClick={() => setActiveTab('products')}
                        className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
                            activeTab === 'products'
                                ? 'border-[#8B4513] text-[#8B4513]'
                                : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                        }`}
                    >
                        Kelola Produk ({dummyProducts.length})
                    </button>
                </div>

                {/* Info Tab */}
                {activeTab === 'info' && (
                    <Card>
                        <form className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Input
                                    label="Nama Toko"
                                    defaultValue={dummyStore.name}
                                />
                                <Input
                                    label="Telepon"
                                    defaultValue={dummyStore.phone}
                                />
                            </div>
                            <Input
                                label="Email"
                                defaultValue={dummyStore.email}
                            />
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
                                    className="rounded border-[#D4C3B3] text-[#8B4513] focus:ring-[#8B4513]"
                                />
                                <label
                                    htmlFor="isActive"
                                    className="text-sm text-[#111827]"
                                >
                                    Toko aktif
                                </label>
                            </div>
                            <Button type="submit">Simpan Perubahan</Button>
                        </form>
                    </Card>
                )}

                {/* Products Tab */}
                {activeTab === 'products' && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-[#111827]">
                                Daftar Produk
                            </h2>
                            <Button variant="primary" size="sm">
                                + Tambah Produk
                            </Button>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {dummyProducts.map((product) => (
                                <Card
                                    key={product.id}
                                    className="overflow-hidden"
                                >
                                    <div className="flex h-32 items-center justify-center bg-[#F5E6D3]">
                                        <span className="text-sm font-medium text-[#8B4513]">
                                            {product.name}
                                        </span>
                                    </div>
                                    <div className="space-y-2 p-4">
                                        <div className="flex items-start justify-between">
                                            <h3 className="font-semibold text-[#1B1B18]">
                                                {product.name}
                                            </h3>
                                            <span className="text-sm font-bold text-[#8B4513]">
                                                Rp{' '}
                                                {product.price.toLocaleString(
                                                    'id-ID',
                                                )}
                                            </span>
                                        </div>
                                        <p className="text-xs text-[#706F6C]">
                                            {product.category}
                                        </p>
                                        <div className="flex gap-2">
                                            {product.customizable && (
                                                <Badge
                                                    variant="success"
                                                    className="text-xs"
                                                >
                                                    Dapat Disesuaikan
                                                </Badge>
                                            )}
                                            <Badge
                                                variant="default"
                                                className="text-xs"
                                            >
                                                {product.customizable
                                                    ? 'Custom'
                                                    : 'Standar'}
                                            </Badge>
                                        </div>
                                        <div className="flex gap-2 pt-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="flex-1"
                                            >
                                                Edit
                                            </Button>
                                            <Button
                                                variant="danger"
                                                size="sm"
                                                className="flex-1"
                                            >
                                                Hapus
                                            </Button>
                                        </div>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}
