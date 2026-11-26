import { Head } from '@inertiajs/react';
import AdminLayout from '@/components/layout/AdminLayout';
import { AdminSearchInput } from '@/components/admin/AdminSearchInput';
import { AdminTable } from '@/components/admin/AdminTable';
import { AdminPagination } from '@/components/admin/AdminPagination';
import { dummyOrders } from '@/data/dummy';
import { Badge } from '@/components/ui/Badge';

export default function AdminPesanan() {
    const columns = [
        { key: 'orderNumber', label: 'Nomor Pesanan' },
        { key: 'customerName', label: 'Pelanggan' },
        { key: 'customerPhone', label: 'Telepon' },
        { key: 'status', label: 'Status' },
        { key: 'total', label: 'Total' },
        { key: 'paymentStatus', label: 'Pembayaran' },
    ];

    return (
        <AdminLayout>
            <Head title="Daftar Pesanan - Admin" />
            <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-[#111827] dark:text-[#E5E7EB]">
                            Daftar Pesanan
                        </h1>
                        <p className="text-[#6B7280] dark:text-[#9CA3AF]">
                            Kelola semua pesanan masuk dari pelanggan.
                        </p>
                    </div>
                    <div className="w-full sm:w-80">
                        <AdminSearchInput />
                    </div>
                </div>

                <AdminTable
                    columns={columns}
                    data={dummyOrders}
                    rowActions={(order) => (
                        <Badge variant={order.status.toLowerCase() as any}>
                            {order.status}
                        </Badge>
                    )}
                />

                <AdminPagination
                    currentPage={1}
                    totalPages={1}
                    onPageChange={() => {}}
                />
            </div>
        </AdminLayout>
    );
}
