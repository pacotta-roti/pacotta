<?php

namespace App\Http\Controllers;

use App\Http\Requests\Auth\UpdateProfileRequest;
use App\Models\ResetPasswordToken;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AccountSettingsController extends Controller
{
    /**
     * Tampilkan halaman pengaturan akun.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('akun/pengaturan');
    }

    /**
     * Perbarui biodata pengguna yang sedang login.
     */
    public function update(UpdateProfileRequest $request): RedirectResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(403);
        }

        $user->update($request->safe()->only([
            'name',
            'email',
            'no_whatsapp',
        ]));

        return back()->with('success', 'Biodata berhasil diperbarui.');
    }

    /**
     * Hapus akun pengguna secara reversible (soft delete) dan akhiri session.
     */
    public function destroyAccount(Request $request): RedirectResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(403);
        }

        DB::transaction(function () use ($user): void {
            $user->delete();

            ResetPasswordToken::query()
                ->where('id_user', $user->id)
                ->delete();
        });

        if (config('session.driver') === 'database') {
            DB::table('sessions')
                ->where('user_id', $user->id)
                ->delete();
        }

        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()
            ->route('login')
            ->with('success', 'Akun berhasil dihapus.');
    }
}
