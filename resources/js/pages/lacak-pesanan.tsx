import { Head } from '@inertiajs/react';
import React from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { OrderTimeline } from '@/components/ecommerce/OrderTimeline';
import { OrderStatusBadge } from '@/components/ecommerce/OrderStatusBadge';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { dummyOrders } from '@/data/dummy';

export default function LacakPesanan() {
    const [searchOrder, setSearchOrder] = React.useState('');
    const [showResult, setShowResult] = React.useState(false);
    const [selectedOrder, setSelectedOrder] = React.useState<
        (typeof dummyOrders)[number] | null
    >(null);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        const order = dummyOrders.find(
            (o) => o.orderNumber === searchOrder.toUpperCase(),
        );
        if (order) {
            setSelectedOrder(order);
            setShowResult(true);
        } else {
            alert('Pesanan tidak ditemukan. Periksa kembali nomor pesanan.');
        }
    };

    const completedAt: Record<string, string> = {
        Dibuat: '24 Nov 2024, 08:30',
        Diterima: '24 Nov 2024, 09:15',
    };

    return (
        <AppLayout>
            <Head title="Lacak Pesanan" />
            <div className="space-y-8">
                <div className="mx-auto max-w-2xl">
                    <h1 className="mb-2 text-3xl font-bold text-[#1B1B18]">
                        Lacak Pesanan
                    </h1>
                    <p className="text-[#706F6C]">
                        Masukkan nomor pesanan untuk melihat status pengiriman.
                    </p>

                    <Card>
                        <div className="p-6">
                            <form
                                onSubmit={handleSearch}
                                className="flex flex-col gap-3 sm:flex-row"
                            >
                                <Input
                                    label="Nomor Pesanan"
                                    placeholder="Contoh: PC-261124-018"
                                    value={searchOrder}
                                    onChange={(e) =>
                                        setSearchOrder(e.target.value)
                                    }
                                    className="flex-1"
                                />
                                <Button variant="primary" type="submit">
                                    Cari
                                </Button>
                            </form>
                        </div>
                    </Card>

                    {showResult && selectedOrder && (
                        <div className="space-y-6">
                            <Card className="p-6">
                                <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                    <div>
                                        <h2 className="text-xl font-bold text-[#1B1B18]">
                                            Pesanan #{selectedOrder.orderNumber}
                                        </h2>
                                        <p className="text-[#706F6C]">
                                            {selectedOrder.customerName} •{' '}
                                            {selectedOrder.customerPhone}
                                        </p>
                                    </div>
                                    <div className="flex items-end gap-2">
                                        <OrderStatusBadge
                                            status={selectedOrder.status}
                                        />
                                        <span className="text-sm font-medium text-[#1B1B18]">
                                            {selectedOrder.paymentStatus ===
                                            'paid'
                                                ? 'Dibayar'
                                                : 'Belum Dibayar'}
                                        </span>
                                    </div>
                                </div>

                                <div className="grid gap-6 sm:grid-cols-3">
                                    <div className="rounded-lg border border-[#D4C3B3] bg-[#F5E6D3] p-4">
                                        <p className="mb-1 text-sm font-medium text-[#4A2C1A]">
                                            Total
                                        </p>
                                        <p className="text-lg font-bold text-[#1B1B18]">
                                            Rp{' '}
                                            {selectedOrder.total.toLocaleString(
                                                'id-ID',
                                            )}
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-[#BFDBFE] bg-[#DBEAFE] p-4">
                                        <p className="mb-1 text-sm font-medium text-[#1E40AF]">
                                            Metode Pembayaran
                                        </p>
                                        <p className="text-lg font-bold text-[#1B1B18]">
                                            {selectedOrder.paymentMethod
                                                .charAt(0)
                                                .toUpperCase() +
                                                selectedOrder.paymentMethod.slice(
                                                    1,
                                                )}
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-[#FCE7F3] bg-[#FCE7F3] p-4">
                                        <p className="mb-1 text-sm font-medium text-[#9D174D]">
                                            Tanggal
                                        </p>
                                        <p className="text-lg font-bold text-[#1B1B18]">
                                            {new Date(
                                                selectedOrder.createdAt,
                                            ).toLocaleDateString('id-ID')}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-6">
                                    <h3 className="mb-3 text-lg font-semibold text-[#1B1B18]">
                                        Status Pesanan
                                    </h3>
                                    <OrderTimeline
                                        currentStatus={selectedOrder.status}
                                        completedAt={
                                            completedAt as Record<
                                                import('@/types').OrderStatus,
                                                string
                                            >
                                        }
                                    />
                                </div>
                            </Card>

                            <div className="rounded-xl border border-[#D4C3B3] bg-[#F5E6D3] p-6">
                                <h3 className="mb-3 font-semibold text-[#4A2C1A]">
                                    Detail Item Pesanan
                                </h3>
                                <p className="text-sm text-[#4A2C1A]">
                                    Detail item akan ditampilkan setelah
                                    integrasi dengan database.
                                </p>
                            </div>
                        </div>
                    )}

                    {!showResult && (
                        <div className="rounded-xl border border-[#D4C3B3] bg-[#F5E6D3] p-8 text-center">
                            <p className="mb-4 text-[#4A2C1A]">
                                Contoh nomor pesanan yang valid:
                            </p>
                            <div className="flex flex-wrap justify-center gap-2">
                                {dummyOrders.map((order) => (
                                    <span
                                        key={order.orderNumber}
                                        className="rounded-md bg-[#FFFFFF] px-3 py-1 text-sm font-medium text-[#8B4513]"
                                    >
                                        {order.orderNumber}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
