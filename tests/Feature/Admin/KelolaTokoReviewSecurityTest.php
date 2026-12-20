<?php

namespace Tests\Feature\Admin;

use App\Models\Menu;
use App\Models\Pesanan;
use App\Models\RiwayatStatusPesanan;
use App\Models\User;
use App\Support\BatasPembayaran;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;

use Tests\TestCase;

class KelolaTokoReviewSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_request_review_menolak_action_tidak_valid_decimal_tidak_valid_dan_pesanan_id_mismatch(): void
    {
        $admin = User::factory()->admin()->create();
        $pesanan = $this->pesanan();

        $this->actingAs($admin)
            ->post(route('admin.kelola-toko.konfirmasi', $pesanan), [
                'action' => 'konfirmasi',
                'biaya_pengiriman' => -1,
            ])
            ->assertSessionHasErrors('biaya_pengiriman');

        $this->actingAs($admin)
            ->post(route('admin.kelola-toko.konfirmasi', $pesanan), [
                'action' => 'konfirmasi',
                'biaya_pengiriman' => '1000.999',
            ])
            ->assertSessionHasErrors('biaya_pengiriman');

        $this->actingAs($admin)
            ->post(route('admin.kelola-toko.konfirmasi', $pesanan), [
                'action' => 'invalid',
                'biaya_pengiriman' => 0,
            ])
            ->assertSessionHasErrors('action');

        $this->actingAs($admin)
            ->post(route('admin.kelola-toko.konfirmasi', $pesanan), [
                'action' => 'konfirmasi',
                'biaya_pengiriman' => 0,
                'pesanan_id' => $pesanan->pesanan_id + 999,
            ])
            ->assertSessionHasErrors('pesanan');

        $this->assertSame('Dibuat', $pesanan->fresh()->status);
    }

    public function test_wb_admrev_005_pesanan_id_payload_berbeda_dari_route_param_memicu_validation_exception(): void
    {
        $admin = User::factory()->admin()->create();
        $pesanan = $this->pesanan();

        $response = $this->actingAs($admin)
            ->from(route('admin.kelola-toko'))
            ->post(route('admin.kelola-toko.konfirmasi', $pesanan), [
                'action' => 'konfirmasi',
                'pesanan_id' => $pesanan->pesanan_id + 1,
                'biaya_pengiriman' => 0,
                'biaya_tambahan' => 0,
            ]);

        $response->assertRedirect(route('admin.kelola-toko'));
        $response->assertSessionHasErrors('pesanan');
        $this->assertSame('Dibuat', $pesanan->fresh()->status);
        $this->assertDatabaseMissing('riwayat_status_pesanan', [
            'pesanan_id' => $pesanan->pesanan_id,
            'status_baru' => 'Diterima',
        ]);
    }

    public function test_konfirmasi_gagal_atomik_dan_tidak_double_approve_pada_status_non_dibuat(): void
    {
        $admin = User::factory()->admin()->create();
        $pesanan = $this->pesanan();

        // Approve pertama sukses.
        $this->actingAs($admin)
            ->post(route('admin.kelola-toko.konfirmasi', $pesanan), [
                'action' => 'konfirmasi',
                'biaya_pengiriman' => 10000,
                'biaya_tambahan' => 0,
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect();

        $pesanan->refresh();
        $totalAwal = $pesanan->total_harga;

        // Request kedua (simulasi double-approve/race setelah status berubah) harus ditolak oleh guard status.
        $this->actingAs($admin)
            ->post(route('admin.kelola-toko.konfirmasi', $pesanan), [
                'action' => 'konfirmasi',
                'biaya_pengiriman' => 99999,
                'biaya_tambahan' => 99999,
            ])
            ->assertSessionHasErrors('pesanan');

        $pesanan->refresh();
        $this->assertSame('Diterima', $pesanan->status);
        $this->assertSame($totalAwal, $pesanan->total_harga);
        $this->assertSame(1, RiwayatStatusPesanan::query()
            ->where('pesanan_id', $pesanan->pesanan_id)
            ->where('status_baru', 'Diterima')
            ->count());
    }

    public function test_konfirmasi_rollback_atomik_jika_gagal_menulis_riwayat(): void
    {
        $admin = User::factory()->admin()->create();
        $pesanan = $this->pesanan();

        RiwayatStatusPesanan::creating(function (): void {
            throw new \RuntimeException('DB gagal saat catat riwayat.');
        });

        try {
            $this->actingAs($admin)->post(route('admin.kelola-toko.konfirmasi', $pesanan), [
                'action' => 'konfirmasi',
                'biaya_pengiriman' => 10000,
                'biaya_tambahan' => 0,
            ]);
            $this->fail('Konfirmasi seharusnya gagal saat catat riwayat dipaksa gagal.');
        } catch (\RuntimeException) {
            // Expected.
        } finally {
            RiwayatStatusPesanan::clearBootedModels();
        }

        $pesanan->refresh();
        $this->assertSame('Dibuat', $pesanan->status);
        $this->assertNull($pesanan->difinalisasi_pada);
        $this->assertNull($pesanan->admin_finalisasi_id);
    }

    private function pesanan(string $metode = 'delivery'): Pesanan
    {
        $pembeli = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $tanggal = CarbonImmutable::now('Asia/Jakarta')->addDays(3)->toDateString();

        $pesanan = Pesanan::create([
            'pembeli_id' => $pembeli->id,
            'nomor_pesanan' => 'PCT-'.strtoupper(uniqid()),
            'nama_pembeli' => 'Budi',
            'kontak_pembeli' => '08123456789',
            'metode_pengambilan' => $metode,
            'alamat_pengiriman' => $metode === 'delivery' ? 'Jl. Mawar 1' : null,
            'tanggal_pelaksanaan' => $tanggal,
            'batas_pembayaran_pada' => BatasPembayaran::untuk($tanggal),
            'subtotal_produk' => 50000,
            'biaya_pengiriman' => 0,
            'biaya_tambahan' => 0,
            'total_harga' => 50000,
            'status' => 'Dibuat',
        ]);

        $menu = Menu::create([
            'nama_menu' => 'Kue Uji',
            'deskripsi' => 'desc',
            'harga_dasar' => 50000,
            'gambar_menu' => null,
            'kategori' => 'Cake',
            'tersedia' => true,
        ]);

        $pesanan->itemPesanan()->create([
            'menu_id' => $menu->menu_id,
            'jumlah' => 1,
            'catatan_item' => null,
            'harga_satuan' => 50000,
            'nama_menu_snapshot' => $menu->nama_menu,
        ]);

        return $pesanan->fresh();
    }
}
