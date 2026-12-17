<?php

namespace App\Http\Controllers;

use App\Http\Requests\Auth\UpdateProfileRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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
}
