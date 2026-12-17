<?php

namespace Tests\Feature\Pembayaran;

use App\Models\Pesanan;
use App\Models\RiwayatStatusPesanan;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class PengirimanPesananTest extends PembayaranTestCase
{
    public function test_delivery_diproses_menjadi_dikirim_dengan_tautan_dan_history_atomik(): void
    {
        $pesanan = $this->pesananDiproses($this->pembeli(), [
            'metode_pengambilan' => 'delivery',
            'tautan_pengiriman' => null,
        ]);
        $admin = $this->admin();
        $tautan = 'https://s.shopee.co.id/tracking-123';

        $this->actingAs($admin)
            ->post(route('admin.daftar-pesanan.kirim', $pesanan), [
                'tautan_pengiriman' => $tautan,
                // Payload status/actor/timestamps tidak boleh memengaruhi transisi.
                'status' => 'Selesai',
                'admin_id' => $this->pembeli()->id,
                'diubah_pada' => now()->subDay()->toISOString(),
                'pesanan_id' => $this->pesanan($this->pembeli())->pesanan_id,
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $pesanan->refresh();

        $this->assertSame('Dikirim', $pesanan->status);
        $this->assertSame($tautan, $pesanan->tautan_pengiriman);

        $riwayat = RiwayatStatusPesanan::query()
            ->where('pesanan_id', $pesanan->pesanan_id)
            ->sole();

        $this->assertSame('Diproses', $riwayat->status_lama);
        $this->assertSame('Dikirim', $riwayat->status_baru);
        $this->assertSame('Admin', $riwayat->diubah_oleh);
        $this->assertSame($admin->id, $riwayat->admin_id);
        $this->assertNull($riwayat->pembeli_id);
    }

    public function test_pick_up_diproses_menjadi_diambil_siap_diambil_dan_tidak_membutuhkan_tautan(): void
    {
        $pesanan = $this->pesananDiproses($this->pembeli(), [
            'metode_pengambilan' => 'pick_up',
            'biaya_pengiriman' => 0,
            'tautan_pengiriman' => null,
            'alamat_pengiriman' => null,
        ]);
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('admin.daftar-pesanan.kirim', $pesanan))
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $pesanan->refresh();

        $this->assertSame('Diambil', $pesanan->status); // DB, bukan `Siap Diambil`.
        $this->assertNotSame('Siap Diambil', $pesanan->status);
        $this->assertSame(0.0, (float) $pesanan->biaya_pengiriman);
        $this->assertNull($pesanan->tautan_pengiriman);

        $riwayat = RiwayatStatusPesanan::query()
            ->where('pesanan_id', $pesanan->pesanan_id)
            ->sole();

        $this->assertSame('Diproses', $riwayat->status_lama);
        $this->assertSame('Diambil', $riwayat->status_baru);
        $this->assertSame('Admin', $riwayat->diubah_oleh);
        $this->assertSame($admin->id, $riwayat->admin_id);
    }

    public function test_pick_up_mengabaikan_tautan_pengiriman_dari_payload(): void
    {
        $pesanan = $this->pesananDiproses($this->pembeli(), [
            'metode_pengambilan' => 'pick_up',
        ]);

        $this->actingAs($this->admin())
            ->post(route('admin.daftar-pesanan.kirim', $pesanan), [
                'tautan_pengiriman' => 'bukan-url',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertSame('Diambil', $pesanan->fresh()->status);
        $this->assertNull($pesanan->fresh()->tautan_pengiriman);
    }

    public function test_dikirim_menjadi_selesai_setelah_handover_dengan_history_atomik(): void
    {
        $pesanan = $this->pesananDiproses($this->pembeli(), [
            'metode_pengambilan' => 'delivery',
            'status' => 'Dikirim',
            'tautan_pengiriman' => 'https://s.shopee.co.id/tracking-123',
        ]);
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('admin.daftar-pesanan.selesai', $pesanan))
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertSame('Selesai', $pesanan->fresh()->status);

        $riwayat = RiwayatStatusPesanan::query()
            ->where('pesanan_id', $pesanan->pesanan_id)
            ->sole();

        $this->assertSame('Dikirim', $riwayat->status_lama);
        $this->assertSame('Selesai', $riwayat->status_baru);
        $this->assertSame('Admin', $riwayat->diubah_oleh);
        $this->assertSame($admin->id, $riwayat->admin_id);
    }

    public function test_diambil_menjadi_selesai_setelah_diserahkan_dengan_history_atomik(): void
    {
        $pesanan = $this->pesananDiproses($this->pembeli(), [
            'metode_pengambilan' => 'pick_up',
            'status' => 'Diambil',
        ]);
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('admin.daftar-pesanan.selesai', $pesanan))
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertSame('Selesai', $pesanan->fresh()->status);

        $riwayat = RiwayatStatusPesanan::query()
            ->where('pesanan_id', $pesanan->pesanan_id)
            ->sole();

        $this->assertSame('Diambil', $riwayat->status_lama);
        $this->assertSame('Selesai', $riwayat->status_baru);
        $this->assertSame('Admin', $riwayat->diubah_oleh);
        $this->assertSame($admin->id, $riwayat->admin_id);
    }

    public function test_tidak_ada_transisi_valid_dari_status_lain(): void
    {
        $admin = $this->admin();

        foreach (['Dibuat', 'Diterima', 'Dikirim', 'Diambil', 'Selesai', 'Ditolak', 'Dibatalkan'] as $status) {
            $pesanan = $this->pesananDiproses($this->pembeli(), ['status' => $status]);

            $this->actingAs($admin)
                ->post(route('admin.daftar-pesanan.kirim', $pesanan), [
                    'tautan_pengiriman' => 'https://s.shopee.co.id/tracking-123',
                ])
                ->assertSessionHasErrors('pesanan');

            $this->assertSame($status, $pesanan->fresh()->status);
        }

        foreach (['Dibuat', 'Diterima', 'Diproses', 'Selesai', 'Ditolak', 'Dibatalkan'] as $status) {
            $pesanan = $this->pesananDiproses($this->pembeli(), ['status' => $status]);

            $this->actingAs($admin)
                ->post(route('admin.daftar-pesanan.selesai', $pesanan))
                ->assertSessionHasErrors('pesanan');

            $this->assertSame($status, $pesanan->fresh()->status);
        }

        $this->assertSame(0, RiwayatStatusPesanan::query()->count());
    }

    public function test_delivery_membutuhkan_tautan_pengiriman_url_valid(): void
    {
        $admin = $this->admin();

        foreach ([
            null,
            '',
            '   ',
            'bukan-url',
            'javascript:alert(1)',
            'http://shopee.co.id/qa-http',
            'https://',
        ] as $tautan) {
            $pesanan = $this->pesananDiproses($this->pembeli(), ['metode_pengambilan' => 'delivery']);
            $payload = $tautan === null ? [] : ['tautan_pengiriman' => $tautan];

            $this->actingAs($admin)
                ->post(route('admin.daftar-pesanan.kirim', $pesanan), $payload)
                ->assertSessionHasErrors('tautan_pengiriman');

            $this->assertSame('Diproses', $pesanan->fresh()->status);
            $this->assertSame(0, RiwayatStatusPesanan::query()->where('pesanan_id', $pesanan->pesanan_id)->count());
        }
    }

    public function test_tautan_pengiriman_panjang_diterima_tanpa_batas_255_karakter(): void
    {
        $pesanan = $this->pesananDiproses($this->pembeli());
        $tautan = 'https://s.shopee.co.id/'.str_repeat('a', 8500);

        $this->actingAs($this->admin())
            ->post(route('admin.daftar-pesanan.kirim', $pesanan), [
                'tautan_pengiriman' => $tautan,
            ])
            ->assertSessionHasNoErrors();

        $pesanan->refresh();

        $this->assertSame('Dikirim', $pesanan->status);
        $this->assertSame($tautan, $pesanan->tautan_pengiriman);
    }

    public function test_tautan_pengiriman_melebihi_kapasitas_kolom_ditolak_dengan_pesan(): void
    {
        $pesanan = $this->pesananDiproses($this->pembeli());
        $tautan = 'https://s.shopee.co.id/'.str_repeat('a', 65536);

        $this->actingAs($this->admin())
            ->post(route('admin.daftar-pesanan.kirim', $pesanan), [
                'tautan_pengiriman' => $tautan,
            ])
            ->assertSessionHasErrors('tautan_pengiriman');

        $this->assertSame('Diproses', $pesanan->fresh()->status);
        $this->assertNull($pesanan->fresh()->tautan_pengiriman);
    }

    public function test_duplicate_kirim_dan_selesai_tidak_menambah_history_ganda(): void
    {
        $pesanan = $this->pesananDiproses($this->pembeli(), ['metode_pengambilan' => 'pick_up']);
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('admin.daftar-pesanan.kirim', $pesanan))
            ->assertSessionHasNoErrors();

        $this->actingAs($admin)
            ->post(route('admin.daftar-pesanan.kirim', $pesanan))
            ->assertSessionHasErrors('pesanan');

        $this->assertSame(
            1,
            RiwayatStatusPesanan::query()
                ->where('pesanan_id', $pesanan->pesanan_id)
                ->where('status_baru', 'Diambil')
                ->count(),
        );

        $this->actingAs($admin)
            ->post(route('admin.daftar-pesanan.selesai', $pesanan))
            ->assertSessionHasNoErrors();

        $this->actingAs($admin)
            ->post(route('admin.daftar-pesanan.selesai', $pesanan))
            ->assertSessionHasErrors('pesanan');

        $this->assertSame(
            1,
            RiwayatStatusPesanan::query()
                ->where('pesanan_id', $pesanan->pesanan_id)
                ->where('status_baru', 'Selesai')
                ->count(),
        );

        $this->assertSame(2, RiwayatStatusPesanan::query()->where('pesanan_id', $pesanan->pesanan_id)->count());
    }

    public function test_gagal_insert_history_membatalkan_update_kirim(): void
    {
        $pesanan = $this->pesananDiproses($this->pembeli(), [
            'metode_pengambilan' => 'delivery',
            'tautan_pengiriman' => 'https://example.com/lama',
        ]);

        DB::statement(<<<'SQL'
            CREATE TRIGGER reject_riwayat_insert
            BEFORE INSERT ON riwayat_status_pesanan
            BEGIN
                SELECT RAISE(ABORT, 'history insert failed');
            END
        SQL);

        try {
            $this->actingAs($this->admin())
                ->post(route('admin.daftar-pesanan.kirim', $pesanan), [
                    'tautan_pengiriman' => 'https://s.shopee.co.id/tracking-123',
                ]);
        } catch (\Throwable) {
            // `post` dapat melempar query exception saat exception handling dimatikan.
        }

        $pesanan->refresh();

        $this->assertSame('Diproses', $pesanan->status);
        $this->assertSame('https://example.com/lama', $pesanan->tautan_pengiriman);
        $this->assertSame(0, RiwayatStatusPesanan::query()->where('pesanan_id', $pesanan->pesanan_id)->count());
    }

    public function test_gagal_insert_history_membatalkan_update_selesai(): void
    {
        $pesanan = $this->pesananDiproses($this->pembeli(), [
            'metode_pengambilan' => 'pick_up',
            'status' => 'Diambil',
        ]);

        DB::statement(<<<'SQL'
            CREATE TRIGGER reject_riwayat_insert
            BEFORE INSERT ON riwayat_status_pesanan
            BEGIN
                SELECT RAISE(ABORT, 'history insert failed');
            END
        SQL);

        try {
            $this->actingAs($this->admin())
                ->post(route('admin.daftar-pesanan.selesai', $pesanan));
        } catch (\Throwable) {
            // `post` dapat melempar query exception saat exception handling dimatikan.
        }

        $this->assertSame('Diambil', $pesanan->fresh()->status);
        $this->assertSame(0, RiwayatStatusPesanan::query()->where('pesanan_id', $pesanan->pesanan_id)->count());
    }

    public function test_bukan_admin_tidak_dapat_kirim_atau_selesai(): void
    {
        $pesananDiproses = $this->pesananDiproses($this->pembeli());
        $pesananDikirim = $this->pesananDiproses($this->pembeli(), ['status' => 'Dikirim']);
        $pembeli = $this->pembeli();

        $this->actingAs($pembeli)
            ->post(route('admin.daftar-pesanan.kirim', $pesananDiproses), [
                'tautan_pengiriman' => 'https://s.shopee.co.id/tracking-123',
            ])
            ->assertForbidden();

        $this->actingAs($pembeli)
            ->post(route('admin.daftar-pesanan.selesai', $pesananDikirim))
            ->assertForbidden();

        $this->assertSame('Diproses', $pesananDiproses->fresh()->status);
        $this->assertSame('Dikirim', $pesananDikirim->fresh()->status);
        $this->assertSame(0, RiwayatStatusPesanan::query()->count());
    }

    /**
     * @param  array<string, mixed>  $atribut
     */
    private function pesananDiproses(User $pembeli, array $atribut = []): Pesanan
    {
        return $this->pesanan($pembeli, [
            'status' => 'Diproses',
            'total_harga' => 150000,
            'tanggal_pelaksanaan' => $this->tanggalDepan(),
            ...$atribut,
        ]);
    }
}
