import { expect, test } from '@playwright/test';

const SKIP_REASON =
    'Skipped / Manual Only (Memerlukan simulasi kegagalan penyimpanan di luar UI)';

async function registerBuyer(page: import('@playwright/test').Page): Promise<void> {
    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;

    await page.goto('/register');
    await page.getByLabel('Nama').fill('Pembeli Cart E2E');
    await page.getByLabel('Nomor HP').fill('081234567890');
    await page.getByLabel('Email').fill(`cart-${suffix}@example.com`);
    await page.getByLabel('Sandi', { exact: true }).fill('PasswordE2E123!');
    await page
        .getByLabel('Verifikasi sandi', { exact: true })
        .fill('PasswordE2E123!');
    await page.getByRole('button', { name: 'Daftar' }).click();
    await expect(page).toHaveURL(/\/$/, { timeout: 30_000 });
}

async function openCustomizationPanel(
    page: import('@playwright/test').Page,
): Promise<void> {
    await page.goto('/');
    const product = page
        .locator('article')
        .filter({ hasText: 'Choco Roka' })
        .getByRole('button', { name: /Pilih dan kustomisasi/i });

    await product.click();
    await expect(
        page.getByRole('button', { name: 'Tambahkan ke keranjang' }),
    ).toBeVisible();
}

test('PB-36 / CART-27 - klik ganda menambahkan tepat satu item keranjang', async ({
    page,
}) => {
    await registerBuyer(page);
    await openCustomizationPanel(page);

    await page
        .getByRole('button', { name: 'Tambahkan ke keranjang' })
        .click({ clickCount: 2, delay: 0 });

    await expect(page).toHaveURL(/\/keranjang$/, { timeout: 15_000 });
    await expect(page.getByRole('button', { name: /Checkout \(1 kue\)/ })).toBeVisible();
});

test.skip(
    `PB-37 / CART-28 - kegagalan simpan keranjang menampilkan pesan [${SKIP_REASON}]`,
    async () => {},
);
