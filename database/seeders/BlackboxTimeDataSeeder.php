<?php

namespace Database\Seeders;

use App\Models\AdditionalItem;
use App\Models\CustomKarakter;
use App\Models\ItemPesanan;
use App\Models\ItemPesananAdditionalItem;
use App\Models\Menu;
use App\Models\Pembayaran;
use App\Models\Pesanan;
use App\Models\RiwayatStatusPesanan;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class BlackboxTimeDataSeeder extends Seeder
{
    private const BUYER_EMAIL = '24051204017@mhs.unesa.ac.id';
    private const BUYER_PASSWORD = '11111111';
    private const BUYER_NAME = 'Karin';
    private const BUYER_WA = '6281234567890';
    private const ORDER_PREFIX = 'PCT-BB-';

    /** @var array<string, string> */
    private array $fileReport = [];

    public function run(): void
    {
        $this->guardEnvironment();
        $buyer = $this->ensureBuyer();
        $menu = $this->resolveMenu();
        $additionals = $this->ensureAdditionals();
        $files = $this->ensureDummyFiles($buyer->id);
        $orders = $this->definitions();

        DB::transaction(function () use ($orders, $buyer, $menu, $additionals, $files): void {
            $this->cleanupStaleOrders($orders);
            foreach ($orders as $def) {
                $this->upsertOrder($def, $buyer, $menu, $additionals, $files);
            }
            $this->ensureExpiredResetToken($buyer);
        });

        $this->command?->info('Seeder Karin selesai. Prefix '.self::ORDER_PREFIX.' ('.count($orders).' order).');
    }

    private function guardEnvironment(): void
    {
        $env = (string) config('app.env');
        $db = (string) config('database.connections.'.config('database.default').'.database');
        $this->command?->warn("Preflight DB: APP_ENV={$env}, DB_DATABASE={$db}");
        if ($env !== 'local') {
            throw new RuntimeException("Seeder dihentikan: APP_ENV bukan local ({$env}).");
        }
        if ($db === '') {
            throw new RuntimeException('Seeder dihentikan: DB_DATABASE kosong.');
        }
    }

    private function ensureBuyer(): User
    {
        $user = User::query()->where('email', self::BUYER_EMAIL)->first();
        if (! $user instanceof User) {
            $user = new User();
            $user->name = self::BUYER_NAME;
            $user->email = self::BUYER_EMAIL;
            $user->password = self::BUYER_PASSWORD;
            $user->no_whatsapp = self::BUYER_WA;
            $user->aktif = true;
            $user->is_admin = false;
            $user->email_verified_at = $this->wib('2026-12-17 08:00:00');
            $user->save();
            $this->command?->info('Akun pembeli dibuat: '.self::BUYER_EMAIL);
            return $user;
        }
        if ((bool) $user->is_admin) {
            throw new RuntimeException('Akun '.self::BUYER_EMAIL.' adalah admin. Seeder dihentikan agar tidak mengubah role admin.');
        }
        $updates = [];
        if ($user->name === null || $user->name === '') $updates['name'] = self::BUYER_NAME;
        if ($user->no_whatsapp === null || $user->no_whatsapp === '') $updates['no_whatsapp'] = self::BUYER_WA;
        if (! (bool) $user->aktif) $updates['aktif'] = true;
        $updates['password'] = Hash::make(self::BUYER_PASSWORD);
        if ($user->email_verified_at === null) $updates['email_verified_at'] = $this->wib('2026-12-17 08:00:00');
        $user->forceFill($updates);
        $user->save();
        $this->command?->info('Akun pembeli dipakai/diupdate aman: '.self::BUYER_EMAIL.' (role tetap pembeli).');
        return $user;
    }

    private function resolveMenu(): Menu
    {
        $menu = Menu::query()->where('tersedia', true)->whereNull('deleted_at')->orderBy('menu_id')->first();
        if (! $menu instanceof Menu) {
            throw new RuntimeException('Tidak ada menu aktif. Seeder membutuhkan minimal 1 menu aktif.');
        }
        return $menu;
    }

    /** @return array<string, AdditionalItem> */
    private function ensureAdditionals(): array
    {
        $required = [
            'LILIN' => ['nama_item' => 'Rosegold candle', 'deskripsi' => '1pc rosegold swirld candle', 'harga_default' => '2500.00'],
            'PISAU_KUE' => ['nama_item' => 'Cake knife', 'deskripsi' => '1pc knife and 2 mini candles', 'harga_default' => '3000.00'],
            'KARTU_UCAPAN' => ['nama_item' => 'Gift package', 'deskripsi' => 'Include transparent box 20x20 cm, 2 mini candles, ribbon, and gift card', 'harga_default' => '15000.00'],
            'PAPER_BAG' => ['nama_item' => 'Paperbag', 'deskripsi' => '1pc mini paperbag', 'harga_default' => '2000.00'],
        ];
        $result = [];
        foreach ($required as $kode => $data) {
            $item = AdditionalItem::query()->where('kode', $kode)->first();
            if (! $item instanceof AdditionalItem) {
                $item = AdditionalItem::query()->create(['kode' => $kode, 'nama_item' => $data['nama_item'], 'deskripsi' => $data['deskripsi'], 'harga_default' => $data['harga_default'], 'aktif' => true]);
            } elseif (! (bool) $item->aktif) {
                $item->aktif = true;
                $item->save();
            }
            $result[$kode] = $item;
        }
        return $result;
    }

    /** @return array<string, string> */
    private function ensureDummyFiles(int $userId): array
    {
        $disk = Storage::disk('local');
        $png = $this->tinyPng();
        $jpg = $this->tinyJpeg();
        $paths = [
            'ref_pb09' => "custom-karakter/blackbox/{$userId}/PCT-BB-13-ref1.png",
            'ref_ad06p' => "custom-karakter/blackbox/{$userId}/PCT-BB-13-ref2.jpg",
            'proof_ontime' => "bukti-pembayaran/blackbox/{$userId}/PCT-BB-02-ontime.jpg",
            'proof_valid_05' => "bukti-pembayaran/blackbox/{$userId}/PCT-BB-05-valid.png",
            'proof_valid_06' => "bukti-pembayaran/blackbox/{$userId}/PCT-BB-06-valid.jpg",
            'proof_valid_07' => "bukti-pembayaran/blackbox/{$userId}/PCT-BB-07-valid.png",
            'proof_valid_10' => "bukti-pembayaran/blackbox/{$userId}/PCT-BB-10-valid.jpg",
            'proof_reject_04' => "bukti-pembayaran/blackbox/{$userId}/PCT-BB-04-reject.png",
            'proof_late_04' => "bukti-pembayaran/blackbox/{$userId}/PCT-BB-04-late.jpg",
            'proof_reject_11' => "bukti-pembayaran/blackbox/{$userId}/PCT-BB-11-reject.jpg",
            'proof_wait_12' => "bukti-pembayaran/blackbox/{$userId}/PCT-BB-12-wait.png",
            'missing_ref' => "custom-karakter/blackbox/{$userId}/PCT-BB-14-missing-reference.png",
        ];
        foreach (['ref_pb09'=>$png,'ref_ad06p'=>$jpg,'proof_ontime'=>$jpg,'proof_valid_05'=>$png,'proof_valid_06'=>$jpg,'proof_valid_07'=>$png,'proof_valid_10'=>$jpg,'proof_reject_04'=>$png,'proof_late_04'=>$jpg,'proof_reject_11'=>$jpg,'proof_wait_12'=>$png] as $key => $bytes) {
            $path = $paths[$key];
            $disk->put($path, $bytes);
            $this->fileReport[$path] = $disk->exists($path) ? 'ADA' : 'GAGAL';
        }
        if ($disk->exists($paths['missing_ref'])) $disk->delete($paths['missing_ref']);
        $this->fileReport[$paths['missing_ref']] = $disk->exists($paths['missing_ref']) ? 'ADA (tidak diharapkan)' : 'HILANG (sesuai skenario)';
        return $paths;
    }

    private function definitions(): array
    {
        return [
            ['nomor'=>'PCT-BB-01','label'=>'[PB-26-N, AD-26-N, PB-56-P, PB-56-N]','created_at'=>'2026-12-17 09:15:00','tanggal_pelaksanaan'=>'2026-12-18','metode'=>'delivery','status'=>'Diterima','batas'=>'2026-12-17 19:00:00','items'=>[['custom'=>false,'addons'=>[],'note'=>null,'ref'=>null]],'payments'=>[]],
            ['nomor'=>'PCT-BB-02','label'=>'[PB-26-P, AD-26-P]','created_at'=>'2026-12-17 10:20:00','tanggal_pelaksanaan'=>'2026-12-18','metode'=>'delivery','status'=>'Diterima','batas'=>'2026-12-17 19:00:00','items'=>[['custom'=>false,'addons'=>[],'note'=>null,'ref'=>null]],'payments'=>[['status'=>'Menunggu','file'=>'proof_ontime','uploaded'=>'2026-12-17 18:45:00','validated'=>null,'catatan'=>null,'method'=>'BCA_TRANSFER']]],
            ['nomor'=>'PCT-BB-03','label'=>'[AD-13-N]','created_at'=>'2026-12-17 11:40:00','tanggal_pelaksanaan'=>'2026-12-18','metode'=>'pick_up','status'=>'Dibuat','batas'=>'2026-12-17 19:00:00','items'=>[['custom'=>false,'addons'=>[],'note'=>null,'ref'=>null]],'payments'=>[]],
            ['nomor'=>'PCT-BB-04','label'=>'[AD-17-N, PB-24-N, PB-25-N, PB-27-N]','created_at'=>'2026-12-17 13:10:00','tanggal_pelaksanaan'=>'2026-12-18','metode'=>'delivery','status'=>'Diterima','batas'=>'2026-12-17 19:00:00','items'=>[['custom'=>false,'addons'=>[],'note'=>null,'ref'=>null]],'payments'=>[['status'=>'Tidak Valid','file'=>'proof_reject_04','uploaded'=>'2026-12-17 17:10:00','validated'=>'2026-12-17 17:40:00','catatan'=>'Bukti tidak jelas.','method'=>'BCA_TRANSFER'],['status'=>'Menunggu','file'=>'proof_late_04','uploaded'=>'2026-12-17 19:25:00','validated'=>null,'catatan'=>'Upload terlambat untuk uji.','method'=>'BCA_TRANSFER']]],
            ['nomor'=>'PCT-BB-05','label'=>'[PB-31-P, PB-32-P, AD-25-P, PB-50-P]','created_at'=>'2026-12-17 14:30:00','tanggal_pelaksanaan'=>'2026-12-18','metode'=>'delivery','status'=>'Selesai','batas'=>'2026-12-17 19:00:00','items'=>[['custom'=>false,'addons'=>['KARTU_UCAPAN'],'note'=>'Selesai.','ref'=>null]],'payments'=>[['status'=>'Valid','file'=>'proof_valid_05','uploaded'=>'2026-12-17 16:00:00','validated'=>'2026-12-17 16:20:00','catatan'=>'Valid.','method'=>'QRIS']],'snapshot_name'=>'Karin Lama','snapshot_wa'=>'6281200000001'],
            ['nomor'=>'PCT-BB-06','label'=>'[PB-29-P, AD-22-P]','created_at'=>'2026-12-17 15:05:00','tanggal_pelaksanaan'=>'2026-12-18','metode'=>'delivery','status'=>'Dikirim','batas'=>'2026-12-17 19:00:00','items'=>[['custom'=>false,'addons'=>[],'note'=>null,'ref'=>null]],'payments'=>[['status'=>'Valid','file'=>'proof_valid_06','uploaded'=>'2026-12-17 16:40:00','validated'=>'2026-12-17 16:55:00','catatan'=>'Valid.','method'=>'BCA_TRANSFER']],'shipping_link'=>'https://shopee.co.id/universal-link/share/blackbox-pct-bb-06'],
            ['nomor'=>'PCT-BB-07','label'=>'[PB-30-P, AD-23-P]','created_at'=>'2026-12-17 16:00:00','tanggal_pelaksanaan'=>'2026-12-18','metode'=>'pick_up','status'=>'Diambil','batas'=>'2026-12-17 19:00:00','items'=>[['custom'=>false,'addons'=>[],'note'=>null,'ref'=>null]],'payments'=>[['status'=>'Valid','file'=>'proof_valid_07','uploaded'=>'2026-12-17 17:15:00','validated'=>'2026-12-17 17:30:00','catatan'=>'Valid.','method'=>'QRIS']]],
            ['nomor'=>'PCT-BB-08','label'=>'[PB-18-N, AD-14-P]','created_at'=>'2026-12-17 17:10:00','tanggal_pelaksanaan'=>'2026-12-18','metode'=>'pick_up','status'=>'Ditolak','batas'=>'2026-12-17 19:00:00','items'=>[['custom'=>false,'addons'=>[],'note'=>null,'ref'=>null]],'payments'=>[],'reject_reason'=>'Stok bahan habis'],
            ['nomor'=>'PCT-BB-09','label'=>'[PB-13-N, PB-45]','created_at'=>'2026-12-17 20:27:00','tanggal_pelaksanaan'=>'2026-12-19','metode'=>'pick_up','status'=>'Dibatalkan','batas'=>'2026-12-18 19:00:00','items'=>[['custom'=>false,'addons'=>[],'note'=>null,'ref'=>null]],'payments'=>[],'cancelled_by'=>'Pembeli','cancel_reason'=>'Dibatalkan oleh pembeli.','cancelled_at'=>'2026-12-18 10:15:00'],
            ['nomor'=>'PCT-BB-10','label'=>'[PB-28-P, AD-21-P]','created_at'=>'2026-12-18 09:30:00','tanggal_pelaksanaan'=>'2026-12-19','metode'=>'delivery','status'=>'Diproses','batas'=>'2026-12-18 19:00:00','items'=>[['custom'=>false,'addons'=>['PAPER_BAG'],'note'=>null,'ref'=>null]],'payments'=>[['status'=>'Valid','file'=>'proof_valid_10','uploaded'=>'2026-12-18 14:20:00','validated'=>'2026-12-18 14:35:00','catatan'=>'Valid.','method'=>'BCA_TRANSFER']]],
            ['nomor'=>'PCT-BB-11','label'=>'[PB-25-P, AD-19-P]','created_at'=>'2026-12-18 13:20:00','tanggal_pelaksanaan'=>'2026-12-22','metode'=>'delivery','status'=>'Diterima','batas'=>'2026-12-21 19:00:00','items'=>[['custom'=>false,'addons'=>['PAPER_BAG'],'note'=>null,'ref'=>null]],'payments'=>[['status'=>'Tidak Valid','file'=>'proof_reject_11','uploaded'=>'2026-12-18 14:50:00','validated'=>'2026-12-18 15:10:00','catatan'=>'Nominal transfer kurang sesuai','method'=>'BCA_TRANSFER']]],
            ['nomor'=>'PCT-BB-12','label'=>'[PB-22-P, PB-23-P, AD-16-P]','created_at'=>'2026-12-18 15:10:00','tanggal_pelaksanaan'=>'2026-12-22','metode'=>'delivery','status'=>'Diterima','batas'=>'2026-12-21 19:00:00','items'=>[['custom'=>false,'addons'=>['LILIN'],'note'=>null,'ref'=>null]],'payments'=>[['status'=>'Menunggu','file'=>'proof_wait_12','uploaded'=>'2026-12-18 16:05:00','validated'=>null,'catatan'=>null,'method'=>'QRIS']]],
            ['nomor'=>'PCT-BB-13','label'=>'[AD-03-P, AD-07-P, AD-08-P, PB-07-N, KW-05, KW-06]','created_at'=>'2026-12-18 16:40:00','tanggal_pelaksanaan'=>'2026-12-22','metode'=>'delivery','status'=>'Dibuat','batas'=>'2026-12-21 19:00:00','items'=>[['custom'=>true,'addons'=>['LILIN','PISAU_KUE'],'note'=>'lilinnya 5','ref'=>'ref_pb09'],['custom'=>true,'addons'=>['KARTU_UCAPAN'],'note'=>'Referensi custom kedua','ref'=>'ref_ad06p'],['custom'=>false,'addons'=>[],'note'=>'Item reguler tambahan','ref'=>null]],'payments'=>[]],
            ['nomor'=>'PCT-BB-14','label'=>'[AD-06-N]','created_at'=>'2026-12-18 17:35:00','tanggal_pelaksanaan'=>'2026-12-23','metode'=>'delivery','status'=>'Dibuat','batas'=>'2026-12-22 19:00:00','items'=>[['custom'=>true,'addons'=>[],'note'=>'Custom tapi referensi hilang','ref'=>'missing_ref']],'payments'=>[]],
        ];
    }

    /** @param array<int,array<string,mixed>> $orders */
    private function cleanupStaleOrders(array $orders): void
    {
        $keep = collect($orders)->pluck('nomor')->all();
        $stale = Pesanan::query()->where('nomor_pesanan', 'like', self::ORDER_PREFIX.'%')->whereNotIn('nomor_pesanan', $keep)->get();
        foreach ($stale as $pesanan) {
            $this->deleteOrderChildren($pesanan);
            $pesanan->delete();
        }
    }

    /** @param array<string,mixed> $def @param array<string,AdditionalItem> $additionals @param array<string,string> $files */
    private function upsertOrder(array $def, User $buyer, Menu $menu, array $additionals, array $files): void
    {
        $nomor = (string) $def['nomor'];
        $createdAt = $this->wib((string) $def['created_at']);
        $tanggal = (string) $def['tanggal_pelaksanaan'];
        $batas = $this->wib((string) $def['batas']);
        $status = (string) $def['status'];

        $existing = Pesanan::query()->where('nomor_pesanan', $nomor)->first();
        if ($existing instanceof Pesanan) {
            $this->deleteOrderChildren($existing);
            $pesanan = $existing;
        } else {
            $pesanan = new Pesanan();
            $pesanan->nomor_pesanan = $nomor;
            $pesanan->pembeli_id = $buyer->id;
        }

        $isDelivery = ($def['metode'] ?? 'delivery') === 'delivery';
        $shippingCost = $isDelivery ? 15000.00 : 0.00;
        $cancelledAt = isset($def['cancelled_at']) ? $this->wib((string) $def['cancelled_at']) : ($status === 'Dibatalkan' ? $createdAt->addMinutes(20) : null);
        $label = (string) ($def['label'] ?? '');
        $alamat = $isDelivery ? trim('Jl. Blackbox Testing No. 1, Surabaya '.($label !== '' ? $label : '')) : null;
        $catatanCustom = $isDelivery ? ($def['catatan_custom'] ?? null) : ($label !== '' ? $label : ($def['catatan_custom'] ?? null));

        $pesanan->forceFill([
            'pembeli_id' => $buyer->id,
            'nama_pembeli' => (string) ($def['snapshot_name'] ?? $buyer->name),
            'kontak_pembeli' => (string) ($def['snapshot_wa'] ?? $buyer->no_whatsapp),
            'metode_pengambilan' => $isDelivery ? 'delivery' : 'pick_up',
            'alamat_pengiriman' => $alamat,
            'tanggal_pelaksanaan' => $tanggal,
            'catatan_custom' => $catatanCustom,
            'biaya_pengiriman' => $shippingCost,
            'biaya_tambahan' => 0,
            'tautan_pengiriman' => $def['shipping_link'] ?? null,
            'total_harga' => 0,
            'status' => $status,
            'catatan_penolakan' => $def['reject_reason'] ?? null,
            'batas_pembayaran_pada' => $batas,
            'konfirmasi_bayar_pada' => $this->statusReached($status, ['Diterima','Diproses','Dikirim','Diambil','Selesai']) ? $createdAt->addMinutes(30) : null,
            'dibatalkan_pada' => $cancelledAt,
            'dibatalkan_oleh' => $status === 'Dibatalkan' ? ($def['cancelled_by'] ?? 'Pembeli') : null,
            'alasan_pembatalan' => $status === 'Dibatalkan' ? ($def['cancel_reason'] ?? 'Dibatalkan oleh pembeli.') : null,
            'dibayar_pada' => $this->statusReached($status, ['Diproses','Dikirim','Diambil','Selesai']) ? $createdAt->addHours(2) : null,
            'admin_finalisasi_id' => null,
            'difinalisasi_pada' => $this->statusReached($status, ['Diterima','Diproses','Dikirim','Diambil','Selesai','Ditolak']) ? $createdAt->addMinutes(30) : null,
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ]);
        $pesanan->save();

        $subtotal = 0.0;
        foreach ((array) $def['items'] as $i => $itemDef) {
            $subtotal += $this->createItem($pesanan, $menu, $additionals, $files, $itemDef, $i, $createdAt);
        }
        $pesanan->total_harga = $subtotal + $shippingCost;
        $pesanan->save();

        $this->createPayments($pesanan, $def['payments'] ?? [], $files);
        $this->createHistory($pesanan, $status, $createdAt, $def);
    }

    /** @param array<string,mixed> $itemDef @param array<string,AdditionalItem> $additionals @param array<string,string> $files */
    private function createItem(Pesanan $pesanan, Menu $menu, array $additionals, array $files, array $itemDef, int $index, CarbonImmutable $createdAt): float
    {
        $item = new ItemPesanan();
        $item->forceFill([
            'pesanan_id' => $pesanan->pesanan_id,
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'catatan_item' => $itemDef['note'] ?? null,
            'harga_satuan' => $menu->harga_dasar,
            'nama_menu_snapshot' => $menu->nama_menu,
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ]);
        $item->save();

        $addonTotal = 0.0;
        foreach ((array) ($itemDef['addons'] ?? []) as $kode) {
            $addon = $additionals[$kode] ?? null;
            if (! $addon instanceof AdditionalItem) continue;
            $line = new ItemPesananAdditionalItem();
            $line->forceFill([
                'item_id' => $item->item_id,
                'additional_id' => $addon->additional_id,
                'nama_item_snapshot' => $addon->nama_item,
                'jumlah' => 1,
                'harga_satuan_snapshot' => $addon->harga_default,
                'diedit_oleh_admin' => false,
                'diedit_pada' => null,
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
            ]);
            $line->save();
            $addonTotal += (float) $addon->harga_default;
        }

        if (($itemDef['custom'] ?? false) === true) {
            $refKey = (string) ($itemDef['ref'] ?? '');
            $refPath = $files[$refKey] ?? null;
            $custom = new CustomKarakter();
            $custom->forceFill([
                'item_id' => $item->item_id,
                'foto_referensi_path' => $refPath,
                'catatan' => $itemDef['note'] ?? null,
                'harga_final' => null,
                'admin_id' => null,
                'ditetapkan_pada' => null,
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
            ]);
            $custom->save();
        }

        return ((float) $menu->harga_dasar + $addonTotal) * 1;
    }

    /** @param array<int,array<string,mixed>> $payments @param array<string,string> $files */
    private function createPayments(Pesanan $pesanan, array $payments, array $files): void
    {
        foreach ($payments as $p) {
            $fileKey = (string) ($p['file'] ?? '');
            $file = $files[$fileKey] ?? $fileKey;
            $uploaded = $this->wib((string) $p['uploaded']);
            $validated = isset($p['validated']) && $p['validated'] ? $this->wib((string) $p['validated']) : null;
            $payment = new Pembayaran();
            $payment->forceFill([
                'pesanan_id' => $pesanan->pesanan_id,
                'metode_bayar' => (string) ($p['method'] ?? 'BCA_TRANSFER'),
                'file_bukti' => $file,
                'status_validasi' => (string) $p['status'],
                'nominal_pembayaran' => $pesanan->total_harga,
                'referensi_transaksi' => null,
                'diunggah_pada' => $uploaded,
                'divalidasi_pada' => $validated,
                'catatan_validasi' => $p['catatan'] ?? null,
                'admin_id' => null,
                'detail_pembayaran_snapshot' => ['seed' => 'BlackboxTimeDataSeeder', 'nomor_pesanan' => $pesanan->nomor_pesanan],
                'created_at' => $uploaded,
                'updated_at' => $validated ?? $uploaded,
            ]);
            $payment->save();
        }
    }

    private function createHistory(Pesanan $pesanan, string $finalStatus, CarbonImmutable $createdAt, array $def): void
    {
        $this->insertHistory($pesanan, null, 'Dibuat', 'Pembeli', 'Pesanan dibuat (seed blackbox).', $createdAt);
        $cancelAt = isset($def['cancelled_at']) ? $this->wib((string) $def['cancelled_at']) : $createdAt->addMinutes(20);
        $map = [
            'Dibuat' => [],
            'Diterima' => [['Dibuat','Diterima','Admin','Pesanan dikonfirmasi admin (seed).', $createdAt->addMinutes(30)]],
            'Diproses' => [['Dibuat','Diterima','Admin','Pesanan dikonfirmasi admin (seed).', $createdAt->addMinutes(30)],['Diterima','Diproses','Admin','Pembayaran valid, pesanan diproses (seed).', $createdAt->addHours(2)]],
            'Dikirim' => [['Dibuat','Diterima','Admin','Pesanan dikonfirmasi admin (seed).', $createdAt->addMinutes(30)],['Diterima','Diproses','Admin','Pembayaran valid, pesanan diproses (seed).', $createdAt->addHours(2)],['Diproses','Dikirim','Admin','Pesanan dikirim (seed).', $createdAt->addHours(5)]],
            'Diambil' => [['Dibuat','Diterima','Admin','Pesanan dikonfirmasi admin (seed).', $createdAt->addMinutes(30)],['Diterima','Diproses','Admin','Pembayaran valid, pesanan diproses (seed).', $createdAt->addHours(2)],['Diproses','Diambil','Admin','Pesanan siap diambil (seed).', $createdAt->addHours(5)]],
            'Selesai' => [['Dibuat','Diterima','Admin','Pesanan dikonfirmasi admin (seed).', $createdAt->addMinutes(30)],['Diterima','Diproses','Admin','Pembayaran valid, pesanan diproses (seed).', $createdAt->addHours(2)],['Diproses', ($def['metode'] ?? 'delivery') === 'pick_up' ? 'Diambil' : 'Dikirim', 'Admin', 'Pesanan diserahkan (seed).', $createdAt->addHours(5)],[($def['metode'] ?? 'delivery') === 'pick_up' ? 'Diambil' : 'Dikirim', 'Selesai', 'Admin', 'Pesanan selesai (seed).', $createdAt->addHours(8)]],
            'Ditolak' => [['Dibuat','Ditolak','Admin', (string) ($def['reject_reason'] ?? 'Ditolak admin (seed).'), $createdAt->addMinutes(20)]],
            'Dibatalkan' => [['Dibuat','Diterima','Admin','Pesanan dikonfirmasi admin (seed).', $createdAt->addMinutes(15)],['Diterima','Dibatalkan', (string) ($def['cancelled_by'] ?? 'Pembeli'), (string) ($def['cancel_reason'] ?? 'Dibatalkan oleh pembeli (seed).'), $cancelAt]],
        ];
        foreach ($map[$finalStatus] ?? [] as $row) {
            [$old, $new, $by, $note, $at] = $row;
            $this->insertHistory($pesanan, $old, $new, $by, $note, $at);
        }
    }

    private function insertHistory(Pesanan $pesanan, ?string $old, string $new, string $by, ?string $note, CarbonImmutable $at): void
    {
        RiwayatStatusPesanan::query()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_lama' => $old,
            'status_baru' => $new,
            'diubah_oleh' => $by,
            'pembeli_id' => $by === 'Pembeli' ? $pesanan->pembeli_id : null,
            'admin_id' => null,
            'keterangan' => $note,
            'diubah_pada' => $at->utc(),
        ]);
    }

    private function deleteOrderChildren(Pesanan $pesanan): void
    {
        $itemIds = ItemPesanan::query()->where('pesanan_id', $pesanan->pesanan_id)->pluck('item_id');
        if ($itemIds->isNotEmpty()) {
            ItemPesananAdditionalItem::query()->whereIn('item_id', $itemIds)->delete();
            CustomKarakter::query()->whereIn('item_id', $itemIds)->delete();
            ItemPesanan::query()->whereIn('item_id', $itemIds)->delete();
        }
        Pembayaran::query()->where('pesanan_id', $pesanan->pesanan_id)->delete();
        DB::table('riwayat_status_pesanan')->where('pesanan_id', $pesanan->pesanan_id)->delete();
        if (Schema::hasTable('rekonsiliasi_pembayaran')) {
            DB::table('rekonsiliasi_pembayaran')->where('pesanan_id', $pesanan->pesanan_id)->delete();
        }
    }

    private function ensureExpiredResetToken(User $user): void
    {
        if (! Schema::hasTable('reset_password_token')) {
            $this->command?->warn('Tabel reset_password_token tidak ada; skip token expired.');
            return;
        }
        $row = [
            'id_user' => $user->id,
            'token_hash' => hash('sha256', 'blackbox-expired-token'),
            'dibuat_pada' => $this->wib('2026-12-18 12:00:00')->utc(),
            'kedaluwarsa_pada' => $this->wib('2026-12-18 13:00:00')->utc(),
            'portal' => 'pembeli',
        ];
        $existing = DB::table('reset_password_token')->where('id_user', $user->id)->first();
        if ($existing) {
            DB::table('reset_password_token')->where('id_user', $user->id)->update($row);
        } else {
            DB::table('reset_password_token')->insert($row);
        }
        $this->command?->info('Token reset password expired disiapkan untuk '.$user->email.' (portal pembeli, kedaluwarsa 2026-12-18 13:00:00 WIB).');
    }

    private function statusReached(string $status, array $statuses): bool
    {
        return in_array($status, $statuses, true);
    }

    private function wib(string $datetime): CarbonImmutable
    {
        return CarbonImmutable::parse($datetime, 'Asia/Jakarta');
    }

    private function tinyPng(): string
    {
        $img = imagecreatetruecolor(10, 10);
        $bg = imagecolorallocate($img, 245, 226, 214);
        imagefilledrectangle($img, 0, 0, 10, 10, $bg);
        $text = imagecolorallocate($img, 90, 60, 50);
        imagestring($img, 1, 1, 2, 'BB', $text);
        ob_start();
        imagepng($img);
        $data = (string) ob_get_clean();
        imagedestroy($img);
        return $data;
    }

    private function tinyJpeg(): string
    {
        $img = imagecreatetruecolor(10, 10);
        $bg = imagecolorallocate($img, 232, 218, 245);
        imagefilledrectangle($img, 0, 0, 10, 10, $bg);
        $text = imagecolorallocate($img, 70, 50, 90);
        imagestring($img, 1, 1, 2, 'BB', $text);
        ob_start();
        imagejpeg($img, null, 80);
        $data = (string) ob_get_clean();
        imagedestroy($img);
        return $data;
    }
}
