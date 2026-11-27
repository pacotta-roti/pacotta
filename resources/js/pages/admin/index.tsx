import { Head } from '@inertiajs/react';
import React from 'react';
import AdminLayout from '@/components/layout/AdminLayout';
import { AdminStatCard } from '@/components/admin/AdminStatCard';
import { AdminTable } from '@/components/admin/AdminTable';
import { Button } from '@/components/ui/Button';
import { dummyOrders } from '@/data/dummy';
import { Badge } from '@/components/ui/Badge';
import type { Order } from '@/types';

export default function AdminDashboard() {
    const recentOrders = dummyOrders.slice(0, 5);

    const columns = [
        { key: 'orderNumber', label: 'Nomor Pesanan' },
        { key: 'customerName', label: 'Pelanggan' },
        { key: 'status', label: 'Status' },
        { key: 'total', label: 'Total' },
        { key: 'paymentStatus', label: 'Pembayaran' },
    ];

    return (
        <AdminLayout>
            <Head title="Dashboard Admin" />
            <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-[#111827]">
                            Dashboard Admin
                        </h1>
                        <p className="text-[#6B7280]">
                            Selamat datang di halaman administrasi toko.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={() => {
                                window.location.href = '/admin/pesanan';
                            }}
                        >
                            Kelola Pesanan
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                window.location.href = '/admin/toko';
                            }}
                        >
                            Kelola Toko
                        </Button>
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-4">
                    <AdminStatCard
                        title="Total Pesanan"
                        value={dummyOrders.length}
                        change={12}
                        changeLabel="dari bulan lalu"
                    />
                    <AdminStatCard
                        title="Pendapatan"
                        value={`Rp ${dummyOrders.reduce((sum, o) => sum + o.total, 0).toLocaleString('id-ID')}`}
                        change={8}
                        changeLabel="dari bulan lalu"
                    />
                    <AdminStatCard
                        title="Diproses"
                        value={
                            dummyOrders.filter((o) => o.status === 'Diproses')
                                .length
                        }
                        change={-5}
                        changeLabel="dari bulan lalu"
                    />
                    <AdminStatCard
                        title="Selesai"
                        value={
                            dummyOrders.filter((o) => o.status === 'Selesai')
                                .length
                        }
                        change={20}
                        changeLabel="dari bulan lalu"
                    />
                </div>

                <div>
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-[#111827]">
                            Pesanan Terbaru
                        </h2>
                        <a
                            href="/admin/pesanan"
                            className="text-sm font-medium text-[#8B4513] hover:underline"
                        >
                            Lihat Semua
                        </a>
                    </div>
                    <AdminTable
                        columns={columns}
                        data={recentOrders}
                        rowActions={(order) => (
                            <Badge
                                variant={
                                    (order as Order).status.toLowerCase() as any
                                }
                            >
                                {(order as Order).status}
                            </Badge>
                        )}
                    />
                </div>
            </div>
        </AdminLayout>
    );
}
