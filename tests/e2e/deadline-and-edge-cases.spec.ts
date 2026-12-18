import path from 'node:path';
import { expect, type Page, test } from '@playwright/test';

const proofFile = path.resolve('public/images/qris.png');
const SKIP_REASON =
    'Skipped / Manual Only (Memerlukan akses inbox email eksternal atau kontrol waktu UI)';

async function registerBuyer(
    page: Page,
    name: string,
    email: string,
): Promise<void> {
    await page.goto('/register');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Nomor HP').fill('081234567892');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Sandi', { exact: true }).fill('PasswordE2E123!');
    await page
        .getByLabel('Verifikasi sandi', { exact: true })
        .fill('PasswordE2E123!');
    await page.getByRole('button', { name: 'Daftar' }).click();

    await expect(page).toHaveURL(/\/$/, { timeout: 30_000 });
}

function formatDate(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

async function addMenuToCart(page: Page): Promise<void> {
    await page.goto('/');

    const menu = page
        .locator('article')
        .filter({ hasText: 'Choco Roka' })
        .getByRole('button', { name: /Pilih dan kustomisasi/i });

    await menu.click();
    await page
        .getByRole('button', { name: 'Tambahkan ke keranjang' })
        .click();

    await expect(page).toHaveURL(/\/keranjang$/, { timeout: 15_000 });
}

async function createOrder(
    page: Page,
    executionDate: string,
    address = 'Jl. Deadline E2E No. 1, Surabaya',
): Promise<void> {
    await page.getByRole('button', { name: /Checkout \(1 kue\)/ }).click();
    await expect(page).toHaveURL(/\/pemesanan$/);

    await page.getByRole('radio', { name: 'Delivery' }).click();
    await page.getByLabel(/Alamat pengiriman/i).fill(address);
    await page.getByLabel(/Tanggal pengiriman/i).fill(executionDate);
    await page.getByRole('button', { name: 'Konfirmasi Pesanan' }).click();
}

async function loginAdmin(page: Page): Promise<void> {
    await page.goto('/admin/login');
    await page.getByLabel('Email').fill('admin-e2e@example.com');
    await page.getByLabel('Password').fill('AdminPasswordE2E123!');
    await page.getByRole('button', { name: 'Masuk' }).click();

    await expect(page).toHaveURL(/\/admin\/kelola-toko$/);
}

async function approveOrder(page: Page, customerName: string): Promise<void> {
    await page.goto('/admin/kelola-toko');

    const orderRow = page
        .locator('tbody tr')
        .filter({ hasText: customerName });

    await expect(orderRow).toBeVisible();
    await orderRow
        .getByRole('button', { name: /Konfirmasi PCT-/ })
        .click();

    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await modal.getByLabel(/Harga ongkir/i).fill('Rp10.000');
    await modal.getByRole('button', { name: 'Konfirmasi' }).click();

    await expect(page).toHaveURL(/\/admin\/daftar-pesanan$/);
}

test.skip(
    `PB-13-P / PB-13-N / KW-04 - pemesanan H+1 dan batas 19.00 WIB [${SKIP_REASON}]`,
    async () => {},
);

test.skip(
    `PB-26-P / PB-26-N / AD-26-P / AD-26-N / KW-11 - pembatalan otomatis lewat deadline [${SKIP_REASON}]`,
    async () => {},
);

test('PB-24 / KW-09 - bukti ditolak dan alasan terlihat oleh pembeli', async ({
    browser,
}) => {
    test.setTimeout(180_000);

    const buyerContext = await browser.newContext();
    const adminContext = await browser.newContext();
    const buyer = await buyerContext.newPage();
    const admin = await adminContext.newPage();

    await test.step('Pembeli membuat pesanan dan mengunggah bukti', async () => {
        await registerBuyer(
            buyer,
            'Pembeli Bukti Ditolak E2E',
            'pembeli-bukti-ditolak-e2e@example.com',
        );
        await addMenuToCart(buyer);

        const executionDate = new Date();
        executionDate.setDate(executionDate.getDate() + 2);
        await createOrder(buyer, formatDate(executionDate));

        await expect(
            buyer.getByRole('heading', {
                name: /Untuk konfirmasi lebih lanjut terkait kostumisasi/i,
            }),
        ).toBeVisible();

        await loginAdmin(admin);
        await approveOrder(admin, 'Pembeli Bukti Ditolak E2E');

        await buyer.goto('/lacak-pesanan');
        await expect(buyer.getByText('Pesananmu sudah diterima')).toBeVisible();
        await buyer.locator('input[type="file"]').setInputFiles(proofFile);
        await buyer
            .getByRole('button', { name: 'Kirim Bukti Pembayaran' })
            .click();
        await expect(
            buyer.getByText(/Bukti pembayaran sudah diunggah/i),
        ).toBeVisible();
    });

    await test.step('Admin menolak bukti dengan alasan', async () => {
        await admin.goto('/admin/daftar-pesanan');

        const orderRow = admin
            .locator('tbody tr')
            .filter({ hasText: 'Pembeli Bukti Ditolak E2E' });

        await expect(orderRow).toBeVisible();
        await orderRow
            .getByRole('button', { name: /Tolak bukti PCT-/ })
            .click();

        const modal = admin.getByRole('dialog');
        await modal
            .getByLabel(/Alasan penolakan bukti pembayaran/i)
            .fill('Bukti tidak terbaca, mohon unggah ulang.');
        await modal.getByRole('button', { name: 'Tolak bukti' }).click();

        await expect(
            orderRow.getByText('Menunggu upload ulang'),
        ).toBeVisible();
    });

    await test.step('Pembeli melihat alasan penolakan', async () => {
        await buyer.reload();
        await expect(
            buyer.getByRole('heading', {
                name: 'Pembayaran Anda tidak valid',
            }),
        ).toBeVisible();
        await expect(
            buyer.getByText(
                /Alasan: Bukti tidak terbaca, mohon unggah ulang\./i,
            ),
        ).toBeVisible();
    });

    await buyerContext.close();
    await adminContext.close();
});

test('AD-27 - logout Admin membatasi akses Kelola Toko', async ({ page }) => {
    await test.step('Admin login', async () => {
        await loginAdmin(page);
    });

    await test.step('Admin logout', async () => {
        await page.getByRole('button', { name: 'Keluar' }).click();
        await expect(page).toHaveURL(/\/admin\/login$/);
        await expect(
            page.getByRole('heading', { name: /Masuk ke ruang admin/i }),
        ).toBeVisible();
    });

    await test.step('Akses Kelola Toko tanpa login diarahkan kembali', async () => {
        await page.goto('/admin/kelola-toko');
        await expect(page).toHaveURL(/\/admin\/login$/);
        await expect(
            page.getByRole('heading', { name: /Masuk ke ruang admin/i }),
        ).toBeVisible();
    });
});
