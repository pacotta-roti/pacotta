<?php

namespace Database\Seeders;

use App\Models\CustomKarakter;
use App\Models\ItemPesanan;
use App\Models\Menu;
use App\Models\Pembayaran;
use App\Models\Pesanan;
use App\Models\RiwayatStatusPesanan;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * Fixture khusus pengujian manual QA.
 *
 * Tidak dipanggil oleh DatabaseSeeder. Jalankan manual pada database uji:
 *
 *   php artisan db:seed --class=QaFixtureSeeder --env=qa
 *
 * Seeder idempoten: dapat dijalankan ulang untuk mengembalikan pesanan
 * fixture ke keadaan awal setelah skenario scheduler/validasi dijalankan.
 *
 * Akun uji (semua password: "password"):
 * - pembeli.qa@pacotta.test          (pembeli aktif)
 * - pembeli.nonaktif@pacotta.test    (pembeli nonaktif)
 * - admin.qa@pacotta.test            (admin aktif)
 * - admin.nonaktif@pacotta.test      (admin nonaktif)
 *
 * Akun admin utama dari .env.qa tetap dibuat oleh AdminUserSeeder.
 */
class QaFixtureSeeder extends Seeder
{
    private const PASSWORD = 'password';

    private const PNG_1PX = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

    public function run(): void
    {
        $buyer = $this->user('pembeli.qa@pacotta.test', 'Pembeli QA', '6281234567890', false, true);
        $this->user('pembeli.nonaktif@pacotta.test', 'Pembeli Nonaktif QA', '6281234567891', false, false);
        $this->user('admin.qa@pacotta.test', 'Admin QA', '6281234567892', true, true);
        $this->user('admin.nonaktif@pacotta.test', 'Admin Nonaktif QA', '6281234567893', true, false);

        $this->berkasUji();

        $menu = Menu::query()->orderBy('menu_id')->firstOrFail();

        $pesanan = [
            'QA-DIBUAT-FUTURE' => $this->pesanan($buyer, 'QA-DIBUAT-FUTURE', [
                'status' => 'Dibuat',
                'batas_pembayaran_pada' => now()->addDays(2),
            ]),
            'QA-DIBUAT-EXPIRED' => $this->pesanan($buyer, 'QA-DIBUAT-EXPIRED', [
                'status' => 'Dibuat',
                'batas_pembayaran_pada' => now()->subHour(),
            ]),
            'QA-DITERIMA-FUTURE' => $this->pesanan($buyer, 'QA-DITERIMA-FUTURE', [
                'status' => 'Diterima',
                'batas_pembayaran_pada' => now()->addDay(),
                'difinalisasi_pada' => now(),
            ]),
            'QA-DITERIMA-EXPIRED-NOPROOF' => $this->pesanan($buyer, 'QA-DITERIMA-EXPIRED-NOPROOF', [
                'status' => 'Diterima',
                'batas_pembayaran_pada' => now()->subHour(),
                'difinalisasi_pada' => now()->subDay(),
            ]),
            'QA-DITERIMA-EXPIRED-ONTIME' => $this->pesanan($buyer, 'QA-DITERIMA-EXPIRED-ONTIME', [
                'status' => 'Diterima',
                'batas_pembayaran_pada' => now()->subHour(),
                'difinalisasi_pada' => now()->subDay(),
            ]),
            'QA-DITERIMA-EXPIRED-LATE' => $this->pesanan($buyer, 'QA-DITERIMA-EXPIRED-LATE', [
                'status' => 'Diterima',
                'batas_pembayaran_pada' => now()->subHour(),
                'difinalisasi_pada' => now()->subDay(),
            ]),
            'QA-DITERIMA-INVALID-PROOF' => $this->pesanan($buyer, 'QA-DITERIMA-INVALID-PROOF', [
                'status' => 'Diterima',
                'batas_pembayaran_pada' => now()->subHour(),
                'difinalisasi_pada' => now()->subDay(),
            ]),
            'QA-DIBATALKAN' => $this->pesanan($buyer, 'QA-DIBATALKAN', [
                'status' => 'Dibatalkan',
                'batas_pembayaran_pada' => now()->subHours(2),
                'dibatalkan_pada' => now()->subHour(),
                'dibatalkan_oleh' => 'Sistem',
                'alasan_pembatalan' => 'Batas waktu pembayaran terlewat.',
            ]),
            'QA-KIRIM-DELIVERY' => $this->pesanan($buyer, 'QA-KIRIM-DELIVERY', [
                'status' => 'Diproses',
                'batas_pembayaran_pada' => now()->addDay(),
                'dibayar_pada' => now()->subHour(),
                'difinalisasi_pada' => now()->subDay(),
            ]),
            'QA-KIRIM-PICKUP' => $this->pesanan($buyer, 'QA-KIRIM-PICKUP', [
                'status' => 'Diproses',
                'metode_pengambilan' => 'pick_up',
                'alamat_pengiriman' => null,
                'batas_pembayaran_pada' => now()->addDay(),
                'dibayar_pada' => now()->subHour(),
                'difinalisasi_pada' => now()->subDay(),
            ]),
            'QA-CUSTOM-MISSING-FILE' => $this->pesanan($buyer, 'QA-CUSTOM-MISSING-FILE', [
                'status' => 'Dibuat',
                'batas_pembayaran_pada' => now()->addDays(2),
            ]),
            'QA-BUKTI-MISSING-FILE' => $this->pesanan($buyer, 'QA-BUKTI-MISSING-FILE', [
                'status' => 'Diterima',
                'batas_pembayaran_pada' => now()->addDay(),
                'difinalisasi_pada' => now(),
            ]),
            'QA-CATATAN-PANJANG' => $this->pesanan($buyer, 'QA-CATATAN-PANJANG', [
                'status' => 'Dibuat',
                'batas_pembayaran_pada' => now()->addDays(2),
            ]),
            'QA-DIBAYAR' => $this->pesanan($buyer, 'QA-DIBAYAR', [
                'status' => 'Dibayar',
                'batas_pembayaran_pada' => now()->addDay(),
                'dibayar_pada' => now()->subHours(2),
                'difinalisasi_pada' => now()->subDay(),
            ]),
        ];

        $item = [];

        foreach ($pesanan as $nomor => $order) {
            $item[$nomor] = ItemPesanan::query()->firstOrCreate(
                ['pesanan_id' => $order->pesanan_id],
                [
                    'menu_id' => $menu->menu_id,
                    'jumlah' => 1,
                    'catatan_item' => null,
                    'harga_satuan' => $menu->harga_dasar,
                    'nama_menu_snapshot' => $menu->nama_menu,
                ],
            );
        }

        $this->custom($item['QA-DIBUAT-FUTURE'], 'custom-karakter/qa/referensi-valid.png', 'Tema bunga, warna pink pastel.');
        $this->custom($item['QA-CUSTOM-MISSING-FILE'], 'custom-karakter/qa/tidak-ada.png', 'File referensi sengaja dihapus.');
        $this->custom(
            $item['QA-CATATAN-PANJANG'],
            'custom-karakter/qa/referensi-valid.png',
            '<script>alert("QA")</script> '.str_repeat('Catatan panjang QA. ', 500),
        );

        $this->pembayaran($pesanan['QA-DITERIMA-EXPIRED-ONTIME'], [
            'file_bukti' => 'bukti-pembayaran/qa/bukti-valid.png',
            'status_validasi' => 'Menunggu',
            'diunggah_pada' => now()->subMinutes(70),
        ]);

        $this->pembayaran($pesanan['QA-DITERIMA-EXPIRED-LATE'], [
            'file_bukti' => 'bukti-pembayaran/qa/bukti-valid.png',
            'status_validasi' => 'Menunggu',
            'diunggah_pada' => now()->subMinutes(50),
        ]);

        $this->pembayaran($pesanan['QA-DITERIMA-INVALID-PROOF'], [
            'file_bukti' => 'bukti-pembayaran/qa/bukti-rusak.jpg',
            'status_validasi' => 'Tidak Valid',
            'diunggah_pada' => now()->subMinutes(80),
            'divalidasi_pada' => now()->subMinutes(75),
            'catatan_validasi' => 'Bukti tidak terbaca.',
        ]);

        $this->pembayaran($pesanan['QA-BUKTI-MISSING-FILE'], [
            'file_bukti' => 'bukti-pembayaran/qa/tidak-ada.png',
            'status_validasi' => 'Menunggu',
            'diunggah_pada' => now()->subMinutes(10),
        ]);

        $this->pembayaran($pesanan['QA-DIBAYAR'], [
            'file_bukti' => 'bukti-pembayaran/qa/bukti-valid.png',
            'status_validasi' => 'Valid',
            'diunggah_pada' => now()->subHours(3),
            'divalidasi_pada' => now()->subHours(2),
        ]);
    }

