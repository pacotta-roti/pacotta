<?php

namespace Tests\Unit;

use App\Support\Kontak;
use PHPUnit\Framework\TestCase;

class KontakTest extends TestCase
{
    public function test_wb_srch_001_normalisasi_dan_untuk_pencarian_menangani_format_nomor_dan_teks_tanpa_digit(): void
    {
        $this->assertSame('6281234567890', Kontak::normalisasi('081234567890'));
        $this->assertSame('6281234567890', Kontak::normalisasi('6281234567890'));
        $this->assertSame('6281234567890', Kontak::normalisasi('+62 812-3456-7890'));
        $this->assertSame('6281234567890', Kontak::normalisasi(' 0812 3456 7890 '));
        $this->assertSame('', Kontak::normalisasi('tanpa digit'));
        $this->assertSame('', Kontak::normalisasi(''));

        $this->assertSame('6281234567890', Kontak::untukPencarian('0812-3456-7890'));
        $this->assertSame('6281234567890', Kontak::untukPencarian('+62 812 3456 7890'));
        $this->assertNull(Kontak::untukPencarian('tanpa digit'));
        $this->assertNull(Kontak::untukPencarian(''));
    }
}
