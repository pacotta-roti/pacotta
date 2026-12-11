import { expect, test } from '@playwright/test';

async function registerBuyer(page: import('@playwright/test').Page): Promise<void> {
    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;

    await page.goto('/register');
    await page.getByLabel('Nama').fill('Pembeli White Box');
    await page.getByLabel('Nomor HP').fill('081234567890');
    await page.getByLabel('Email').fill(`white-box-${suffix}@example.com`);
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

test('CART-27 double submit before response sends only one request', async ({
    page,
}) => {
    await registerBuyer(page);
    await openCustomizationPanel(page);

    let requestCount = 0;
    let releaseResponse: (() => void) | undefined;
    const responseGate = new Promise<void>((resolve) => {
        releaseResponse = resolve;
    });

    await page.route('**/keranjang/items', async (route) => {
        requestCount += 1;
        await responseGate;
        await route.abort('failed');
    });

    await page.evaluate(() => {
        const button = Array.from(
            document.querySelectorAll<HTMLButtonElement>('button[type="submit"]'),
        ).find((candidate) =>
            candidate.textContent?.includes('Tambahkan ke keranjang'),
        );

        if (!button) {
            throw new Error('Submit button not found');
        }

        button.click();
        button.click();
    });

    await page.waitForTimeout(250);
    expect(requestCount).toBe(1);
    releaseResponse?.();
});

test('CART-28 failed add-to-cart displays an error message', async ({
    page,
}) => {
    await registerBuyer(page);
    await openCustomizationPanel(page);

    await page.route('**/keranjang/items', async (route) => {
        await route.fulfill({
            status: 422,
            contentType: 'application/json',
            body: JSON.stringify({
                message: 'Item keranjang tidak dapat disimpan.',
                errors: {
                    menu_id: ['Menu tidak tersedia.'],
                },
            }),
        });
    });

    await page
        .getByRole('button', { name: 'Tambahkan ke keranjang' })
        .click();

    await expect(
        page.getByText(/Item keranjang tidak dapat disimpan/i),
    ).toBeVisible();
});
