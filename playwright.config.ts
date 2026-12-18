import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const databasePath = path.resolve(
    'storage/framework/testing/pacotta-e2e.sqlite',
);
const appPort = Number(process.env.PACOTTA_TEST_PORT ?? 8000);
const vitePort = Number(process.env.PACOTTA_VITE_PORT ?? 5173);

export default defineConfig({
    testDir: './tests/e2e',
    fullyParallel: false,
    workers: 1,
    reporter: 'list',
    use: {
        baseURL: `http://127.0.0.1:${appPort}`,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        ...devices['Desktop Chrome'],
    },
    webServer: [
        {
            command:
                `C:\\laragon\\bin\\php\\php-8.5.0-Win32-vs17-x64\\php.exe artisan serve --host=127.0.0.1 --port=${appPort}`,
            url: `http://127.0.0.1:${appPort}/up`,
            reuseExistingServer: false,
            timeout: 120_000,
            env: {
                APP_ENV: 'testing',
                APP_KEY:
                    'base64:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
                APP_URL: `http://127.0.0.1:${appPort}`,
                BCRYPT_ROUNDS: '4',
                PACOTTA_ADMIN_NAME: 'Admin E2E',
                PACOTTA_ADMIN_EMAIL: 'admin-e2e@example.com',
                PACOTTA_ADMIN_PASSWORD: 'AdminPasswordE2E123!',
                PACOTTA_PRICE_LILIN: '2500',
                PACOTTA_PRICE_PISAU_KUE: '3000',
                PACOTTA_PRICE_KARTU_UCAPAN: '0',
                PACOTTA_PRICE_PAPER_BAG: '0',
                PACOTTA_QRIS_IMAGE_PATH: '/images/qris.png',
                DB_CONNECTION: 'sqlite',
                DB_DATABASE: databasePath,
                SESSION_DRIVER: 'database',
                CACHE_STORE: 'database',
                QUEUE_CONNECTION: 'sync',
                MAIL_MAILER: 'array',
            },
        },
        {
            command: `npm.cmd run dev -- --host 127.0.0.1 --port=${vitePort} --strictPort`,
            url: `http://127.0.0.1:${vitePort}/@vite/client`,
            reuseExistingServer: false,
            timeout: 120_000,
        },
    ],
});
