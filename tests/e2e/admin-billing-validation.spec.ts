import path from 'node:path';
import { expect, type Page, test } from '@playwright/test';

const referenceFile = path.resolve(
    'public/images/strawberry-shortcake.png',
);
const ADMIN_PASSWORD = 'AdminPasswordE2E123!';

function formatDate(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function parseRp(text: string): number {
    const digits = text.replace(/\D/g, '');
    return digits ? Number.parseInt(digits, 10) : 0;
}

async function registerBuyer(page: Page, name: string): Promise<void> {
    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    await page.goto('/register');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Nomor HP').fill('081234567893');
    await page.getByLabel('Email').fill(`billing-${suffix}@example.com`);
    await page.getByLabel('Sandi', { exact: true }).fill('PasswordE2E123!');
    await page
        .getByLabel('Verifikasi sandi', { exact: true })
        .fill('PasswordE2E123!');
    await page.getByRole('button', { name: 'Daftar' }).click();
    await expect(page).toHaveURL(/\/$/, { timeout: 30_000 });
}

async function createCustomOrder(page: Page, customerName: string): Promise<void> {
    await registerBuyer(page, customerName);

    await page.goto('/');
    await page
        .locator('article')
        .filter({ hasText: 'Choco Roka' })
        .getByRole('button', { name: /Pilih dan kustomisasi/i })
        .click();

    const panel = page.locator('#panel-kustomisasi');
    for (const label of ['Rosegold candle', 'Cake knife']) {
        await panel.getByRole('checkbox', { name: label }).check();
    }
    await panel.getByRole('checkbox', { name: 'Aktifkan custom design' }).check();
    await panel.locator('input[type="file"]').setInputFiles(referenceFile);
    await panel
        .getByLabel('Catatan untuk dapur')
        .fill('Custom karakter ulang tahun dengan warna pink.');
    await panel.getByRole('button', { name: 'Tambahkan ke keranjang' }).click();
    await expect(page).toHaveURL(/\/keranjang$/, { timeout: 15_000 });

    await page.getByRole('button', { name: /Checkout \(1 kue\)/ }).click();
    await expect(page).toHaveURL(/\/pemesanan$/);
    await page.getByRole('radio', { name: 'Delivery' }).click();
    await page
        .getByLabel(/Alamat pengiriman/i)
        .fill('Jl. Billing E2E No. 1, Surabaya');
    const executionDate = new Date();
    executionDate.setDate(executionDate.getDate() + 2);
    await page
        .getByLabel(/Tanggal pengiriman/i)
        .fill(formatDate(executionDate));
    await page.getByRole('button', { name: 'Konfirmasi Pesanan' }).click();
    await expect(
        page.getByRole('heading', {
            name: /Untuk konfirmasi lebih lanjut terkait kostumisasi/i,
        }),
    ).toBeVisible();
}

async function loginAdmin(page: Page): Promise<void> {
    await page.goto('/admin/login');
    await page.getByLabel('Email').fill('admin-e2e@example.com');
    await page.getByLabel('Password').fill(ADMIN_PASSWORD);
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page).toHaveURL(/\/admin\/kelola-toko$/);
}

async function openConfirmModal(
    admin: Page,
    customerName: string,
): Promise<void> {
    await admin.goto('/admin/kelola-toko');
    const orderRow = admin.locator('tbody tr').filter({ hasText: customerName });
    await expect(orderRow).toBeVisible();
    await orderRow.getByRole('button', { name: /Konfirmasi PCT-/ }).click();
    await expect(admin.getByRole('dialog')).toBeVisible();
}

test('AD-07-P - pilihan additional pembeli tampil hanya-baca di detail admin', async ({
    browser,
}) => {
    test.setTimeout(120_000);
    const buyerContext = await browser.newContext();
    const adminContext = await browser.newContext();
    const buyer = await buyerContext.newPage();
    const admin = await adminContext.newPage();
    const customerName = 'Additional Readonly E2E';

    await createCustomOrder(buyer, customerName);
    await loginAdmin(admin);

    await admin.goto('/admin/kelola-toko');
    const orderRow = admin.locator('tbody tr').filter({ hasText: customerName });
    await orderRow.getByRole('button', { name: 'Lihat detail' }).click();

    const detail = admin.getByRole('dialog');
    await expect(detail.getByText(/Rosegold candle/)).toBeVisible();
    await expect(detail.getByText(/Cake knife/)).toBeVisible();
    await expect(detail.locator('input')).toHaveCount(0);
    await expect(detail.getByRole('checkbox')).toHaveCount(0);
    await expect(
        detail.getByRole('button', { name: /Tambah|Ubah|Hapus/i }),
    ).toHaveCount(0);

    await buyerContext.close();
    await adminContext.close();
});

