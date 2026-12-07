<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Concerns\UpdatesUserPassword;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\UpdatePasswordRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class CustomerAuthController extends Controller
{
    use UpdatesUserPassword;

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

        return redirect()->intended(route('katalog'));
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
    public function updatePassword(UpdatePasswordRequest $request): RedirectResponse
    {
        $this->persistPasswordChange($request);

        return back()->with('success', 'Password berhasil diperbarui.');
    }
}
