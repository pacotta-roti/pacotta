<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Concerns\UpdatesUserPassword;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\AdminLoginRequest;
use App\Http\Requests\Auth\UpdatePasswordRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AdminAuthController extends Controller
{
    use UpdatesUserPassword;

    /**
     * Autentikasi admin melalui portal admin.
     */
    public function store(AdminLoginRequest $request): RedirectResponse
    {
        $request->authenticate();

        $request->session()->regenerate();

        return redirect()->intended(route('admin.kelola-toko'));
    }

    /**
     * Akhiri sesi admin.
     */
    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()
            ->route('admin.login')
            ->with('success', 'Anda telah keluar dari ruang admin.');
    }

    /**
     * Ganti password admin yang sedang login.
     */
    public function updatePassword(UpdatePasswordRequest $request): RedirectResponse
    {
        $this->persistPasswordChange($request);

        return back()->with('success', 'Password admin berhasil diperbarui.');
    }
}
