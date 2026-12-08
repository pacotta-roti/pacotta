// src/pages/admin/daftar-pesanan.tsx
import { Head, router, usePage } from '@inertiajs/react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { RejectOrderModal } from '@/components/popups/RejectOrderModal';
import { ShipOrderModal } from '@/components/popups/ShipOrderModal';
import { OrderDetailModal } from '@/components/popups/OrderDetailModal';
import { formatRupiah } from '@/data/dummy';
import { PopupDialog } from '@/components/popups/PopupDialog';

function formatRpNoSpace(amount: number): string {
  return `Rp${new Intl.NumberFormat('id-ID').format(amount)}`;
}

interface BackendOrderItem {
  item_id: string;
  menu_id: string;
  nama_menu: string;
  jumlah: number;
  catatan_item: string | null;
  harga_satuan: number;
  additional_items: Array<{
    additional_id: string;
    nama_item: string;
    jumlah: number;
    harga_satuan: number;
  }>;
  custom_karakter: {
    custom_id: string;
    foto_referensi_path: string | null;
    foto_referensi_url: string | null;
    catatan: string | null;
    harga_final: number | null;
    ditetapkan_pada: string | null;
    admin_id: number | null;
  } | null;
}

interface BackendOrder {
  id: string;
  order_number: string;
  status: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  delivery_type: 'delivery' | 'pick_up';
  delivery_address: string | null;
  tanggal_pelaksanaan: string;
  batas_pembayaran_pada: string;
  total_harga: number;
  biaya_pengiriman: number;
  catatan_penolakan: string | null;
  created_at: string | null;
  dibayar_pada: string | null;
  dibatalkan_pada: string | null;
  dibatalkan_oleh: string | null;
  admin_finalisasi_id: number | null;
  items: BackendOrderItem[];
}

