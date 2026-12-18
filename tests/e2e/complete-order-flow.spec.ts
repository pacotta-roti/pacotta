import path from 'node:path';
import { expect, test } from '@playwright/test';

function formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

test('AD-07 / AD-08 / PB-19 - alur lengkap: custom, approval admin, QRIS, pembayaran, dan selesai', async ({
    browser,
}) => {
    test.setTimeout(180_000);

    const buyerContext = await browser.newContext();
    const adminContext = await browser.newContext();
    const buyer = await buyerContext.newPage();
    const admin = await adminContext.newPage();

    const referenceFile = path.resolve(
        'public/images/strawberry-shortcake.png',
    );
    const proofFile = path.resolve('public/images/qris.png');
    const buyerEmail = 'pembeli-lengkap-e2e@example.com';
    const buyerPassword = 'PasswordE2E123!';

    await test.step('Pembeli registrasi dan membuka menu uji', async () => {
        await buyer.goto('/register');
        await buyer.getByLabel('Nama').fill('Pembeli Lengkap E2E');
        await buyer.getByLabel('Nomor HP').fill('081234567891');
        await buyer.getByLabel('Email').fill(buyerEmail);
        await buyer
            .getByLabel('Sandi', { exact: true })
            .fill(buyerPassword);
        await buyer
            .getByLabel('Verifikasi sandi', { exact: true })
            .fill(buyerPassword);
        await buyer.getByRole('button', { name: 'Daftar' }).click();

        await expect(buyer).toHaveURL(/\/$/, { timeout: 30_000 });

        const firstMenu = buyer
            .locator('article')
            .filter({ hasText: 'Choco Roka' })
            .getByRole('button', {
                name: /Pilih dan kustomisasi/i,
            });

        await expect(firstMenu).toBeEnabled();
        await firstMenu.click();
    });

    await test.step('Pembeli memilih empat additional dan upload referensi custom', async () => {
        const panel = buyer.locator('#panel-kustomisasi');

        await expect(panel).toBeVisible();

        for (const label of [
            'Rosegold candle',
            'Cake knife',
            'Gift package',
            'Paperbag',
        ]) {
            await panel.getByRole('checkbox', { name: label }).check();
        }

        await panel
            .getByRole('checkbox', { name: 'Aktifkan custom design' })
            .check();
        await panel
            .locator('input[type="file"]')
            .setInputFiles(referenceFile);
        await panel
            .getByLabel('Catatan untuk dapur')
            .fill('Custom karakter ulang tahun dengan warna pink.');

        await expect(panel.getByText('strawberry-shortcake.png')).toBeVisible();
        await panel
            .getByRole('button', { name: 'Tambahkan ke keranjang' })
            .click();
        await expect(buyer).toHaveURL(/\/keranjang$/, { timeout: 15_000 });

        await expect(buyer).toHaveURL(/\/keranjang$/);
        await expect(
            buyer.getByText(
                /Rosegold candle · Cake knife · Gift package · Paperbag/,
            ),
        ).toBeVisible();
    });

    await test.step('Pembeli membuat pesanan Delivery untuk H+2', async () => {
        await buyer
            .getByRole('button', { name: /Checkout \(1 kue\)/ })
            .click();

        await expect(buyer).toHaveURL(/\/pemesanan$/);
        await buyer.getByRole('radio', { name: 'Delivery' }).click();
        await buyer
            .getByLabel(/Alamat pengiriman/i)
            .fill('Jl. E2E Pacotta No. 10, Surabaya');

        const executionDate = new Date();
        executionDate.setDate(executionDate.getDate() + 2);

        await buyer
            .getByLabel(/Tanggal pengiriman/i)
            .fill(formatDate(executionDate));
        await buyer
            .getByRole('button', { name: 'Konfirmasi Pesanan' })
            .click();

        await expect(
            buyer.getByRole('heading', {
                name: /Untuk konfirmasi lebih lanjut terkait kostumisasi/i,
            }),
        ).toBeVisible();
    });

    await test.step('Admin login dan meninjau pesanan baru', async () => {
        await admin.goto('/admin/login');
        await admin.getByLabel('Email').fill('admin-e2e@example.com');
        await admin
            .getByLabel('Password')
            .fill('AdminPasswordE2E123!');
        await admin.getByRole('button', { name: 'Masuk' }).click();

        await expect(admin).toHaveURL(/\/admin\/kelola-toko$/);

        const orderRow = admin
            .locator('tbody tr')
            .filter({ hasText: 'Pembeli Lengkap E2E' });

        await expect(orderRow).toBeVisible();
        await orderRow.getByRole('button', { name: 'Lihat detail' }).click();

        const detailModal = admin.getByRole('dialog');
        await expect(detailModal.getByText(/Rosegold candle/)).toBeVisible();
        await expect(detailModal.getByText(/Cake knife/)).toBeVisible();
        await expect(detailModal.getByText(/Gift package/)).toBeVisible();
        await expect(detailModal.getByText(/Paperbag/)).toBeVisible();

        // AD-07: pilihan additional pembeli bersifat hanya-baca bagi admin.
        await expect(detailModal.locator('input')).toHaveCount(0);
        await expect(detailModal.getByRole('checkbox')).toHaveCount(0);
        await expect(
            detailModal.getByRole('button', { name: /Tambah|Ubah|Hapus/i }),
        ).toHaveCount(0);
        await detailModal.getByRole('button', { name: 'Tutup' }).click();

        await orderRow
            .getByRole('button', { name: /Konfirmasi PCT-/ })
            .click();
    });

    await test.step('Admin menetapkan harga custom, ongkir, dan menyetujui', async () => {
        const modal = admin.getByRole('dialog');

        await expect(modal).toBeVisible();
        await expect(
            modal.getByRole('link', { name: 'Lihat foto referensi' }),
        ).toBeVisible();

        await modal.getByLabel(/Harga ongkir/i).fill('Rp20.000');
        await modal
            .getByLabel('Harga tambahan (termasuk custom)')
            .fill('Rp15.000');
        await modal.getByRole('button', { name: 'Konfirmasi' }).click();

        await expect(admin).toHaveURL(/\/admin\/daftar-pesanan$/);
        await expect(
            admin.getByText('Pembeli Lengkap E2E').first(),
        ).toBeVisible();
    });

    await test.step('Pembeli melihat QRIS statis dan mengunggah bukti sebelum deadline', async () => {
        await buyer.goto('/lacak-pesanan');
        await expect(buyer.getByText('Pesananmu sudah diterima')).toBeVisible();
        await buyer.getByRole('button', { name: 'QRIS' }).click();

        await expect(
            buyer.getByRole('img', { name: 'QRIS Statis Pacotta' }),
        ).toBeVisible();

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

    await test.step('Admin memvalidasi bukti pembayaran', async () => {
        await admin.reload();

        const orderRow = admin
            .locator('tbody tr')
            .filter({ hasText: 'Pembeli Lengkap E2E' });

        await expect(orderRow).toBeVisible();
        await orderRow
            .getByRole('button', { name: /Terima bukti PCT-/ })
            .click();

        await expect(orderRow.getByText('Diproses')).toBeVisible();
    });

    await test.step('Admin menyelesaikan pengiriman sampai status Selesai', async () => {
        const orderRow = admin
            .locator('tbody tr')
            .filter({ hasText: 'Pembeli Lengkap E2E' });

        await orderRow.getByRole('button', { name: 'Kirim pesanan' }).click();

        const shipModal = admin.getByRole('dialog');
        await shipModal
            .getByLabel(/Link jasa pengiriman/i)
            .fill('https://s.shopee.co.id/e2e-pacotta');
        await shipModal
            .getByRole('button', { name: 'Kirim sekarang' })
            .click();

        await expect(orderRow.getByText('Dikirim')).toBeVisible();
        await orderRow
            .getByRole('button', { name: 'Pesanan selesai' })
            .click();

        await expect(orderRow.getByText('Selesai')).toBeVisible();
    });

    await test.step('Pembeli melihat status pesanan Selesai', async () => {
        await buyer.reload();
        await expect(
            buyer.getByRole('heading', { name: 'Pesananmu selesai.' }),
        ).toBeVisible();
    });

    await buyerContext.close();
    await adminContext.close();
});
