import { Head } from '@inertiajs/react';
import React from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

type DeliveryOption = 'pickup' | 'delivery';

interface FormData {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    deliveryType: DeliveryOption;
    pickupDate: string;
    pickupTime: string;
    deliveryAddress: string;
    paymentMethod: 'tunai' | 'transfer' | 'e-wallet';
    notes: string;
}

export default function Pemesanan() {
    const [form, setForm] = React.useState<FormData>({
        customerName: '',
        customerPhone: '',
        customerEmail: '',
        deliveryType: 'pickup',
        pickupDate: '',
        pickupTime: '',
        deliveryAddress: '',
        paymentMethod: 'tunai',
        notes: '',
    });

    const [errors, setErrors] = React.useState<Record<string, string>>({});

    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!form.customerName.trim())
            newErrors.customerName = 'Nama wajib diisi';
        if (!form.customerPhone.trim())
            newErrors.customerPhone = 'Telepon wajib diisi';
        if (!form.customerEmail.trim())
            newErrors.customerEmail = 'Email wajib diisi';
        if (form.deliveryType === 'pickup') {
            if (!form.pickupDate)
                newErrors.pickupDate = 'Tanggal pickup wajib diisi';
            if (!form.pickupTime)
                newErrors.pickupTime = 'Waktu pickup wajib diisi';
        } else {
            if (!form.deliveryAddress.trim())
                newErrors.deliveryAddress = 'Alamat wajib diisi';
        }
        if (!form.paymentMethod)
            newErrors.paymentMethod = 'Metode pembayaran wajib dipilih';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (validate()) {
            alert('Pesanan berhasil dibuat (data dummy)');
        }
    };

    const deliveryOptions = [
        { value: 'pickup', label: 'Pickup di Toko' },
        { value: 'delivery', label: 'Pengiriman ke Alamat' },
    ];

    const paymentOptions = [
        { value: 'tunai', label: 'Tunai' },
        { value: 'transfer', label: 'Transfer Bank' },
        { value: 'e-wallet', label: 'E-Wallet' },
    ];

    return (
        <AppLayout>
            <Head title="Form Pemesanan" />
            <div className="space-y-8">
                <div className="flex flex-col gap-8 sm:flex-row">
                    <div className="flex-1 lg:w-3/4">
                        <h1 className="mb-2 text-3xl font-bold text-[#1B1B18]">
                            Form Pemesanan
                        </h1>
                        <p className="text-[#706F6C]">
                            Isi detail pesanan Anda di bawah ini.
                        </p>

                        <form
                            onSubmit={handleSubmit}
                            className="mt-6 space-y-6"
                        >
                            <Card>
                                <div className="p-6">
                                    <h2 className="mb-4 text-lg font-semibold text-[#1B1B18]">
                                        Data Pribadi
                                    </h2>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <Input
                                            label="Nama Lengkap"
                                            value={form.customerName}
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    customerName:
                                                        e.target.value,
                                                })
                                            }
                                            error={errors.customerName}
                                        />
                                        <Input
                                            label="Nomor Telepon"
                                            type="tel"
                                            value={form.customerPhone}
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    customerPhone:
                                                        e.target.value,
                                                })
                                            }
                                            error={errors.customerPhone}
                                        />
                                    </div>
                                    <Input
                                        label="Email"
                                        type="email"
                                        value={form.customerEmail}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                customerEmail: e.target.value,
                                            })
                                        }
                                        error={errors.customerEmail}
                                    />
                                </div>
                            </Card>

                            <Card>
                                <div className="p-6">
                                    <h2 className="mb-4 text-lg font-semibold text-[#1B1B18]">
                                        Opsi Pengiriman
                                    </h2>
                                    <div className="space-y-3">
                                        {deliveryOptions.map((option) => (
                                            <label
                                                key={option.value}
                                                className="flex cursor-pointer items-center gap-3"
                                            >
                                                <input
                                                    type="radio"
                                                    name="deliveryType"
                                                    value={option.value}
                                                    checked={
                                                        form.deliveryType ===
                                                        option.value
                                                    }
                                                    onChange={(e) =>
                                                        setForm({
                                                            ...form,
                                                            deliveryType: e
                                                                .target
                                                                .value as DeliveryOption,
                                                        })
                                                    }
                                                    className="rounded border-[#D4C3B3] text-[#8B4513] focus:ring-[#8B4513]"
                                                />
                                                <span className="font-medium text-[#1B1B18]">
                                                    {option.label}
                                                </span>
                                            </label>
                                        ))}
                                    </div>

                                    {form.deliveryType === 'pickup' && (
                                        <div className="mt-4 space-y-4">
                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <Input
                                                    label="Tanggal Pickup"
                                                    type="date"
                                                    value={form.pickupDate}
                                                    onChange={(e) =>
                                                        setForm({
                                                            ...form,
                                                            pickupDate:
                                                                e.target.value,
                                                        })
                                                    }
                                                    error={errors.pickupDate}
                                                />
                                                <Input
                                                    label="Waktu Pickup"
                                                    type="time"
                                                    value={form.pickupTime}
                                                    onChange={(e) =>
                                                        setForm({
                                                            ...form,
                                                            pickupTime:
                                                                e.target.value,
                                                        })
                                                    }
                                                    error={errors.pickupTime}
                                                />
                                            </div>
                                            <p className="text-sm text-[#706F6C]">
                                                Kami akan menyiapkan pesanan
                                                Anda sesuai jadwal yang dipilih.
                                            </p>
                                        </div>
                                    )}

                                    {form.deliveryType === 'delivery' && (
                                        <div className="mt-4">
                                            <Input
                                                label="Alamat Pengiriman"
                                                value={form.deliveryAddress}
                                                onChange={(e) =>
                                                    setForm({
                                                        ...form,
                                                        deliveryAddress:
                                                            e.target.value,
                                                    })
                                                }
                                                error={errors.deliveryAddress}
                                                helperText="Masukkan alamat lengkap dengan kode pos"
                                            />
                                        </div>
                                    )}
                                </div>
                            </Card>

                            <Card>
                                <div className="p-6">
                                    <h2 className="mb-4 text-lg font-semibold text-[#1B1B18]">
                                        Pembayaran
                                    </h2>
                                    <div className="space-y-3">
                                        {paymentOptions.map((option) => (
                                            <label
                                                key={option.value}
                                                className="flex cursor-pointer items-center gap-3"
                                            >
                                                <input
                                                    type="radio"
                                                    name="paymentMethod"
                                                    value={option.value}
                                                    checked={
                                                        form.paymentMethod ===
                                                        option.value
                                                    }
                                                    onChange={(e) =>
                                                        setForm({
                                                            ...form,
                                                            paymentMethod: e
                                                                .target
                                                                .value as FormData['paymentMethod'],
                                                        })
                                                    }
                                                    className="rounded border-[#D4C3B3] text-[#8B4513] focus:ring-[#8B4513]"
                                                />
                                                <span className="font-medium text-[#1B1B18]">
                                                    {option.label}
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </Card>

                            <div className="space-y-3">
                                <Input
                                    label="Catatan Tambahan (Opsional)"
                                    placeholder="Contoh: Tolong tambahkan tulisan ucapan..."
                                    value={form.notes}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            notes: e.target.value,
                                        })
                                    }
                                />
                                <Button
                                    variant="primary"
                                    type="submit"
                                    className="w-full py-3 text-lg"
                                >
                                    Buat Pesanan
                                </Button>
                            </div>
                        </form>
                    </div>

                    <div className="lg:w-1/4">
                        <Card>
                            <div className="p-6">
                                <h3 className="mb-4 font-semibold text-[#1B1B18]">
                                    Ringkasan Pesanan
                                </h3>
                                <div className="mb-6 space-y-3">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-[#706F6C]">
                                            Jumlah item
                                        </span>
                                        <span className="font-medium text-[#1B1B18]">
                                            3 item
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-[#706F6C]">
                                            Subtotal
                                        </span>
                                        <span className="font-medium text-[#1B1B18]">
                                            Rp 195.000
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-[#706F6C]">
                                            Pengiriman
                                        </span>
                                        <span className="font-medium text-[#1B1B18]">
                                            Gratis
                                        </span>
                                    </div>
                                    <div className="flex justify-between border-t pt-2 text-sm font-bold">
                                        <span className="text-[#1B1B18]">
                                            Total
                                        </span>
                                        <span className="text-[#8B4513]">
                                            Rp 195.000
                                        </span>
                                    </div>
                                </div>
                                <Badge variant="info" className="mb-4">
                                    Estimasi: 30-60 menit
                                </Badge>
                                <div className="space-y-2 text-sm text-[#706F6C]">
                                    <p>
                                        Pesanan akan diproses setelah pembayaran
                                        dikonfirmasi.
                                    </p>
                                    <p>
                                        Anda akan menerima notifikasi melalui
                                        email dan WhatsApp.
                                    </p>
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