interface DaftarPesananPageProps {
  orders: {
    data: BackendOrder[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    first_page_url: string;
    last_page_url: string;
    next_page_url: string | null;
    prev_page_url: string | null;
    path: string;
    from: number;
    to: number;
  };
  statuses: Record<string, string | null>;
  filters: { search?: string; status?: string };
}

type PageProps = DaftarPesananPageProps;

interface OrderActionProps {
  order: BackendOrder | null;
  onClose: () => void;
}

interface SetOngkirProps extends OrderActionProps {
  onSetOngkir: (orderId: string, biayaPengiriman: number) => void;
}

interface SetCustomHargaProps extends OrderActionProps {
  itemIndex: number;
  onSetCustomHarga: (
    orderId: string,
    itemId: string,
    hargaFinal: number,
  ) => void;
}

export default function DaftarPesanan() {
  const page = usePage() as unknown as {
    props: DaftarPesananPageProps;
  };

  const [orders, setOrders] = useState<BackendOrder[]>(
    page.props.orders.data,
  );
  const [searchQuery, setSearchQuery] = useState(
    page.props.filters.search ?? '',
  );
  const [statusFilter, setStatusFilter] = useState<string | null>(
    page.props.filters.status ?? null,
  );
  const [shipModalOrder, setShipModalOrder] = useState<BackendOrder | null>(
    null,
  );
  const [rejectModalOrder, setRejectModalOrder] = useState<BackendOrder | null>(
    null,
  );
  const [detailModalOrder, setDetailModalOrder] = useState<BackendOrder | null>(
    null,
  );
  const [ongkirModalOrder, setOngkirModalOrder] = useState<
    BackendOrder | null
  >(null);
  const [customHargaModal, setCustomHargaModal] = useState<{
    order: BackendOrder | null;
    itemIndex: number | null;
  }>({ order: null, itemIndex: null });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        order.customer_name.toLowerCase().includes(q) ||
        order.order_number.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === null || order.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, searchQuery, statusFilter]);

  const groupedOrders = useMemo(() => {
    const groups: {
      dateLabel: string;
      rows: BackendOrder[];
    }[] = [];
    for (const row of filteredOrders) {
      const dateLabel = row.created_at
        ? new Date(row.created_at).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })
        : 'Tanggal tidak diketahui';
      const existing = groups.find((g) => g.dateLabel === dateLabel);
      if (existing) {
        existing.rows.push(row);
      } else {
        groups.push({ dateLabel, rows: [row] });
      }
    }
    return groups;
  }, [filteredOrders]);

  const urgentOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status === 'Dibuat' &&
          o.batas_pembayaran_pada &&
          new Date(o.batas_pembayaran_pada) < new Date(Date.now() + 24 * 60 * 60 * 1000),
      ),
    [orders],
  );

  const kpiCards = useMemo(() => {
    const statusCount: Record<string, number> = {};
    for (const o of orders) {
      statusCount[o.status] = (statusCount[o.status] || 0) + 1;
    }
    return [
      {
        label: 'Dibuat',
        value: statusCount['Dibuat'] || 0,
        subtext: 'Perlu review admin',
        subColor: 'text-[#B45309]',
      },
      {
        label: 'Diterima',
        value: statusCount['Diterima'] || 0,
        subtext: 'Menunggu pembayaran',
        subColor: 'text-[#2563EB]',
      },
      {
        label: 'Menunggu Validasi',
        value: statusCount['Menunggu Validasi'] || 0,
        subtext: 'Cek bukti pembayaran',
        subColor: 'text-[#7C3AED]',
      },
      {
        label: 'Dibayar',
        value: statusCount['Dibayar'] || 0,
        subtext: 'Sudah lunas',
        subColor: 'text-[#16A34A]',
      },
      {
        label: 'Dibatalkan',
        value: statusCount['Ditolak'] || 0,
        subtext: 'Ditolak atau sistem',
        subColor: 'text-[#7A7275]',
      },
    ];
  }, [orders]);

  const handleSetujui = async (orderId: string) => {
    try {
      await router.post(`/admin/daftar-pesanan/${orderId}/setujui`, {}, {
        onSuccess: () => {
          showToast('Pesanan disetujui. Status: Diterima.');
          router.reload();
        },
        onError: (errors) => {
          showToast(
            errors.action?.[0] || 'Gagal menyetujui pesanan.',
          );
        },
      });
    } catch {
      showToast('Gagal menyetujui pesanan.');
    }
  };

  const handleTolak = async (orderId: string, alasan: string) => {
    try {
      await router.post(
        `/admin/daftar-pesanan/${orderId}/tolak`,
        { alasan_penolakan: alasan },
        {
          onSuccess: () => {
            showToast('Pesanan ditolak.');
            router.reload();
          },
          onError: (errors) => {
            showToast(
              errors.action?.[0] || 'Gagal menolak pesanan.',
            );
          },
        },
      );
    } catch {
      showToast('Gagal menolak pesanan.');
    }
  };

  const handleSetOngkir = async (
    orderId: string,
    biayaPengiriman: number,
  ) => {
    try {
      await router.post(
        `/admin/daftar-pesanan/${orderId}/ongkir`,
        { biaya_pengiriman: biayaPengiriman },
        {
          onSuccess: () => {
            showToast('Biaya pengiriman berhasil diatur.');
            router.reload();
          },
          onError: (errors) => {
            showToast(
              errors.biaya_pengiriman?.[0] ||
                'Gagal mengatur biaya pengiriman.',
            );
          },
        },
      );
    } catch {
      showToast('Gagal mengatur biaya pengiriman.');
    }
  };

  const handleSetCustomHarga = async (
    orderId: string,
    itemId: string,
    hargaFinal: number,
  ) => {
    try {
      await router.post(
        `/admin/daftar-pesanan/${orderId}/custom-harga`,
        { item_id: parseInt(itemId, 10), harga_final: hargaFinal },
        {
          onSuccess: () => {
            showToast('Harga custom karakter berhasil ditetapkan.');
            router.reload();
          },
          onError: (errors) => {
            showToast(
              errors.action?.[0] || 'Gagal menetapkan harga custom.',
            );
          },
        },
      );
    } catch {
      showToast('Gagal menetapkan harga custom.');
    }
  };

  const renderDesktopAction = (order: BackendOrder) => {
    if (order.status !== 'Dibuat') {
      return (
        <span className="text-[11px] text-[#7A7275]">
          {order.status === 'Diterima' ? 'Siap pembayaran' : order.status}
        </span>
      );
    }

    return (
      <div className="inline-flex items-center gap-2">
        <button
          type="button"
          aria-label={`Setujui ${order.order_number}`}
          onClick={() => handleSetujui(order.id)}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-[#D91B5C] text-white transition-colors hover:bg-[#BE164F]"
        >
          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
        </button>
        <button
          type="button"
          aria-label={`Tolak ${order.order_number}`}
          onClick={() => setRejectModalOrder(order)}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#EFE6E9] bg-white text-[#524E50] transition-colors hover:border-[#D91B5C]/40 hover:text-[#D91B5C]"
        >
          <X className="h-3.5 w-3.5" strokeWidth={2.2} />
        </button>
      </div>
    );
  };

  const renderMobileAction = (order: BackendOrder) => {
    if (order.status !== 'Dibuat') {
      return (
        <span className="text-xs text-[#7A7275]">
          {order.status === 'Diterima' ? 'Siap pembayaran' : order.status}
        </span>
      );
    }

    return (
      <div className="inline-flex items-center gap-2">
        <button
          type="button"
          aria-label={`Setujui ${order.order_number}`}
          onClick={() => handleSetujui(order.id)}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#D91B5C] text-white"
        >
          <Check className="h-4 w-4" strokeWidth={2.5} />
        </button>
        <button
          type="button"
          aria-label={`Tolak ${order.order_number}`}
          onClick={() => setRejectModalOrder(order)}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#F3DCE4] bg-white text-[#D91B5C]"
        >
          <X className="h-4 w-4" strokeWidth={2.2} />
        </button>
      </div>
    );
  };

  const ongkirLabel = (order: BackendOrder) => {
    if (order.delivery_type === 'pick_up') {
      return 'Gratis (Pick-up)';
    }
    return formatRupiah(order.biaya_pengiriman);
  };

  return (
    <AdminLayout activeSection="daftar-pesanan">
      <Head title="Daftar Pesanan — pacotta" />

      {toastMessage && (
        <div className="mb-4 rounded-2xl border border-[#F3DCE4] bg-[#FDF2F5] px-4 py-3 text-xs font-medium text-[#D91B5C]">
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <div>
          <p className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
            PESANAN / RINGKASAN
          </p>
          <h1 className="mt-2 text-[32px] leading-tight font-bold tracking-tight text-[#1E1E1E]">
            Setiap pesanan, satu cerita.
          </h1>
          <p className="mt-1.5 text-sm text-[#7A7275]">
            Kelola pembayaran dan proses pembuatan pesanan yang sudah
            ditinjwa admin.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="rounded-[20px] border border-[#F5ECEF] bg-white p-4 sm:p-5"
          >
            <p className="text-xs font-medium text-[#6E6A6C]">
              {card.label}
            </p>
            <p className="mt-2.5 text-[30px] leading-none font-bold text-[#1E1E1E] sm:text-[32px]">
              {card.value}
            </p>
            <p className={`mt-3 text-[11px] font-medium ${card.subColor}`}>
              {card.subtext}
            </p>
          </div>
        ))}
      </div>

      {/* Urgent Orders (Dibuat dengan deadline mendekat) */}
      <section className="mt-8">
        <div className="flex items-baseline justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#1E1E1E] sm:text-xl">
              Perlu Review Admin
            </h2>
            <p className="mt-0.5 text-xs text-[#8A8A8E]">
              Pesanan dengan status Dibuat yang belum ditinjwa admin.
            </p>
          </div>
          <span className="text-xs font-medium text-[#D91B5C]">
            {urgentOrders.length} pesanan
          </span>
        </div>

        {urgentOrders.length > 0 ? (
          <div className="mt-4 overflow-hidden rounded-[20px] border border-[#F6ECEF] bg-white">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[#FDF4F7] text-[11px] font-medium text-[#7A7275]">
                  <th className="px-4 py-3.5">ID</th>
                  <th className="px-4 py-3.5">Nama pembeli</th>
                  <th className="px-4 py-3.5">Tanggal pelaksanaan</th>
                  <th className="px-4 py-3.5">Total</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F7EEF1] text-xs">
                {urgentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-4 py-4 font-semibold whitespace-nowrap text-[#1E1E1E]">
                      {order.order_number}
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-[#1E1E1E]">
                        {order.customer_name}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-[#6E6A6C]">
                      {order.tanggal_pelaksanaan}
                    </td>
                    <td className="px-4 py-4 font-medium text-[#1E1E1E]">
                      {formatRpNoSpace(order.total_harga)}
                    </td>
                    <td className="px-4 py-4 text-right">
                      {renderDesktopAction(order)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-3 rounded-2xl border border-[#F6ECEF] bg-white px-5 py-4 text-xs text-[#8A8A8E]">
            Tidak ada pesanan yang perlu review admin saat ini.
          </div>
        )}
      </section>

      {/* Daftar Pesanan */}
      <section className="mt-8">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold text-[#1E1E1E] sm:text-xl">
            Daftar Pesanan
          </h2>
          <span className="text-xs text-[#D91B5C] lg:text-[#8A8A8E]">
            Semua pesanan
          </span>
        </div>

        {/* Search & Status Filter */}
        <div className="mt-3.5 flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#A39B9E]"
            />
            <input
              type="text"
              placeholder="Cari nama pembeli atau ID pesanan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-[#F5ECEF] bg-white py-3 pr-4 pl-10 text-xs text-[#1E1E1E] placeholder:text-[#A39B9E] focus:border-[#D91B5C] focus:outline-none"
            />
          </div>

          <div className="relative lg:w-[220px] lg:shrink-0">
            <select
              aria-label="Filter status daftar pesanan"
              value={statusFilter ?? ''}
              onChange={(e) => setStatusFilter(e.target.value || null)}
              className="w-full appearance-none rounded-xl border border-[#F5ECEF] bg-white px-4 py-3 pr-9 text-xs text-[#524E50] focus:border-[#D91B5C] focus:outline-none"
            >
              <option value="">Semua status</option>
              {Object.entries(page.props.statuses as Record<string, string | null>).map(([label, value]) => (
                <option key={value ?? label} value={value ?? ''}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8A8E]"
            />
          </div>
        </div>

        {/* Desktop Grouped Table */}
        <div className="mt-4 hidden overflow-hidden rounded-[20px] border border-[#F6ECEF] bg-white lg:block">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#FDF4F7] text-[11px] font-medium text-[#7A7275]">
                <th className="px-5 py-3.5">ID</th>
                <th className="px-5 py-3.5">Nama pembeli</th>
                <th className="px-5 py-3.5">Tanggal pelaksanaan</th>
                <th className="px-5 py-3.5">Total</th>
                <th className="px-5 py-3.5">Detail</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F7EEF1] text-xs">
              {groupedOrders.map((group) => (
                <React.Fragment key={group.dateLabel}>
                  <tr className="bg-[#FFFAFC]">
                    <td
                      colSpan={5}
                      className="px-5 py-2.5 text-[11px] font-semibold text-[#524E50]"
                    >
                      Dibuat {group.dateLabel}
                    </td>
                    <td className="px-5 py-2.5 text-right text-[11px] text-[#9A9A9A]">
                      {group.rows.length} pesanan
                    </td>
                  </tr>

                  {group.rows.map((order) => (
                    <tr
                      key={order.id}
                      className="align-middle hover:bg-[#FFFAFC]"
                    >
                      <td className="px-5 py-4 font-semibold whitespace-nowrap text-[#1E1E1E]">
                        {order.order_number}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#1E1E1E]">
                          {order.customer_name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#9A9A9A]">
                          {order.status}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-[#6E6A6C]">
                        {order.tanggal_pelaksanaan}
                      </td>
                      <td className="px-5 py-4 font-medium text-[#1E1E1E]">
                        {formatRpNoSpace(order.total_harga)}
                      </td>
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => setDetailModalOrder(order)}
                          className="cursor-pointer rounded-lg border border-[#F5E3EA] bg-white px-3.5 py-1.5 text-[11px] font-medium text-[#D91B5C] hover:bg-[#FDF2F5]"
                        >
                          Lihat detail
                        </button>
                      </td>
                      <td className="px-5 py-4 text-right">
                        {renderDesktopAction(order)}
                      </td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Grouped Cards */}
        <div className="mt-4 overflow-hidden rounded-[22px] border border-[#F5E3EA] bg-white lg:hidden">
          <div className="h-3 bg-[#FDF2F5]" />

          {groupedOrders.map((group) => (
            <div key={group.dateLabel}>
              <div className="flex items-center justify-between border-b border-[#F8EEF1] bg-[#FFFAFC] px-4 py-2.5 text-xs">
                <span className="font-semibold text-[#1E1E1E]">
                  Dibuat {group.dateLabel}
                </span>
                <span className="text-[11px] text-[#9A9A9A]">
                  {group.rows.length} pesanan
                </span>
              </div>

              <div className="divide-y divide-[#F8EEF1]">
                {group.rows.map((order) => (
                  <div key={order.id} className="p-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-bold text-[#D91B5C]">
                        {order.order_number}
                      </span>
                      <span className="text-sm font-bold text-[#1E1E1E]">
                        {formatRpNoSpace(order.total_harga)}
                      </span>
                    </div>

                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="text-sm font-semibold text-[#1E1E1E]">
                        {order.customer_name}
                      </span>
                      <span className="text-[11px] text-[#8A8A8E]">
                        {order.status}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-[#8A8A8E]">
                      {order.tanggal_pelaksanaan}
                    </p>

                    <div className="mt-3.5 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setDetailModalOrder(order)}
                        className="cursor-pointer rounded-xl border border-[#F3DCE4] bg-white px-4 py-2 text-xs font-semibold text-[#D91B5C]"
                      >
                        Lihat detail
                      </button>

                      {renderMobileAction(order)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Modals */}
      <RejectOrderModal
        order={rejectModalOrder as any}
        onClose={() => setRejectModalOrder(null)}
        onReject={handleTolak}
      />

      <ShipOrderModal
        order={shipModalOrder as any}
        onClose={() => setShipModalOrder(null)}
        onShip={() => {
          // Fulfillment di Phase 7
          showToast('Fitur pengiriman akan tersedia di fase berikutnya.');
        }}
      />

      <OrderDetailModal
        order={detailModalOrder as any}
        onClose={() => setDetailModalOrder(null)}
      />

      {/* Set Ongkir Modal */}
      {ongkirModalOrder && (
        <PopupDialog
          isOpen={Boolean(ongkirModalOrder)}
          onClose={() => setOngkirModalOrder(null)}
          labelledBy="set-ongkir-title"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const input = e.currentTarget.elements
                .namedItem('biaya_pengiriman') as HTMLInputElement;
              const value = parseInt(input.value, 10);
              if (isNaN(value) || value < 0) {
                showToast('Biaya pengiriman harus berupa angka >= 0.');
                return;
              }
              handleSetOngkir(ongkirModalOrder.id, value);
              setOngkirModalOrder(null);
            }}
            className="w-full rounded-[24px] border border-[#F5E3EA] bg-white p-6 shadow-xl sm:p-7"
          >
            <p className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
              BIAYA PENGIRIMAN
            </p>
            <h2 id="set-ongkir-title" className="mt-2 text-2xl font-semibold tracking-tight text-[#1E1E1E]">
              Atur Ongkir
            </h2>
            <p className="mt-1 text-xs text-[#8A8A8E]">
              {ongkirModalOrder.order_number} · {ongkirModalOrder.customer_name}
            </p>
            <div className="mt-5">
              <label
                htmlFor="ongkir-input"
                className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
              >
                Biaya pengiriman{' '}
                <span className="text-[#D91B5C]">*</span>
              </label>
              <input
                id="ongkir-input"
                type="number"
                min="0"
                value={ongkirModalOrder.biaya_pengiriman}
                onChange={(e) => {}}
                className="w-full rounded-2xl border border-[#F3DCE4] bg-white p-4 text-sm text-[#1E1E1E] placeholder:text-[#A39B9E] focus:border-[#D91B5C] focus:outline-none"
              />
              <p className="mt-2.5 text-[11px] text-[#8A8A8E]">
                Hanya berlaku untuk pesanan dengan opsi delivery.
              </p>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setOngkirModalOrder(null)}
                className="cursor-pointer rounded-xl border border-[#F3DCE4] bg-white py-3 text-xs font-semibold text-[#D91B5C] transition-colors hover:bg-[#FDF2F5]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-[#D91B5C] py-3 text-xs font-semibold text-white transition-colors hover:bg-[#BE164F]"
              >
                Simpan
              </button>
            </div>
          </form>
        </PopupDialog>
      )}

      {/* Set Custom Harga Modal */}
      {customHargaModal.order && customHargaModal.itemIndex !== null && (
        <PopupDialog
          isOpen={Boolean(customHargaModal.order)}
          onClose={() => setCustomHargaModal({ order: null, itemIndex: null })}
          labelledBy="set-custom-harga-title"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const input = e.currentTarget.elements.namedItem(
                'harga_final',
              ) as HTMLInputElement;
              const value = parseInt(input.value, 10);
              if (isNaN(value) || value < 0) {
                showToast('Harga harus berupa angka >= 0.');
                return;
              }
              const order = customHargaModal.order!;
              const itemIndex = customHargaModal.itemIndex!;
              const item = order.items[itemIndex];
              if (!item) return;
              handleSetCustomHarga(order.id, item.item_id, value);
              setCustomHargaModal({ order: null, itemIndex: null });
            }}
            className="w-full rounded-[24px] border border-[#F5E3EA] bg-white p-6 shadow-xl sm:p-7"
          >
            <p className="text-[10px] font-bold tracking-[0.1em] text-[#D91B5C] uppercase">
              HARGA CUSTOM KARAKTER
            </p>
            <h2 id="set-custom-harga-title" className="mt-2 text-2xl font-semibold tracking-tight text-[#1E1E1E]">
              Tetapkan Harga
            </h2>
            <p className="mt-1 text-xs text-[#8A8A8E]">
              {customHargaModal.order!.order_number} · {customHargaModal.order!.customer_name}
            </p>
            <div className="mt-5">
              <label
                htmlFor="custom-harga-input"
                className="mb-2 block text-xs font-semibold text-[#1E1E1E]"
              >
                Harga final custom karakter{' '}
                <span className="text-[#D91B5C]">*</span>
              </label>
              <input
                id="custom-harga-input"
                type="number"
                min="0"
                value={customHargaModal.order!.items[customHargaModal.itemIndex!].custom_karakter?.harga_final ?? 0}
                onChange={(e) => {}}
                className="w-full rounded-2xl border border-[#F3DCE4] bg-white p-4 text-sm text-[#1E1E1E] placeholder:text-[#A39B9E] focus:border-[#D91B5C] focus:outline-none"
              />
              <p className="mt-2.5 text-[11px] text-[#8A8A8E]">
                Isi 0 jika custom karakter gratis. Harga akan terkunci saat pesanan disetujui.
              </p>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  setCustomHargaModal({ order: null, itemIndex: null })
                }
                className="cursor-pointer rounded-xl border border-[#F3DCE4] bg-white py-3 text-xs font-semibold text-[#D91B5C] transition-colors hover:bg-[#FDF2F5]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-[#D91B5C] py-3 text-xs font-semibold text-white transition-colors hover:bg-[#BE164F]"
              >
                Simpan
              </button>
            </div>
          </form>
        </PopupDialog>
      )}
    </AdminLayout>
  );
}
