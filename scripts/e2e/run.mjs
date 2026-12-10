import { existsSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const databasePath = path.resolve(
    'storage/framework/testing/pacotta-e2e.sqlite',
);
const phpExecutable =
    'C:\\laragon\\bin\\php\\php-8.5.0-Win32-vs17-x64\\php.exe';

if (existsSync(databasePath)) {
    rmSync(databasePath);
}

writeFileSync(databasePath, '');

const testEnvironment = {
    ...process.env,
    APP_ENV: 'testing',
    APP_KEY: 'base64:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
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
};

let exitCode = 1;

try {
    const migrate = spawnSync(
        phpExecutable,
        ['artisan', 'migrate:fresh', '--seed', '--force'],
        {
            env: testEnvironment,
            stdio: 'inherit',
        },
    );

    if (migrate.status !== 0) {
        exitCode = migrate.status ?? 1;
    } else {
        const prepare = spawnSync(
            phpExecutable,
            ['scripts/e2e/prepare.php'],
            {
                env: testEnvironment,
                stdio: 'inherit',
            },
        );

        if (prepare.status !== 0) {
            exitCode = prepare.status ?? 1;
        } else {
            const playwright = spawnSync(
                process.execPath,
                [
                    'node_modules/@playwright/test/cli.js',
                    'test',
                    ...process.argv.slice(2),
                ],
                {
                    env: testEnvironment,
                    stdio: 'inherit',
                },
            );

            exitCode = playwright.status ?? 1;
        }
    }
} finally {
    if (existsSync(databasePath)) {
        rmSync(databasePath);
    }
}

process.exitCode = exitCode;
