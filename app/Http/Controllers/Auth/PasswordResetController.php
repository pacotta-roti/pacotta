<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Mail\ResetPasswordLink;
use App\Models\ResetPasswordToken;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PasswordResetController extends Controller
{
    /**
     * Kirim tautan reset untuk portal pembeli.
     */
    public function sendCustomerLink(ForgotPasswordRequest $request): RedirectResponse
    {
        return $this->sendResetLink($request, 'pembeli', 'password.reset');
    }

    /**
     * Kirim tautan reset untuk portal admin.
     */
    public function sendAdminLink(ForgotPasswordRequest $request): RedirectResponse
    {
        return $this->sendResetLink($request, 'admin', 'admin.password.reset');
    }

    /**
     * Simpan password baru dari portal pembeli.
     */
    public function resetCustomer(ResetPasswordRequest $request): RedirectResponse
    {
        return $this->resetPassword($request, 'pembeli', 'login');
    }

    /**
     * Simpan password baru dari portal admin.
     */
    public function resetAdmin(ResetPasswordRequest $request): RedirectResponse
    {
        return $this->resetPassword($request, 'admin', 'admin.login');
    }

    /**
     * Tampilkan halaman reset password pembeli.
     */
    public function showCustomerReset(Request $request, string $token): Response
    {
        return Inertia::render('auth/reset-password', [
            'token' => $token,
            'email' => $request->query('email'),
            'portal' => 'pembeli',
        ]);
    }

    /**
     * Tampilkan halaman reset password admin.
     */
    public function showAdminReset(Request $request, string $token): Response
    {
        return Inertia::render('auth/reset-password', [
            'token' => $token,
            'email' => $request->query('email'),
            'portal' => 'admin',
        ]);
    }

    private function sendResetLink(
        ForgotPasswordRequest $request,
        string $portal,
        string $resetRoute,
    ): RedirectResponse {
        /** @var string $email */
        $email = $request->validated('email');

        $this->ensureRequestIsNotRateLimited($request, $portal, $email);

        $user = User::query()
            ->where('email', $email)
            ->first();

        $wantsAdmin = $portal === 'admin';

        if (
            $user === null
            || ! $user->aktif
            || (bool) $user->is_admin !== $wantsAdmin
        ) {
            return back()->with('success', $this->genericMessage());
        }

        $token = Str::random(64);

        ResetPasswordToken::query()->updateOrCreate(
            ['id_user' => $user->id],
            [
                'token_hash' => Hash::make($token),
                'dibuat_pada' => now(),
                'kedaluwarsa_pada' => now()->addMinutes(60),
                'portal' => $portal,
            ],
        );

        $url = route($resetRoute, [
            'token' => $token,
            'email' => $user->email,
        ]);

        Mail::to($user->email)->send(
            new ResetPasswordLink($user, $token, $url, $portal),
        );

        return back()->with('success', $this->genericMessage());
    }

    private function resetPassword(
        ResetPasswordRequest $request,
        string $portal,
        string $loginRoute,
    ): RedirectResponse {
        /** @var string $email */
        $email = $request->validated('email');

        /** @var string $token */
        $token = $request->validated('token');

        $user = User::query()
            ->where('email', $email)
            ->first();

        $isAdminPortal = $portal === 'admin';

        if (
            $user === null
            || ! $user->aktif
            || (bool) $user->is_admin !== $isAdminPortal
        ) {
            throw ValidationException::withMessages([
                'email' => $this->invalidTokenMessage(),
            ]);
        }

        $record = ResetPasswordToken::query()
            ->where('id_user', $user->id)
            ->where('portal', $portal)
            ->first();

        if (
            $record === null
            || now()->greaterThan($record->kedaluwarsa_pada)
            || ! Hash::check($token, $record->token_hash)
        ) {
            throw ValidationException::withMessages([
                'email' => $this->invalidTokenMessage(),
            ]);
        }

        /** @var string $password */
        $password = $request->validated('password');

        $user->update([
            'password' => $password,
        ]);

        $record->delete();

        $this->revokeSessions($user);

        return redirect()
            ->route($loginRoute)
            ->with('success', 'Password berhasil diperbarui. Silakan masuk kembali.');
    }

    private function ensureRequestIsNotRateLimited(
        Request $request,
        string $portal,
        string $email,
    ): void {
        $key = 'password-reset|'.$portal.'|'.Str::lower($email).'|'.$request->ip();

        if (RateLimiter::tooManyAttempts($key, 3)) {
            throw ValidationException::withMessages([
                'email' => 'Terlalu banyak permintaan reset. Coba lagi nanti.',
            ]);
        }

        RateLimiter::hit($key, 900);
    }

    private function revokeSessions(User $user): void
    {
        if (config('session.driver') !== 'database') {
            return;
        }

        DB::table('sessions')
            ->where('user_id', $user->id)
            ->delete();
    }

    private function genericMessage(): string
    {
        return 'Jika email terdaftar dan aktif, tautan reset password telah dikirim.';
    }

    private function invalidTokenMessage(): string
    {
        return 'Tautan reset password tidak valid atau sudah kedaluwarsa.';
    }
}
