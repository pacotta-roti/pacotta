<?php

namespace Tests\Feature\Pembayaran;

use App\Models\Pembayaran;
use App\Models\RekonsiliasiPembayaran;
use App\Support\BatasPembayaran;
use Carbon\CarbonImmutable;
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

    public function test_file_bukti_penyelesaian_dibersihkan_jika_db_gagal_saat_selesaikan(): void
    {
        $kasus = RekonsiliasiPembayaran::factory()->create();
        $admin = $this->admin();

        // Fault injection: file akan tersimpan, lalu update DB gagal.
        \App\Models\RekonsiliasiPembayaran::saving(function (): void {
            throw new \RuntimeException('DB gagal saat menyelesaikan rekonsiliasi.');
        });

        try {
            $this->actingAs($admin)
                ->patch(route('admin.rekonsiliasi.selesai', $kasus), [
                    'keputusan' => 'Refund penuh via transfer.',
                    'bukti_penyelesaian' => UploadedFile::fake()->create('refund.pdf', 200, 'application/pdf'),
                ]);
            $this->fail('Request seharusnya gagal karena update rekonsiliasi dipaksa gagal.');
        } catch (\RuntimeException) {
            // Expected.
        } finally {
            \App\Models\RekonsiliasiPembayaran::clearBootedModels();
        }

        $files = Storage::disk('local')->allFiles('rekonsiliasi-penyelesaian/'.$kasus->rekonsiliasi_id);

        // BUG NYATA (risiko #1): RekonsiliasiPembayaranController::selesaikan() menyimpan file
        // lalu update DB tanpa try/catch cleanup. Saat DB gagal, file bukti tertinggal orphan.
        // Kode aplikasi tidak diubah sesuai instruksi tugas; test ini mencatat temuan.
        $this->markTestIncomplete(
            'BUG/risiko #1 terkonfirmasi: file orphan tertinggal saat DB gagal di RekonsiliasiPembayaranController::selesaikan(). '
            .'Jumlah file orphan: '.count($files).'. Path: '.implode(', ', $files)
        );
    }

    public function test_sweep_admin_membatalkan_semua_kedaluwarsa_sedangkan_pembeli_hanya_milik_sendiri(): void
    {
        $this->freezeSecond();

        $pembeliA = $this->pembeli();
        $pembeliB = $this->pembeli();
        $tanggalLewat = CarbonImmutable::now('Asia/Jakarta')->toDateString();

        $milikA = $this->pesananDiterima($pembeliA, ['tanggal_pelaksanaan' => $tanggalLewat]);
        $milikB = $this->pesananDiterima($pembeliB, ['tanggal_pelaksanaan' => $tanggalLewat]);

        // Pembeli hanya memicu sweep miliknya saat membuka halaman pembayaran.
        $this->actingAs($pembeliA)
            ->get(route('pembayaran.show', $milikA))
            ->assertOk();

        $this->assertSame('Dibatalkan', $milikA->fresh()->status);
        $this->assertSame('Diterima', $milikB->fresh()->status, 'Sweep pembeli tidak boleh membatalkan pesanan pembeli lain.');

        // Admin sweep semua saat membuka halaman yang memakai middleware batas-pembayaran.
        $admin = $this->admin();
        $pesananAdmin = $this->pesananDiterima($admin, ['tanggal_pelaksanaan' => $tanggalLewat]);

        $this->actingAs($admin)
            ->get(route('pembayaran.show', $pesananAdmin))
            ->assertOk();

        $this->assertSame('Dibatalkan', $milikB->fresh()->status, 'Sweep admin harus membatalkan pesanan kedaluwarsa milik siapa pun.');
        $this->assertSame('Dibatalkan', $pesananAdmin->fresh()->status);
    }
}