    private function user(string $email, string $name, string $whatsapp, bool $admin, bool $aktif): User
    {
        $user = User::query()->firstOrCreate(
            ['email' => $email],
            [
                'name' => $name,
                'password' => self::PASSWORD,
                'no_whatsapp' => $whatsapp,
                'aktif' => $aktif,
            ],
        );

        // is_admin sengaja tidak fillable; tetapkan langsung untuk fixture QA.
        $user->is_admin = $admin;
        $user->aktif = $aktif;
        $user->name = $name;
        $user->no_whatsapp = $whatsapp;
        $user->save();

        return $user;
    }

    /**
     * @param  array<string, mixed>  $override
     */
    private function pesanan(User $buyer, string $nomor, array $override): Pesanan
    {
        $order = Pesanan::query()->updateOrCreate(
            ['nomor_pesanan' => $nomor],
            array_merge([
                'pembeli_id' => $buyer->id,
                'nama_pembeli' => $buyer->name,
                'kontak_pembeli' => '6281234567890',
                'metode_pengambilan' => 'delivery',
                'alamat_pengiriman' => 'Jl. Uji QA No. 1, Jakarta',
                'tanggal_pelaksanaan' => now('Asia/Jakarta')->addDays(3)->toDateString(),
                'biaya_pengiriman' => 0,
                'biaya_tambahan' => 0,
                'total_harga' => 150000,
                'status' => 'Dibuat',
                'dibatalkan_pada' => null,
                'dibatalkan_oleh' => null,
                'alasan_pembatalan' => null,
                'dibayar_pada' => null,
                'difinalisasi_pada' => null,
                'tautan_pengiriman' => null,
            ], $override),
        );

        RiwayatStatusPesanan::query()
            ->where('pesanan_id', $order->pesanan_id)
            ->delete();

        Pembayaran::query()
            ->where('pesanan_id', $order->pesanan_id)
            ->delete();

        return $order;
    }

