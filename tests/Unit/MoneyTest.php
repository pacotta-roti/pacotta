<?php

namespace Tests\Unit;

use App\Support\Money;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;

class MoneyTest extends TestCase
{
    public function test_decimal_money_is_converted_to_cents_without_float_math(): void
    {
        $this->assertSame(0, Money::toCents(0));
        $this->assertSame(0, Money::toCents('0.00'));
        $this->assertSame(1, Money::toCents('0.01'));
        $this->assertSame(5, Money::toCents('0.05'));
        $this->assertSame(50, Money::toCents('0.50'));
        $this->assertSame(100, Money::toCents('1'));
        $this->assertSame(105, Money::toCents('1.05'));
        $this->assertSame(150, Money::toCents('1.5'));
        $this->assertSame(500050, Money::toCents('5000.50'));

        $this->assertSame('0.00', Money::fromCents(0));
        $this->assertSame('0.01', Money::fromCents(1));
        $this->assertSame('1.05', Money::fromCents(105));
        $this->assertSame('5000.50', Money::fromCents(500050));
    }

    public function test_invalid_money_is_rejected(): void
    {
        $invalidValues = [
            '-1',
            '1,000',
            '1.000,00',
            '1.001',
            '1e3',
            'abc',
            '',
            null,
        ];

        foreach ($invalidValues as $value) {
            try {
                Money::toCents($value);
                $this->fail('Invalid money should be rejected.');
            } catch (InvalidArgumentException) {
                $this->addToAssertionCount(1);
            }
        }
    }
}
