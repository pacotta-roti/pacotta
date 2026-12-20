<?php

namespace Tests\Unit;

use App\Support\BerkasPrivat;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class BerkasPrivatTest extends TestCase
{
    public function test_is_safe_path_menerima_path_valid_dalam_prefix(): void
    {
        $this->assertTrue(BerkasPrivat::isSafePath('bukti-pembayaran/1/bukti.pdf', 'bukti-pembayaran/'));
        $this->assertTrue(BerkasPrivat::isSafePath('custom-karakter/2/foto.png', 'custom-karakter/'));
        $this->assertTrue(BerkasPrivat::isSafePath('custom-karakter/2/foto.jpeg', 'custom-karakter/'));
        $this->assertTrue(BerkasPrivat::isSafePath('custom-karakter/2/foto.jpg', 'custom-karakter/'));
    }

    public function test_is_safe_path_menolak_path_tidak_aman(): void
    {
        $invalid = [
            '../bukti-pembayaran/1/bukti.pdf',
            '..\\bukti-pembayaran\\1\\bukti.pdf',
            'bukti-pembayaran/../rahasia.pdf',
            'bukti-pembayaran/1\\bukti.pdf',
            '/etc/passwd',
            'C:\\secret\\bukti.pdf',
            "bukti-pembayaran/1/bukti.pdf\0.png",
            "bukti-pembayaran/1/bukti\0.pdf",
            'bukti-pembayaran/1/bukti.txt',
            'bukti-pembayaran/1/bukti.exe',
            'custom-karakter/1/bukti.pdf', // salah prefix
            'bukti-pembayaran//bukti.pdf',
            '',
        ];

        foreach ($invalid as $path) {
            $this->assertFalse(
                BerkasPrivat::isSafePath($path, 'bukti-pembayaran/'),
                'Path seharusnya ditolak: '.$path,
            );
        }

        $this->assertFalse(BerkasPrivat::isSafePath('custom-karakter/1/../x.png', 'custom-karakter/'));
        // Catatan: nama "x.php.png" lolos isSafePath (ekstensi png), tetapi response() tetap menolak
        // bila MIME tidak cocok / realpath keluar root. Celah ini tercatat pada laporan.
    }

    public function test_response_menolak_path_tidak_aman_dengan_404(): void
    {
        Storage::fake('local');

        $this->expectException(\Symfony\Component\HttpKernel\Exception\NotFoundHttpException::class);
        BerkasPrivat::response('../secret.pdf', 'bukti-pembayaran/');
    }

    public function test_response_menolak_konten_mime_tidak_diizinkan(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('bukti-pembayaran/1/bukti.pdf', 'bukan pdf asli');

        $this->expectException(\Symfony\Component\HttpKernel\Exception\NotFoundHttpException::class);
        BerkasPrivat::response('bukti-pembayaran/1/bukti.pdf', 'bukti-pembayaran/');
    }

    public function test_wb_file_007_ekstensi_jpg_tapi_mime_luar_allowlist_mengembalikan_null(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('bukti-pembayaran/1/salah.jpg', 'GIF89a bukan jpeg'); // text/plain-like content, bukan JPEG

        $this->assertNull(BerkasPrivat::mimeType('bukti-pembayaran/1/salah.jpg', 'bukti-pembayaran/'));
        $this->assertFalse(BerkasPrivat::tersedia('bukti-pembayaran/1/salah.jpg', 'bukti-pembayaran/'));
    }

    public function test_response_menolak_symlink_yang_mengarah_keluar_storage_root(): void
    {
        if (PHP_OS_FAMILY === 'Windows') {
            $this->markTestSkipped('Pembuatan symlink di Windows memerlukan privilege khusus; WB-FILE-008 diverifikasi manual/di Linux CI.');
        }

        Storage::fake('local');
        $outside = tempnam(sys_get_temp_dir(), 'wbfile');
        $this->assertIsString($outside);
        file_put_contents($outside, "%PDF-1.4\n%fake\n");

        $targetDir = Storage::disk('local')->path('bukti-pembayaran/1');
        if (! is_dir($targetDir)) {
            mkdir($targetDir, 0777, true);
        }

        $link = $targetDir.DIRECTORY_SEPARATOR.'link.pdf';
        if (! @symlink($outside, $link)) {
            @unlink($outside);
            $this->markTestSkipped('Symlink tidak dapat dibuat pada lingkungan ini.');
        }

        try {
            $this->expectException(\Symfony\Component\HttpKernel\Exception\NotFoundHttpException::class);
            BerkasPrivat::response('bukti-pembayaran/1/link.pdf', 'bukti-pembayaran/');
        } finally {
            @unlink($link);
            @unlink($outside);
        }
    }
}