    private function custom(ItemPesanan $item, string $path, string $catatan): void
    {
        CustomKarakter::query()->updateOrCreate(
            ['item_id' => $item->item_id],
            [
                'foto_referensi_path' => $path,
                'catatan' => $catatan,
                'harga_final' => null,
                'admin_id' => null,
                'ditetapkan_pada' => null,
            ],
        );
    }

    /**
     * @param  array<string, mixed>  $override
     */
    private function pembayaran(Pesanan $pesanan, array $override): void
    {
        Pembayaran::query()->create(array_merge([
            'pesanan_id' => $pesanan->pesanan_id,
            'metode_bayar' => 'QRIS',
            'file_bukti' => 'bukti-pembayaran/qa/bukti-valid.png',
            'status_validasi' => 'Menunggu',
            'nominal_pembayaran' => 150000,
            'referensi_transaksi' => null,
            'diunggah_pada' => now(),
            'divalidasi_pada' => null,
            'catatan_validasi' => null,
            'admin_id' => null,
            'detail_pembayaran_snapshot' => null,
        ], $override));
    }

    private function berkasUji(): void
    {
        $disk = Storage::disk('local');

        $disk->put('custom-karakter/qa/referensi-valid.png', base64_decode(self::PNG_1PX));
        $disk->put('bukti-pembayaran/qa/bukti-valid.png', base64_decode(self::PNG_1PX));
        $disk->put('bukti-pembayaran/qa/bukti-rusak.jpg', 'INI BUKAN GAMBAR VALID — fixture QA.');
    }
}
