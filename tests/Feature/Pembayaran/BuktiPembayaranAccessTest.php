<?php

namespace Tests\Feature\Pembayaran;

use App\Models\Pembayaran;
use App\Models\Pesanan;
use Illuminate\Support\Facades\Storage;

class BuktiPembayaranAccessTest extends PembayaranTestCase
{
    private const PNG_1PX = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

    private string $path = 'bukti-pembayaran/akses/bukti.png';

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('local');
        Storage::disk('local')->put(
            $this->path,
            base64_decode(self::PNG_1PX),
        );
    }

    public function test_pemilik_pesanan_dapat_melihat_bukti(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesanan($pembeli);
        $pembayaran = $this->pembayaran($pesanan);

        $this->actingAs($pembeli)
            ->get(route('pembayaran.bukti.show', [$pesanan, $pembayaran]))
            ->assertOk();
    }

    public function test_pembeli_lain_tidak_dapat_melihat_bukti(): void
    {
        $pesanan = $this->pesanan($this->pembeli());
        $pembayaran = $this->pembayaran($pesanan);

        $this->actingAs($this->pembeli())
            ->get(route('pembayaran.bukti.show', [$pesanan, $pembayaran]))
            ->assertForbidden();
    }

    public function test_bukti_yang_bukan_milik_pesanan_menghasilkan_404(): void
    {
        $pesanan = $this->pesanan($this->pembeli());
        $pesananLain = $this->pesanan($this->pembeli());
        $pembayaran = $this->pembayaran($pesananLain);

        $this->actingAs($pesanan->pembeli)
            ->get(route('pembayaran.bukti.show', [$pesanan, $pembayaran]))
            ->assertNotFound();
    }

    public function test_bukti_yang_tidak_ada_menghasilkan_404(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesanan($pembeli);
        $pembayaran = $this->pembayaran($pesanan, 'bukti-pembayaran/hilang.png');

        $this->actingAs($pembeli)
            ->get(route('pembayaran.bukti.show', [$pesanan, $pembayaran]))
            ->assertNotFound();
    }

    public function test_bukti_rusak_tidak_dilayani_sebagai_gambar(): void
    {
        Storage::disk('local')->put(
            'bukti-pembayaran/akses/rusak.jpg',
            'INI BUKAN GAMBAR VALID',
        );

        $pesanan = $this->pesanan($this->pembeli());
        $pembayaran = $this->pembayaran(
            $pesanan,
            'bukti-pembayaran/akses/rusak.jpg',
        );

        $this->actingAs($this->admin())
            ->get(route('admin.pembayaran.bukti', $pembayaran))
            ->assertNotFound();
    }

    public function test_admin_dapat_melihat_bukti(): void
    {
        $pesanan = $this->pesanan($this->pembeli());
        $pembayaran = $this->pembayaran($pesanan);

        $this->actingAs($this->admin())
            ->get(route('admin.pembayaran.bukti', $pembayaran))
            ->assertOk();
    }

    public function test_pembeli_tidak_dapat_mengakses_route_bukti_admin(): void
    {
        $pembeli = $this->pembeli();
        $pesanan = $this->pesanan($pembeli);
        $pembayaran = $this->pembayaran($pesanan);

        $this->actingAs($pembeli)
            ->get(route('admin.pembayaran.bukti', $pembayaran))
            ->assertForbidden();
    }

    public function test_tamu_tidak_dapat_mengakses_bukti(): void
    {
        $pesanan = $this->pesanan($this->pembeli());
        $pembayaran = $this->pembayaran($pesanan);

        $this->get(route('pembayaran.bukti.show', [$pesanan, $pembayaran]))
            ->assertRedirect(route('login'));
    }

    private function pembayaran(Pesanan $pesanan, ?string $path = null): Pembayaran
    {
        return Pembayaran::factory()->create([
            'pesanan_id' => $pesanan->pesanan_id,
            'file_bukti' => $path ?? $this->path,
        ]);
    }
}
