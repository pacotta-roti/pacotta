import path from 'node:path';
import { expect, type Page, test } from '@playwright/test';

const proofFile = path.resolve('public/images/qris.png');

async function setServerTime(page: Page, time: string | null): Promise<void> {
    await page.goto('/up');

    const response = await page.evaluate(async (value) => {
        const result = await fetch('/_e2e/time', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
            },
            body: JSON.stringify({ time: value }),
        });

        return {
            status: result.status,
            body: await result.text(),
        };
    }, time);

    expect(
        response.status,
        `Helper waktu gagal: ${response.status} ${response.body}`,
    ).toBe(200);

    const payload = JSON.parse(response.body) as {
        now: string;
        now_jakarta: string;
    };

    if (time !== null) {
        expect(payload.now).toContain(
            new Date(time).toISOString().slice(0, 19),
        );
        expect(payload.now_jakarta).toContain(
            time.slice(0, 19).replace('T', 'T'),
        );
    }
}

async function runExpiryScheduler(page: Page): Promise<void> {
    const response = await page.evaluate(async () => {
        const result = await fetch('/_e2e/run-expiry-scheduler', {
            method: 'POST',
            headers: {
                Accept: 'application/json',
            },
        });

        return {
            status: result.status,
            body: await result.text(),
        };
    });

    expect(
        response.status,
        `Scheduler gagal: ${response.status} ${response.body}`,
    ).toBe(200);
}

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

async function addMenuToCart(page: Page): Promise<void> {
    await page.goto('/');

    const menu = page
        .locator('article')
        .filter({ hasText: 'Choco Roka' })
        .getByRole('button', { name: /Pilih dan kustomisasi/i });

    await menu.click();
    const cartRequest = page.waitForResponse(
        (response) =>
            response.url().includes('/keranjang/items') &&
            response.request().method() === 'POST',
    );
    await page
        .getByRole('button', { name: 'Tambahkan ke keranjang' })
        .click();
    await cartRequest;
    await page.goto('/keranjang');

    await expect(page).toHaveURL(/\/keranjang$/);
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

test.afterEach(async ({ page }) => {
    await setServerTime(page, null);
});

test('PB-13 / KW-04 - pemesanan H+1 ditolak setelah pukul 19.00 WIB', async ({
    page,
}) => {
    test.setTimeout(120_000);

    await page.clock.install({
        time: new Date('2026-12-10T19:05:00+07:00'),
    });
    await setServerTime(page, '2026-12-10T19:05:00+07:00');

    await test.step('Pembeli membuat pesanan untuk besok', async () => {
        await registerBuyer(
            page,
            'Pembeli Deadline E2E',
            'pembeli-deadline-e2e@example.com',
        );
        await addMenuToCart(page);
        await createOrder(page, '2026-12-11');
    });

    await test.step('UI menolak pemesanan dan meminta H+2', async () => {
        await expect(
            page.getByText(
                /Tanggal yang dipilih tidak tersedia\. Pilih tanggal minimal 2026-12-12/i,
            ),
        ).toBeVisible();
        await expect(page).toHaveURL(/\/pemesanan$/);
        await expect(
            page.getByRole('heading', {
                name: /Untuk konfirmasi lebih lanjut terkait kostumisasi/i,
            }),
        ).not.toBeVisible();
    });
});

test('PB-26 / AD-26 / KW-11 - scheduler membatalkan pesanan melewati deadline', async ({
    browser,
}) => {
    test.setTimeout(180_000);

    const buyerContext = await browser.newContext();
    const adminContext = await browser.newContext();
    const buyer = await buyerContext.newPage();
    const admin = await adminContext.newPage();

    await buyer.clock.install({
        time: new Date('2026-12-10T18:50:00+07:00'),
    });
    await admin.clock.install({
        time: new Date('2026-12-10T18:50:00+07:00'),
    });
    await setServerTime(buyer, '2026-12-10T18:50:00+07:00');

    await test.step('Pembeli membuat pesanan besok sebelum deadline', async () => {
        await registerBuyer(
            buyer,
            'Pembeli Scheduler E2E',
            'pembeli-scheduler-e2e@example.com',
        );
        await addMenuToCart(buyer);
        await createOrder(buyer, '2026-12-11');

        await expect(
            buyer.getByRole('heading', {
                name: /Untuk konfirmasi lebih lanjut terkait kostumisasi/i,
            }),
        ).toBeVisible();
    });

    await test.step('Admin menyetujui pesanan', async () => {
        await loginAdmin(admin);
        await approveOrder(admin, 'Pembeli Scheduler E2E');
    });

    await test.step('Waktu dimajukan melewati H-1 pukul 19.00 WIB', async () => {
        await buyer.clock.setSystemTime(
            new Date('2026-12-10T19:05:00+07:00'),
        );
        await admin.clock.setSystemTime(
            new Date('2026-12-10T19:05:00+07:00'),
        );
        await setServerTime(buyer, '2026-12-10T19:05:00+07:00');

        await runExpiryScheduler(buyer);
    });

    await test.step('Pembeli melihat pembatalan otomatis', async () => {
        await buyer.goto('/lacak-pesanan');
        await expect(
            buyer.getByRole('heading', {
                name: 'Pesanan dibatalkan oleh sistem.',
            }),
        ).toBeVisible();
        await expect(
            buyer.getByText(/Batas waktu pembayaran terlewat/i),
        ).toBeVisible();
    });

    await test.step('Admin melihat pesanan Dibatalkan', async () => {
        await admin.goto('/admin/daftar-pesanan');

        const orderRow = admin
            .locator('tbody tr')
            .filter({ hasText: 'Pembeli Scheduler E2E' });

        await expect(orderRow).toBeVisible();
        await expect(orderRow.getByText('Dibatalkan').first()).toBeVisible();
    });

    await buyerContext.close();
    await adminContext.close();
});

test('PB-24 / KW-09 - bukti ditolak dan alasan terlihat oleh pembeli', async ({
    browser,
}) => {
    test.setTimeout(180_000);

    const buyerContext = await browser.newContext();
    const adminContext = await browser.newContext();
    const buyer = await buyerContext.newPage();
    const admin = await adminContext.newPage();

    await setServerTime(buyer, '2026-12-10T10:00:00+07:00');
    await buyer.clock.install({
        time: new Date('2026-12-10T10:00:00+07:00'),
    });

    await test.step('Pembeli membuat pesanan dan mengunggah bukti', async () => {
        await registerBuyer(
            buyer,
            'Pembeli Bukti Ditolak E2E',
            'pembeli-bukti-ditolak-e2e@example.com',
        );
        await addMenuToCart(buyer);
        await createOrder(buyer, '2026-12-12');

        await expect(
            buyer.getByRole('heading', {
                name: /Untuk konfirmasi lebih lanjut terkait kostumisasi/i,
            }),
        ).toBeVisible();

        await loginAdmin(admin);
        await approveOrder(admin, 'Pembeli Bukti Ditolak E2E');

        await buyer.goto('/lacak-pesanan');
        await expect(buyer.getByText('Pesananmu sudah diterima')).toBeVisible();
        await buyer
            .locator('input[type="file"]')
            .setInputFiles(proofFile);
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
