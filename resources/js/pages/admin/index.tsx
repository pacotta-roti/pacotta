import { Head } from '@inertiajs/react';
import AdminLayout from '@/components/layout/AdminLayout';
import { AdminStatCard } from '@/components/admin/AdminStatCard';
import { AdminTable } from '@/components/admin/AdminTable';
import { dummyOrders } from '@/data/dummy';
import { Badge } from '@/components/ui/Badge';

export default function AdminDashboard() {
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
                <div>
                    <h1 className="text-2xl font-bold text-[#111827] dark:text-[#E5E7EB]">
                        Dashboard Admin
                    </h1>
                    <p className="text-[#6B7280] dark:text-[#9CA3AF]">
                        Selamat datang di halaman administrasi toko.
                    </p>
                </div>

                <div className="grid gap-4 md:grid-cols-4">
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
                    <h2 className="mb-4 text-lg font-semibold text-[#111827] dark:text-[#E5E7EB]">
                        Pesanan Terbaru
                    </h2>
                    <AdminTable
                        columns={columns}
                        data={dummyOrders}
                        rowActions={(order) => (
                            <Badge variant={order.status.toLowerCase() as any}>
                                {order.status}
                            </Badge>
                        )}
                    />
                </div>
            </div>
        </AdminLayout>
    );
}
