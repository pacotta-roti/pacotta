<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $admin = config('pacotta.admin', []);

        if (
            blank($admin['name'] ?? null)
            || blank($admin['email'] ?? null)
            || blank($admin['password'] ?? null)
        ) {
            $this->command?->warn(
                'AdminUserSeeder dilewati. Isi PACOTTA_ADMIN_NAME, '
                .'PACOTTA_ADMIN_EMAIL, dan PACOTTA_ADMIN_PASSWORD untuk membuat admin.'
            );

            return;
        }

        $email = mb_strtolower(trim($admin['email']));
        $existing = DB::table('users')->where('email', $email)->first();
        $now = now();

        if ($existing !== null && ! (bool) $existing->is_admin) {
            throw new RuntimeException(
                'Email PACOTTA_ADMIN_EMAIL sudah digunakan akun non-admin. '
                .'Gunakan email admin resmi yang berbeda; seeder tidak akan mempromosikan akun pembeli.'
            );
        }

        if ($existing === null) {
            DB::table('users')->insert([
                'name' => $admin['name'],
                'email' => $email,
                'password' => Hash::make($admin['password']),
                'no_whatsapp' => filled($admin['whatsapp'] ?? null)
                    ? $admin['whatsapp']
                    : null,
                'is_admin' => true,
                'aktif' => true,
                'deleted_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $this->command?->info('Akun admin Pacotta berhasil dibuat.');

            return;
        }

        // Do not reset an existing account's password on repeated db:seed runs.
        DB::table('users')
            ->where('id', $existing->id)
            ->update([
                'name' => $admin['name'],
                'no_whatsapp' => filled($admin['whatsapp'] ?? null)
                    ? $admin['whatsapp']
                    : $existing->no_whatsapp,
                'is_admin' => true,
                'aktif' => true,
                'deleted_at' => null,
                'updated_at' => $now,
            ]);

        $this->command?->info(
            'Akun admin Pacotta sudah ada; role/status admin dipastikan aktif. Password tidak diubah.'
        );
    }
}
