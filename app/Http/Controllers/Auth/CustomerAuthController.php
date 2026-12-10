<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Concerns\UpdatesUserPassword;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\UpdateCustomerPasswordRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class CustomerAuthController extends Controller
{
    use UpdatesUserPassword;

    /**
     * Tampilkan halaman login pembeli + simpan tujuan return lokal.
     */
    public function showLogin(Request $request): Response
    {
        $sessionIntended = $request->session()->get('url.intended');

        if (is_string($sessionIntended)
            && $this->isAdminReturnUrl($sessionIntended)
            && ! $this->isAdminLoginReturnUrl($sessionIntended)) {
            // Jangan ambil alih intended admin; admin punya portal login sendiri.
            return Inertia::render('auth/login');
        }

        $previous = url()->previous(route('katalog'));
        $candidate = is_string($sessionIntended) && $sessionIntended !== ''
            ? $sessionIntended
            : $previous;
        $fallback = route('katalog');
        $intended = $this->safeCustomerReturnUrl($request, $candidate, $fallback);

        $request->session()->put('url.intended', $intended);

        return Inertia::render('auth/login');
    }

    /**
     * Daftarkan akun pembeli baru.
     */
    public function register(RegisterRequest $request): RedirectResponse
    {
        $user = User::create([
            'name' => $request->validated('name'),
            'email' => $request->validated('email'),
            'no_whatsapp' => $request->validated('no_whatsapp'),
            'password' => $request->validated('password'),
            'aktif' => true,
        ]);

        Auth::login($user);

        $request->session()->regenerate();

        return redirect()
            ->route('katalog')
            ->with('success', 'Selamat datang, akun Anda berhasil dibuat.');
    }

    /**
     * Autentikasi pembeli.
     */
    public function store(LoginRequest $request): RedirectResponse
    {
        $request->authenticate();

        $request->session()->regenerate();

        $fallback = route('katalog');
        $sessionIntended = $request->session()->get('url.intended');

        if (is_string($sessionIntended) && $this->isAdminReturnUrl($sessionIntended)) {
            // Customer login tidak boleh mengambil alih intended admin.
            if ($this->isAdminLoginReturnUrl($sessionIntended)) {
                $request->session()->forget('url.intended');
            }

            return redirect($fallback);
        }

        $intended = $request->session()->pull('url.intended', $fallback);
        $returnUrl = $this->safeCustomerReturnUrl(
            $request,
            is_string($intended) ? $intended : null,
            $fallback,
        );

        return redirect($returnUrl);
    }

    /**
     * Akhiri sesi pembeli.
     */
    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()
            ->route('login')
            ->with('success', 'Anda telah keluar.');
    }

    /**
     * Ganti password pembeli yang sedang login.
     */
    public function updatePassword(UpdateCustomerPasswordRequest $request): RedirectResponse
    {
        $this->persistPasswordChange($request);

        return back()->with('success', 'Password berhasil diperbarui.');
    }

    private function safeCustomerReturnUrl(
        Request $request,
        ?string $value,
        string $fallback,
    ): string {
        $value = trim($value ?? '');

        if ($value === '') {
            return $fallback;
        }

        $decodedForChecks = rawurldecode($value);

        if (str_contains($value, "\r")
            || str_contains($value, "\n")
            || str_contains($value, "\0")
            || str_contains($value, '\\')
            || str_contains($decodedForChecks, '\\')) {
            return $fallback;
        }

        if ($this->isReservedReturnUrl($value)) {
            return $fallback;
        }

        if (str_starts_with($value, '/')) {
            if (str_starts_with($value, '//') || str_starts_with($decodedForChecks, '//')) {
                return $fallback;
            }

            return $value;
        }

        $parts = parse_url($value);

        if ($parts === false
            || ! isset($parts['scheme'], $parts['host'])) {
            return $fallback;
        }

        if (isset($parts['user']) || isset($parts['pass'])) {
            return $fallback;
        }

        $scheme = strtolower($parts['scheme']);

        if (! in_array($scheme, ['http', 'https'], true)) {
            return $fallback;
        }

        $origin = $scheme.'://'.strtolower($parts['host']);

        if (isset($parts['port'])) {
            $origin .= ':'.$parts['port'];
        }

        if ($origin !== $request->getSchemeAndHttpHost()) {
            return $fallback;
        }

        return $value;
    }

    private function isReservedReturnUrl(string $value): bool
    {
        $path = parse_url($value, PHP_URL_PATH);

        if (! is_string($path) || $path === '') {
            $path = '/';
        }

        $path = strtolower(rawurldecode($path));

        if ($path === '/login' || str_starts_with($path, '/login/')) {
            return true;
        }

        if ($path === '/admin/login' || str_starts_with($path, '/admin/login/')) {
            return true;
        }

        if ($this->isAdminReturnUrl($value)) {
            return true;
        }

        return false;
    }

    private function isAdminReturnUrl(string $value): bool
    {
        $path = parse_url($value, PHP_URL_PATH);

        if (! is_string($path) || $path === '') {
            return false;
        }

        $path = strtolower(rawurldecode($path));

        return $path === '/admin' || str_starts_with($path, '/admin/');
    }

    private function isAdminLoginReturnUrl(string $value): bool
    {
        $path = parse_url($value, PHP_URL_PATH);

        if (! is_string($path) || $path === '') {
            return false;
        }

        $path = strtolower(rawurldecode($path));

        return $path === '/admin/login' || str_starts_with($path, '/admin/login/');
    }
}
