<!DOCTYPE html>
<html lang="id">
    <head>
        <meta charset="utf-8">
        <title>Atur Ulang Kata Sandi</title>
    </head>
    <body style="margin: 0; padding: 32px 16px; background-color: #fdf2f5; font-family: Arial, sans-serif; color: #1e1e1e;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; padding: 32px;">
            <tr>
                <td>
                    <p style="margin: 0 0 8px; font-size: 12px; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase; color: #d91b5c;">
                        Pacotta
                    </p>

                    <h1 style="margin: 0 0 16px; font-size: 24px; line-height: 1.3;">
                        Atur ulang kata sandi
                    </h1>

                    <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #7a7275;">
                        Halo {{ $user->name }}, kami menerima permintaan untuk mengatur ulang kata sandi akun
                        {{ $portal === 'admin' ? 'admin' : 'pembeli' }} Anda.
                        Tautan ini berlaku selama 60 menit dan hanya dapat dipakai satu kali.
                    </p>

                    <p style="margin: 24px 0;">
                        <a href="{{ $url }}" style="display: inline-block; padding: 14px 24px; border-radius: 14px; background-color: #d91b5c; color: #ffffff; font-size: 14px; font-weight: bold; text-decoration: none;">
                            Atur Ulang Kata Sandi
                        </a>
                    </p>

                    <p style="margin: 0 0 8px; font-size: 12px; line-height: 1.6; color: #9a9a9a;">
                        Jika tombol tidak berfungsi, salin tautan berikut ke browser Anda:
                    </p>
                    <p style="margin: 0; font-size: 12px; line-height: 1.6; word-break: break-all; color: #7a7275;">
                        {{ $url }}
                    </p>

                    <p style="margin: 24px 0 0; font-size: 12px; line-height: 1.6; color: #9a9a9a;">
                        Abaikan email ini jika Anda tidak meminta pengaturan ulang kata sandi.
                    </p>
                </td>
            </tr>
        </table>
    </body>
</html>
