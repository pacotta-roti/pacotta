<?php

namespace Tests\Feature\Pembayaran;

use App\Models\RekonsiliasiPembayaran;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class RekonsiliasiPembayaranTest extends PembayaranTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('local');
    }

    public function test_admin_dapat_mencatat_kasus_rekonsiliasi(): void
    {
        $pesanan = $this->pesanan($this->pembeli());

        $this->actingAs($this->admin())
            ->post(route('admin.rekonsiliasi.store'), [
                'pesanan_id' => $pesanan->pesanan_id,
                'jenis_masalah' => 'Terlambat',
                'nominal_dana' => 150000,
                'referensi_transaksi' => 'TRX-TELAT',
                'keterangan' => 'Dana masuk setelah batas.',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $kasus = RekonsiliasiPembayaran::query()->firstOrFail();

        $this->assertSame('Terbuka', $kasus->status_kasus);
        $this->assertSame('Terlambat', $kasus->jenis_masalah);
        $this->assertSame('TRX-TELAT', $kasus->referensi_transaksi);
        $this->assertSame(150000.0, (float) $kasus->nominal_dana);
    }

    public function test_jenis_masalah_tidak_dikenal_ditolak(): void
    {
        $pesanan = $this->pesanan($this->pembeli());

        $this->actingAs($this->admin())
            ->post(route('admin.rekonsiliasi.store'), [
                'pesanan_id' => $pesanan->pesanan_id,
                'jenis_masalah' => 'Tidak Dikenal',
            ])
            ->assertSessionHasErrors('jenis_masalah');

        $this->assertSame(0, RekonsiliasiPembayaran::query()->count());
    }

    public function test_bukan_admin_tidak_dapat_mencatat_kasus(): void
    {
        $pesanan = $this->pesanan($this->pembeli());

        $this->actingAs($this->pembeli())
            ->post(route('admin.rekonsiliasi.store'), [
                'pesanan_id' => $pesanan->pesanan_id,
                'jenis_masalah' => 'Ganda',
            ])
            ->assertForbidden();
    }

    public function test_admin_dapat_menyelesaikan_kasus_dengan_bukti(): void
    {
        $kasus = RekonsiliasiPembayaran::factory()->create();

        $this->actingAs($this->admin())
            ->patch(route('admin.rekonsiliasi.selesai', $kasus), [
                'keputusan' => 'Refund penuh via transfer.',
                'nominal_refund' => 150000,
                'keterangan' => 'Sudah ditransfer.',
                'bukti_penyelesaian' => UploadedFile::fake()->create('refund.pdf', 200, 'application/pdf'),
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $kasus->refresh();

        $this->assertSame('Selesai', $kasus->status_kasus);
        $this->assertSame('Refund penuh via transfer.', $kasus->keputusan);
        $this->assertSame(150000.0, (float) $kasus->nominal_refund);
        $this->assertNotNull($kasus->diselesaikan_pada);
        $this->assertNotNull($kasus->bukti_penyelesaian);
        Storage::disk('local')->assertExists((string) $kasus->bukti_penyelesaian);
    }

    public function test_penyelesaian_wajib_menyertakan_keputusan(): void
    {
        $kasus = RekonsiliasiPembayaran::factory()->create();

        $this->actingAs($this->admin())
            ->patch(route('admin.rekonsiliasi.selesai', $kasus), [])
            ->assertSessionHasErrors('keputusan');

        $this->assertSame('Terbuka', $kasus->fresh()->status_kasus);
    }

    public function test_admin_dapat_mengunduh_bukti_penyelesaian(): void
    {
        Storage::disk('local')->put('rekonsiliasi-penyelesaian/1/bukti.pdf', 'isi');

        $kasus = RekonsiliasiPembayaran::factory()->create([
            'status_kasus' => 'Selesai',
            'bukti_penyelesaian' => 'rekonsiliasi-penyelesaian/1/bukti.pdf',
        ]);

        $this->actingAs($this->admin())
            ->get(route('admin.rekonsiliasi.bukti', $kasus))
            ->assertOk();
    }

    public function test_bukan_admin_tidak_dapat_mengunduh_bukti_penyelesaian(): void
    {
        $kasus = RekonsiliasiPembayaran::factory()->create([
            'status_kasus' => 'Selesai',
            'bukti_penyelesaian' => 'rekonsiliasi-penyelesaian/1/bukti.pdf',
        ]);

        $this->actingAs($this->pembeli())
            ->get(route('admin.rekonsiliasi.bukti', $kasus))
            ->assertForbidden();
    }

    public function test_bukti_penyelesaian_yang_tidak_ada_menghasilkan_404(): void
    {
        $kasus = RekonsiliasiPembayaran::factory()->create([
            'status_kasus' => 'Selesai',
            'bukti_penyelesaian' => 'rekonsiliasi-penyelesaian/tidak-ada.pdf',
        ]);

        $this->actingAs($this->admin())
            ->get(route('admin.rekonsiliasi.bukti', $kasus))
            ->assertNotFound();
    }
}
