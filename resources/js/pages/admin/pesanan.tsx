import { Head } from '@inertiajs/react';
import React from 'react';
import AdminLayout from '@/components/layout/AdminLayout';
import { AdminSearchInput } from '@/components/admin/AdminSearchInput';
import { AdminTable } from '@/components/admin/AdminTable';
import { AdminPagination } from '@/components/admin/AdminPagination';
import { AdminOrderDetailModal } from '@/components/admin/AdminOrderDetailModal';
import { dummyOrders } from '@/data/dummy';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { Order, OrderStatus } from '@/types';

const statuses: OrderStatus[] = [
    'Dibuat',
    'Diterima',
    'Diproses',
    'Dikirim',
    'Diambil',
    'Selesai',
];

export default function AdminPesanan() {
    const [searchQuery, setSearchQuery] = React.useState('');
    const [statusFilter, setStatusFilter] = React.useState<OrderStatus | 'all'>(
        'all',
    );
    const [selectedOrder, setSelectedOrder] = React.useState<Order | null>(
        null,
    );
    const [isModalOpen, setIsModalOpen] = React.useState(false);

    const filteredOrders = dummyOrders.filter((order) => {
        const matchesSearch =
            order.orderNumber
                .toLowerCase()
                .includes(searchQuery.toLowerCase()) ||
            order.customerName
                .toLowerCase()
                .includes(searchQuery.toLowerCase());
        const matchesStatus =
            statusFilter === 'all' || order.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const handleStatusChange = (orderId: string, newStatus: OrderStatus) => {
        console.log(
            `Order ${orderId} status changed to ${newStatus} (data dummy)`,
        );
        // Dummy action - would call API in real implementation
    };

    const handleViewDetail = (order: Order) => {
        setSelectedOrder(order);
        setIsModalOpen(true);
    };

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
                        <h1 className="text-2xl font-bold text-[#111827]">
                            Daftar Pesanan
                        </h1>
                        <p className="text-[#6B7280]">
                            Kelola semua pesanan masuk dari pelanggan.
                        </p>
                    </div>
                    <div className="w-full sm:w-80">
                        <AdminSearchInput
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>

                {/* Status Filter */}
                <div className="flex flex-wrap gap-2">
                    <Button
                        variant={statusFilter === 'all' ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => setStatusFilter('all')}
                    >
                        Semua
                    </Button>
                    {statuses.map((status) => (
                        <Button
                            key={status}
                            variant={
                                statusFilter === status ? 'primary' : 'outline'
                            }
                            size="sm"
                            onClick={() => setStatusFilter(status)}
                        >
                            {status}
                        </Button>
                    ))}
                </div>

                <AdminTable
                    columns={columns}
                    data={filteredOrders}
                    rowActions={(order) => (
                        <div className="flex items-center gap-2">
                            <Badge variant={order.status.toLowerCase() as any}>
                                {order.status}
                            </Badge>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleViewDetail(order as Order)}
                            >
                                Detail
                            </Button>
                        </div>
                    )}
                />

                <AdminPagination
                    currentPage={1}
                    totalPages={1}
                    onPageChange={() => {}}
                />

                <AdminOrderDetailModal
                    order={selectedOrder}
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onStatusChange={handleStatusChange}
                />
            </div>
        </AdminLayout>
    );
}
