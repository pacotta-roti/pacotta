import {
    expect,
    type Browser,
    type Page,
    test,
} from '@playwright/test';

const BUYER_PASSWORD = 'PasswordE2E123!';
const ADMIN_PASSWORD = 'AdminPasswordE2E123!';
const SKIP_REASON =
    'Skipped / Manual Only (Memerlukan akses inbox email eksternal atau kontrol waktu UI)';

function formatDate(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function uniqueEmail(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.com`;
}

async function withFreshPage(
    browser: Browser,
    run: (page: Page) => Promise<void>,
): Promise<void> {
    const context = await browser.newContext();
    const page = await context.newPage();
    try {
        await run(page);
    } finally {
        await context.close();
    }
}

async function registerBuyer(
    page: Page,
    name: string,
    phone: string,
    email = uniqueEmail('buyer'),
): Promise<string> {
    await page.goto('/register');
    await page.getByLabel('Nama').fill(name);
    await page.getByLabel('Nomor HP').fill(phone);
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Sandi', { exact: true }).fill(BUYER_PASSWORD);
    await page
        .getByLabel('Verifikasi sandi', { exact: true })
        .fill(BUYER_PASSWORD);
    await page.getByRole('button', { name: 'Daftar' }).click();
    await expect(page).toHaveURL(/\/$/, { timeout: 30_000 });

    return email;
}

async function openBuyerSettings(page: Page): Promise<void> {
    await page.goto('/akun/pengaturan');
    await expect(page).toHaveURL(/\/akun\/pengaturan$/);
}

async function createPickupOrder(page: Page): Promise<void> {
    await page.goto('/');
    await page
        .locator('article')
        .filter({ hasText: 'Choco Roka' })
        .getByRole('button', { name: /Pilih dan kustomisasi/i })
        .click();
    await page
        .getByRole('button', { name: 'Tambahkan ke keranjang' })
        .click();
    await expect(page).toHaveURL(/\/keranjang$/, { timeout: 15_000 });

    await page.getByRole('button', { name: /Checkout \(1 kue\)/ }).click();
    await expect(page).toHaveURL(/\/pemesanan$/);
    await page.getByRole('radio', { name: 'Pick-up' }).click();

    const executionDate = new Date();
    executionDate.setDate(executionDate.getDate() + 2);
    await page
        .getByLabel(/Tanggal diambil/i)
        .fill(formatDate(executionDate));
    await page.getByRole('button', { name: 'Konfirmasi Pesanan' }).click();
    await expect(
        page.getByRole('heading', {
            name: /Untuk konfirmasi lebih lanjut terkait kostumisasi/i,
        }),
    ).toBeVisible();
}

async function loginBuyer(
    page: Page,
    email: string,
    password: string,
): Promise<void> {
    await page.goto('/login');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Sandi', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Masuk' }).click();
}

async function logoutBuyer(page: Page): Promise<void> {
    await page.getByRole('button', { name: 'Buka menu profil' }).click();
    await page.getByRole('menuitem', { name: 'Log out' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/\/login$/);
}

async function loginAdmin(page: Page, password: string): Promise<void> {
    await page.goto('/admin/login');
    await page.getByLabel('Email').fill('admin-e2e@example.com');
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page).toHaveURL(/\/admin\/kelola-toko$/);
}

async function openAdminSettings(page: Page): Promise<Page> {
    await page.getByRole('button', { name: /Admin E2E/ }).click();
    await page.getByRole('menuitem', { name: 'Pengaturan akun' }).click();
    const dialog = page.getByRole('dialog', { name: 'Pengaturan akun' });
    await expect(dialog).toBeVisible();
    return dialog;
}

async function changeAdminPassword(
    browser: Browser,
    currentPassword: string,
    nextPassword: string,
): Promise<void> {
    await withFreshPage(browser, async (page) => {
        await loginAdmin(page, currentPassword);
        const dialog = await openAdminSettings(page);

        await expect(dialog.getByLabel('Email')).toHaveCount(0);
        await expect(dialog.getByText('admin-e2e@example.com')).toBeVisible();

        await dialog.getByLabel('Kata sandi saat ini').fill(currentPassword);
        await dialog
            .getByLabel('Kata sandi baru', { exact: true })
            .fill(nextPassword);
        await dialog.getByLabel('Ulangi kata sandi baru').fill(nextPassword);
        await dialog.getByRole('button', { name: 'Simpan sandi' }).click();

        await expect(dialog).toBeHidden();
    });
}

test('PB-49-P - profil pembeli tersimpan dan tampil kembali setelah dimuat ulang', async ({
    page,
}) => {
    await registerBuyer(page, 'Profil Awal', '081234567890');
    await openBuyerSettings(page);

    await page.getByLabel('Nama').fill('Profil Baru E2E');
    await page.getByLabel('Nomor WhatsApp').fill('6281234567890');
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await expect(page.getByText('Biodata berhasil diperbarui.')).toBeVisible();

    await page.reload();
    await expect(page.getByLabel('Nama')).toHaveValue('Profil Baru E2E');
    await expect(page.getByLabel('Nomor WhatsApp')).toHaveValue('6281234567890');
});

test('PB-49-N - profil tidak valid ditolak dan peran tidak berubah', async ({
    page,
}) => {
    const email = await registerBuyer(page, 'Profil Valid', '081234567890');
    await openBuyerSettings(page);

    await page.getByLabel('Nama').fill('');
    await page.getByLabel('Nomor WhatsApp').fill('08abc');
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await page.waitForTimeout(1500);

    // Harapan: tidak ada status sukses dan data lama tetap berlaku.
    await expect(page.getByText('Biodata berhasil diperbarui.')).toBeHidden();
    await page.reload();
    await expect(page.getByLabel('Nama')).toHaveValue('Profil Valid');
    await expect(page.getByLabel('Nomor WhatsApp')).toHaveValue('6281234567890');
    await expect(page.getByLabel('Email')).toHaveValue(email);

    await page.goto('/admin/kelola-toko');
    await expect(page.getByRole('heading', { name: '403' })).toBeVisible();
    await expect(page.getByText('Area ini hanya untuk admin.')).toBeVisible();
});

test('PB-50-P - salinan identitas pada pesanan lama tidak ikut berubah', async ({
    page,
}) => {
    await registerBuyer(page, 'Identitas Awal', '081234567890');
    await createPickupOrder(page);

    await openBuyerSettings(page);
    await page.getByLabel('Nama').fill('Identitas Baru');
    await page.getByLabel('Nomor WhatsApp').fill('6289999999999');
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await expect(page.getByText('Biodata berhasil diperbarui.')).toBeVisible();

    await page.goto('/lacak-pesanan');
    const body = await page.locator('body').innerText();
    expect(body).toContain('Identitas Awal');
    expect(body).toContain('6281234567890');
    expect(body).not.toContain('Identitas Baru');
    expect(body).not.toContain('6289999999999');
});

test('PB-51-P - ganti password pembeli dan login ulang memakai password baru', async ({
    browser,
}) => {
    const email = uniqueEmail('ganti-password');

    await withFreshPage(browser, async (page) => {
        await registerBuyer(page, 'Ganti Password', '081234567890', email);
        await openBuyerSettings(page);
        await page.getByLabel('Password lama').fill(BUYER_PASSWORD);
        await page.getByLabel('Password baru').fill('PasswordBaru123!');
        await page.getByRole('button', { name: 'Perbarui password' }).click();
        await expect(
            page.getByText('Password berhasil diperbarui.'),
        ).toBeVisible();
    });

    await withFreshPage(browser, async (page) => {
        await loginBuyer(page, email, 'PasswordBaru123!');
        await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });
    });

    await withFreshPage(browser, async (page) => {
        await loginBuyer(page, email, BUYER_PASSWORD);
        await expect(page).toHaveURL(/\/login$/);
        await expect(page.getByText(/credentials do not match/i)).toBeVisible();
    });
});

test('PB-51-N - password lama salah dan password baru pendek ditolak', async ({
    browser,
}) => {
    const email = uniqueEmail('password-invalid');

    await withFreshPage(browser, async (page) => {
        await registerBuyer(page, 'Password Invalid', '081234567890', email);
        await openBuyerSettings(page);

        await page.getByLabel('Password lama').fill('SalahSekali!');
        await page.getByLabel('Password baru').fill('PasswordBaru123!');
        await page.getByRole('button', { name: 'Perbarui password' }).click();
        await page.waitForTimeout(1200);
        await expect(page.getByText('Password lama tidak sesuai.')).toBeVisible();

        await page.getByLabel('Password lama').fill(BUYER_PASSWORD);
        await page.getByLabel('Password baru').fill('Pendek1');
        await page.getByRole('button', { name: 'Perbarui password' }).click();
        await page.waitForTimeout(1200);
        await expect(
            page.getByText(/at least 8 characters/i),
        ).toBeVisible();
    });

    await withFreshPage(browser, async (page) => {
        await loginBuyer(page, email, BUYER_PASSWORD);
        await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });
    });
});

test.skip(
    `PB-52-P - permintaan tautan reset pembeli [${SKIP_REASON}]`,
    async () => {},
);

test('PB-52-N - permintaan reset tidak membocorkan status akun dan dibatasi', async ({
    browser,
}) => {
    await withFreshPage(browser, async (page) => {
        await page.goto('/lupa-password');
        await page.getByLabel('Email').fill('bukan-email');
        await page.getByRole('button', { name: 'Kirim tautan reset' }).click();
        await page.waitForTimeout(800);
        const text = await page.locator('body').innerText();
        expect(text).not.toContain('admin-e2e@example.com');
        expect(text).toContain('Lupa password?');
    });

    await withFreshPage(browser, async (page) => {
        await page.goto('/lupa-password');
        const messages: string[] = [];
        for (let attempt = 0; attempt < 4; attempt += 1) {
            await page
                .getByLabel('Email')
                .fill('pembeli-tidak-terdaftar-e2e@example.com');
            await page
                .getByRole('button', { name: 'Kirim tautan reset' })
                .click();
            await expect(
                page.getByRole('button', { name: 'Kirim tautan reset' }),
            ).toBeEnabled();
            messages.push(await page.locator('body').innerText());
        }

        const combined = messages.join('\n');
        expect(combined).toContain('Jika email terdaftar dan aktif');
        expect(combined).not.toContain('admin-e2e@example.com');
        expect(combined).toContain('Terlalu banyak permintaan reset');
    });
});

test.skip(
    `PB-54-P - tautan reset pembeli valid [${SKIP_REASON}]`,
    async () => {},
);

test.skip(
    `PB-54-N - token reset pembeli tidak sah [${SKIP_REASON}]`,
    async () => {},
);

test.skip(
    `PB-55-N - validasi password reset dan gagal kirim email pembeli [${SKIP_REASON}]`,
    async () => {},
);

test('PB-56-P - tautan bantuan pembayaran mengarah ke WhatsApp admin', async ({
    page,
}) => {
    await registerBuyer(page, 'Bantuan Bayar', '081234567890');
    await createPickupOrder(page);

    await page.goto('/lacak-pesanan');
    await page.getByRole('button', { name: 'Batalkan pesanan' }).click();
    await page.getByRole('button', { name: 'Ya, Batalkan Pesanan' }).click();
    await expect(
        page.getByRole('heading', { name: 'Pesanan dibatalkan.' }),
    ).toBeVisible();

    const orderNumber = (
        (await page.locator('body').innerText()).match(/PCT-[A-Z0-9]+/) ?? []
    )[0];
    expect(orderNumber).toBeTruthy();

    const helpLink = page.getByRole('link', { name: 'Diskusi via WhatsApp' });
    await expect(helpLink).toBeVisible();
    const href = await helpLink.getAttribute('href');
    expect(href).toContain('wa.me/');
    expect(href).toContain(orderNumber);
    expect(href).not.toContain('token');
    expect(href).not.toContain('password');
});

test('PB-56-N - pesanan dibatalkan tidak membuka unggah bukti atau bayar ulang', async ({
    page,
}) => {
    await registerBuyer(page, 'Bantuan Batal', '081234567890');
    await createPickupOrder(page);

    await page.goto('/lacak-pesanan');
    await page.getByRole('button', { name: 'Batalkan pesanan' }).click();
    await page.getByRole('button', { name: 'Ya, Batalkan Pesanan' }).click();
    await expect(
        page.getByRole('heading', { name: 'Pesanan dibatalkan.' }),
    ).toBeVisible();

    await expect(page.locator('input[type="file"]')).toHaveCount(0);
    await expect(
        page.getByRole('button', { name: /Kirim Bukti Pembayaran/i }),
    ).toHaveCount(0);
    await expect(
        page.getByRole('link', { name: 'Diskusi via WhatsApp' }),
    ).toBeVisible();
});

test('AD-36-P - kata sandi admin berubah, email tetap, dan login ulang berhasil', async ({
    browser,
}) => {
    const nextPassword = 'AdminBaru123!';
    let currentPassword = ADMIN_PASSWORD;

    try {
        await changeAdminPassword(browser, currentPassword, nextPassword);
        currentPassword = nextPassword;

        await withFreshPage(browser, async (page) => {
            await loginAdmin(page, nextPassword);
        });
    } finally {
        if (currentPassword !== ADMIN_PASSWORD) {
            await changeAdminPassword(browser, currentPassword, ADMIN_PASSWORD);
        }
    }
});

test('AD-36-N - kata sandi admin salah/kosong/tidak cocok ditolak', async ({
    browser,
}) => {
    await withFreshPage(browser, async (page) => {
        await loginAdmin(page, ADMIN_PASSWORD);
        const dialog = await openAdminSettings(page);

        await expect(dialog.getByLabel('Email')).toHaveCount(0);
        await expect(dialog.getByText('admin-e2e@example.com')).toBeVisible();

        await dialog.getByLabel('Kata sandi saat ini').fill('SalahSekali!');
        await dialog
            .getByLabel('Kata sandi baru', { exact: true })
            .fill('AdminBaru123!');
        await dialog.getByLabel('Ulangi kata sandi baru').fill('AdminBaru123!');
        await dialog.getByRole('button', { name: 'Simpan sandi' }).click();
        await expect(dialog.getByText('Password lama tidak sesuai.')).toBeVisible();

        await dialog.getByLabel('Kata sandi saat ini').fill('');
        await dialog.getByLabel('Kata sandi baru', { exact: true }).fill('');
        await dialog.getByLabel('Ulangi kata sandi baru').fill('');
        await dialog.getByRole('button', { name: 'Simpan sandi' }).click();
        await expect(
            dialog.getByText('The current password field is required.'),
        ).toBeVisible();
        await expect(
            dialog.getByText('The password field is required.'),
        ).toBeVisible();

        await dialog.getByLabel('Kata sandi saat ini').fill(ADMIN_PASSWORD);
        await dialog
            .getByLabel('Kata sandi baru', { exact: true })
            .fill('AdminBaru123!');
        await dialog.getByLabel('Ulangi kata sandi baru').fill('AdminLain123!');
        await dialog.getByRole('button', { name: 'Simpan sandi' }).click();
        await expect(
            dialog.getByText('Konfirmasi password baru tidak cocok.'),
        ).toBeVisible();
    });

    await withFreshPage(browser, async (page) => {
        await loginAdmin(page, ADMIN_PASSWORD);
    });
});

test('AD-37-P - kata sandi admin tepat 8 karakter diterima', async ({
    browser,
}) => {
    const nextPassword = 'Admin123';
    let currentPassword = ADMIN_PASSWORD;

    try {
        await changeAdminPassword(browser, currentPassword, nextPassword);
        currentPassword = nextPassword;

        await withFreshPage(browser, async (page) => {
            await loginAdmin(page, nextPassword);
        });
    } finally {
        if (currentPassword !== ADMIN_PASSWORD) {
            await changeAdminPassword(browser, currentPassword, ADMIN_PASSWORD);
        }
    }
});

test('AD-37-N - kata sandi admin 7 karakter ditolak', async ({ browser }) => {
    await withFreshPage(browser, async (page) => {
        await loginAdmin(page, ADMIN_PASSWORD);
        const dialog = await openAdminSettings(page);

        await dialog.getByLabel('Kata sandi saat ini').fill(ADMIN_PASSWORD);
        await dialog.getByLabel('Kata sandi baru', { exact: true }).fill('Admin12');
        await dialog.getByLabel('Ulangi kata sandi baru').fill('Admin12');
        await dialog.getByRole('button', { name: 'Simpan sandi' }).click();
        await expect(
            dialog.getByText(/at least 8 characters/i),
        ).toBeVisible();
    });

    await withFreshPage(browser, async (page) => {
        await loginAdmin(page, ADMIN_PASSWORD);
    });
});

test.skip(
    `AD-38-P - permintaan tautan reset admin [${SKIP_REASON}]`,
    async () => {},
);

test('AD-38-N - permintaan reset admin tidak memberi akses lintas portal', async ({
    browser,
}) => {
    await withFreshPage(browser, async (page) => {
        await page.goto('/admin/lupa-password');
        await page.getByLabel('Email').fill('');
        await page.getByRole('button', { name: 'Kirim tautan reset' }).click();
        await expect(
            page.getByText(/email field is required/i),
        ).toBeVisible();
    });

    await withFreshPage(browser, async (page) => {
        await page.goto('/admin/lupa-password');
        await page.getByLabel('Email').fill('bukan-email');
        await page.getByRole('button', { name: 'Kirim tautan reset' }).click();
        await page.waitForTimeout(800);
        expect(await page.locator('body').innerText()).toContain('Email');
    });

    await withFreshPage(browser, async (page) => {
        await page.goto('/admin/lupa-password');
        await page
            .getByLabel('Email')
            .fill('admin-tidak-terdaftar-e2e@example.com');
        await page.getByRole('button', { name: 'Kirim tautan reset' }).click();
        await expect(
            page.getByText(/Jika email terdaftar dan aktif/i),
        ).toBeVisible();

        await page.goto('/admin/kelola-toko');
        await expect(page).toHaveURL(/\/admin\/login$/);
    });

    await withFreshPage(browser, async (page) => {
        await page.goto('/admin/lupa-password');
        await page.getByLabel('Email').fill('pembeli-lengkap-e2e@example.com');
        await page.getByRole('button', { name: 'Kirim tautan reset' }).click();
        await expect(
            page.getByText(/Jika email terdaftar dan aktif/i),
        ).toBeVisible();

        await page.goto('/admin/kelola-toko');
        await expect(page).toHaveURL(/\/admin\/login$/);
    });
});

test.skip(
    `AD-39-P - tautan reset admin valid [${SKIP_REASON}]`,
    async () => {},
);

test.skip(
    `AD-39-N - token reset admin tidak sah/kedaluwarsa [${SKIP_REASON}]`,
    async () => {},
);
