import type { Order, OrderStatus } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { OrderStatusBadge } from '@/components/ecommerce/OrderStatusBadge';

export interface AdminOrderDetailModalProps {
    order: Order | null;
    isOpen: boolean;
    onClose: () => void;
    onStatusChange: (orderId: string, newStatus: OrderStatus) => void;
}

const statusActions: Record<
    OrderStatus,
    { label: string; next: OrderStatus | null }[]
> = {
    Dibuat: [{ label: 'Terima Pesanan', next: 'Diterima' }],
    Diterima: [{ label: 'Proses Pesanan', next: 'Diproses' }],
    Diproses: [{ label: 'Kirim / Siap Diambil', next: 'Dikirim' }],
    Dikirim: [{ label: 'Selesaikan', next: 'Selesai' }],
    Diambil: [{ label: 'Selesaikan', next: 'Selesai' }],
    Selesai: [],
};

export function AdminOrderDetailModal({
    order,
    isOpen,
    onClose,
    onStatusChange,
}: AdminOrderDetailModalProps) {
    if (!order) return null;

    const actions = statusActions[order.status] || [];

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`Detail Pesanan ${order.orderNumber}`}
            size="lg"
        >
            <div className="space-y-4">
                {/* Customer Info */}
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <p className="text-sm font-medium text-[#6B7280]">
                            Pelanggan
                        </p>
                        <p className="font-medium text-[#111827]">
                            {order.customerName}
                        </p>
                    </div>
                    <div>
                        <p className="text-sm font-medium text-[#6B7280]">
                            Telepon
                        </p>
                        <p className="text-[#111827]">{order.customerPhone}</p>
                    </div>
                    <div>
                        <p className="text-sm font-medium text-[#6B7280]">
                            Email
                        </p>
                        <p className="text-[#111827]">{order.customerEmail}</p>
                    </div>
                    <div>
                        <p className="text-sm font-medium text-[#6B7280]">
                            Pengiriman
                        </p>
                        <p className="text-[#111827]">
                            {order.pickup
                                ? `Pickup: ${order.pickupDate} ${order.pickupTime}`
                                : order.deliveryAddress}
                        </p>
                    </div>
                </div>

                {/* Status & Payment */}
                <div className="flex flex-wrap items-center gap-4">
                    <div>
                        <p className="mb-1 text-sm font-medium text-[#6B7280]">
                            Status
                        </p>
                        <OrderStatusBadge status={order.status} />
                    </div>
                    <div>
                        <p className="mb-1 text-sm font-medium text-[#6B7280]">
                            Pembayaran
                        </p>
                        <Badge
                            variant={
                                order.paymentStatus === 'paid'
                                    ? 'success'
                                    : 'warning'
                            }
                        >
                            {order.paymentStatus === 'paid'
                                ? 'Dibayar'
                                : 'Belum Dibayar'}
                        </Badge>
                    </div>
                    <div>
                        <p className="mb-1 text-sm font-medium text-[#6B7280]">
                            Metode
                        </p>
                        <p className="text-[#111827] capitalize">
                            {order.paymentMethod}
                        </p>
                    </div>
                </div>

                {/* Total */}
                <div className="border-t border-[#D4C3B3] pt-4">
                    <div className="flex justify-between text-sm">
                        <span className="text-[#6B7280]">Total Pesanan</span>
                        <span className="font-bold text-[#8B4513]">
                            Rp {order.total.toLocaleString('id-ID')}
                        </span>
                    </div>
                    <div className="mt-1 flex justify-between text-sm">
                        <span className="text-[#6B7280]">Tanggal Pesanan</span>
                        <span className="text-[#111827]">
                            {new Date(order.createdAt).toLocaleString('id-ID')}
                        </span>
                    </div>
                </div>

                {/* Notes */}
                {order.notes && (
                    <div className="border-t border-[#D4C3B3] pt-4">
                        <p className="mb-1 text-sm font-medium text-[#6B7280]">
                            Catatan
                        </p>
                        <p className="text-[#111827]">{order.notes}</p>
                    </div>
                )}

                {/* Actions */}
                {actions.length > 0 && (
                    <div className="flex flex-wrap gap-2 border-t border-[#D4C3B3] pt-4">
                        {actions.map((action) => (
                            <Button
                                key={action.label}
                                variant="primary"
                                onClick={() => {
                                    if (action.next) {
                                        onStatusChange(order.id, action.next);
                                    }
                                    onClose();
                                }}
                            >
                                {action.label}
                            </Button>
                        ))}
                        {order.status === 'Dibuat' && (
                            <Button
                                variant="danger"
                                onClick={() => {
                                    onStatusChange(order.id, 'Selesai');
                                    onClose();
                                }}
                            >
                                Tolak Pesanan
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </Modal>
    );
}
