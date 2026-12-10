import { expect, test } from '@playwright/test';

function formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

test('alur publik: Pesan wajib login dan pemesanan minimal H+1', async ({
    page,
}) => {
    await page.goto('/');

    await expect(
        page.getByRole('heading', {
            name: /Pilihan dari dapur kami/i,
        }),
    ).toBeVisible();

    const firstAvailableProduct = page
        .getByRole('button', {
            name: /Pilih dan kustomisasi/i,
        })
        .filter({ visible: true })
        .first();

    await expect(firstAvailableProduct).toBeEnabled();
    await firstAvailableProduct.click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(
        page.getByRole('heading', {
            name: /Selamat datang kembali/i,
        }),
    ).toBeVisible();

    await page.getByRole('link', { name: 'Daftar sekarang' }).click();
    await expect(page).toHaveURL(/\/register$/);

    const uniqueSuffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;

    await page.getByLabel('Nama').fill('Pembeli E2E');
    await page.getByLabel('Nomor HP').fill('081234567890');
    await page.getByLabel('Email').fill(`pembeli-${uniqueSuffix}@example.com`);
    await page.getByLabel('Sandi', { exact: true }).fill('PasswordE2E123!');
    await page
        .getByLabel('Verifikasi sandi', { exact: true })
        .fill('PasswordE2E123!');
    await page.getByRole('button', { name: 'Daftar' }).click();

    await expect(page).toHaveURL(/\/$/, { timeout: 30_000 });

    await page.goto('/');
    await expect(
        page.getByRole('heading', {
            name: /Pilihan dari dapur kami/i,
        }),
    ).toBeVisible();

    const authenticatedProduct = page
        .getByRole('button', {
            name: /Pilih dan kustomisasi/i,
        })
        .filter({ visible: true })
        .first();

    await expect(authenticatedProduct).toBeEnabled();
    await authenticatedProduct.click();
    await page.getByRole('button', { name: 'Tambahkan ke keranjang' }).click();

    await expect(page).toHaveURL(/\/keranjang$/);
    await page.getByRole('button', { name: /Checkout \(1 kue\)/ }).click();

    await expect(page).toHaveURL(/\/pemesanan$/);

    await page.getByRole('radio', { name: 'Pick-up' }).click();

    const today = new Date();
    const dayAfterTomorrow = new Date(today);
    dayAfterTomorrow.setDate(today.getDate() + 2);

    const dateInput = page.getByLabel(/Tanggal diambil/i);
    await dateInput.fill(formatDate(today));
    await page.getByRole('button', { name: 'Konfirmasi Pesanan' }).click();

    await expect(
        page.getByText(/Tanggal yang dipilih tidak tersedia/i),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/pemesanan$/);
    await expect(
        page.getByRole('heading', {
            name: /Untuk konfirmasi lebih lanjut terkait kostumisasi/i,
        }),
    ).not.toBeVisible();

    await dateInput.fill(formatDate(dayAfterTomorrow));
    await page.getByRole('button', { name: 'Konfirmasi Pesanan' }).click();

    await expect(
        page.getByRole('heading', {
            name: /Untuk konfirmasi lebih lanjut terkait kostumisasi/i,
        }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/pemesanan$/);
});
