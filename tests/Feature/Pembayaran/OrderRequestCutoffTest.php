<?php

namespace Tests\Feature\Pembayaran;

use App\Http\Requests\Auth\OrderRequest;
use App\Support\BatasPembayaran;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Validator;

class OrderRequestCutoffTest extends PembayaranTestCase
{
    public function test_order_request_boundary_18_59_59_19_00_00_19_00_01_wib(): void
    {
        $deadline = BatasPembayaran::untuk('2026-12-09');
        $tanggal = '2026-12-09';

        try {
            CarbonImmutable::setTestNow($deadline->subSecond());
            $this->assertFalse($this->paymentCutoffRejected($tanggal), '18:59:59 WIB harus masih diperbolehkan.');

            CarbonImmutable::setTestNow($deadline);
            $this->assertFalse($this->paymentCutoffRejected($tanggal), '19:00:00 WIB harus masih diperbolehkan.');

            CarbonImmutable::setTestNow($deadline->addSecond());
            $this->assertTrue($this->paymentCutoffRejected($tanggal), '19:00:01 WIB harus sudah terlewat.');
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_order_request_membuat_batas_dari_tanggal_pelaksanaan_wib_bukan_timezone_shift(): void
    {
        CarbonImmutable::setTestNow(
            CarbonImmutable::parse('2026-12-08 18:59:59', BatasPembayaran::ZONA_WAKTU),
        );

        try {
            $this->assertFalse($this->paymentCutoffRejected('2026-12-09'));
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_minimal_h1_asia_jakarta(): void
    {
        CarbonImmutable::setTestNow(
            CarbonImmutable::parse('2026-12-08 18:59:59', BatasPembayaran::ZONA_WAKTU),
        );

        try {
            $this->assertFalse($this->orderValidationPasses('2026-12-08'));
            $this->assertTrue($this->orderValidationPasses('2026-12-09'));
            $this->assertTrue($this->orderValidationPasses('2026-12-10'));
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    private function orderValidationPasses(string $tanggal): bool
    {
        $request = OrderRequest::create('/pemesanan', 'POST', [
            'tanggal_pelaksanaan' => $tanggal,
        ]);

        $validator = Validator::make($request->all(), $request->rules());
        $request->withValidator($validator);
        $validator->passes();

        return ! $validator->errors()->has('tanggal_pelaksanaan');
    }

    private function paymentCutoffRejected(string $tanggal): bool
    {
        $request = OrderRequest::create('/pemesanan', 'POST', [
            'tanggal_pelaksanaan' => $tanggal,
        ]);

        $validator = Validator::make($request->all(), []);
        $request->withValidator($validator);
        $validator->passes();

        /** @var list<string> $messages */
        $messages = $validator->errors()->get('tanggal_pelaksanaan');

        foreach ($messages as $message) {
            if (str_contains($message, 'H-1 pukul 19.00 WIB')) {
                return true;
            }
        }

        return false;
    }
}