test('AD-07-N - modal konfirmasi tidak menyediakan edit additional item', async ({
    browser,
}) => {
    test.setTimeout(120_000);
    const buyerContext = await browser.newContext();
    const adminContext = await browser.newContext();
    const buyer = await buyerContext.newPage();
    const admin = await adminContext.newPage();
    const customerName = 'Additional No Edit E2E';

    await createCustomOrder(buyer, customerName);
    await loginAdmin(admin);
    await openConfirmModal(admin, customerName);

    const modal = admin.getByRole('dialog');
    await expect(modal.getByRole('checkbox')).toHaveCount(0);
    await expect(
        modal.getByRole('button', { name: /Tambah|Ubah|Hapus item/i }),
    ).toHaveCount(0);
    await expect(modal.getByRole('textbox')).toHaveCount(2);

    await buyerContext.close();
    await adminContext.close();
});

test('AD-08-P - satu kolom harga tambahan memengaruhi total tagihan akhir', async ({
    browser,
}) => {
    test.setTimeout(120_000);
    const buyerContext = await browser.newContext();
    const adminContext = await browser.newContext();
    const buyer = await buyerContext.newPage();
    const admin = await adminContext.newPage();
    const customerName = 'Harga Tambahan E2E';

    await createCustomOrder(buyer, customerName);
    await loginAdmin(admin);
    await openConfirmModal(admin, customerName);

    const modal = admin.getByRole('dialog');
    await expect(
        modal.getByLabel('Harga tambahan (termasuk custom)'),
    ).toHaveCount(1);
    await expect(
        modal.getByRole('link', { name: 'Lihat foto referensi' }),
    ).toBeVisible();

    await modal.getByLabel(/Harga ongkir/i).fill('Rp20.000');
    await modal
        .getByLabel('Harga tambahan (termasuk custom)')
        .fill('Rp15.000');

    const subtotal = parseRp(
        await modal.getByText('Subtotal pesanan').locator('..').innerText(),
    );
    const total = parseRp(
        await modal
            .getByText('Total tagihan akhir')
            .locator('..')
            .innerText(),
    );
    expect(total).toBe(subtotal + 20_000 + 15_000);

    await modal.getByRole('button', { name: 'Konfirmasi' }).click();
    await expect(admin).toHaveURL(/\/admin\/daftar-pesanan$/);
    await expect(
        admin.locator('tbody tr').filter({ hasText: customerName }).getByText('Diterima'),
    ).toBeVisible();

    await buyerContext.close();
    await adminContext.close();
});

test('AD-08-N - harga tambahan negatif/kosong/huruf tidak langsung menjadi Rp0', async ({
    browser,
}) => {
    test.setTimeout(120_000);
    const buyerContext = await browser.newContext();
    const adminContext = await browser.newContext();
    const buyer = await buyerContext.newPage();
    const admin = await adminContext.newPage();
    const customerName = 'Harga Invalid E2E';

    await createCustomOrder(buyer, customerName);
    await loginAdmin(admin);
    await openConfirmModal(admin, customerName);

    const modal = admin.getByRole('dialog');
    const additional = modal.getByLabel('Harga tambahan (termasuk custom)');
    const confirmButton = modal.getByRole('button', { name: 'Konfirmasi' });

    await additional.fill('-5000');
    await expect(
        modal.getByText(/Harga tambahan wajib diisi angka >= 0\./),
    ).toBeVisible();
    await expect(confirmButton).toBeDisabled();

    await additional.fill('');
    await expect(confirmButton).toBeDisabled();

    await additional.fill('abc');
    await expect(confirmButton).toBeDisabled();

    await additional.fill('60000ka');
    await expect(confirmButton).toBeEnabled();
    expect(
        parseRp(
            await modal.getByText('Total tagihan akhir').locator('..').innerText(),
        ),
    ).toBeGreaterThanOrEqual(60_000);

    await buyerContext.close();
    await adminContext.close();
});
