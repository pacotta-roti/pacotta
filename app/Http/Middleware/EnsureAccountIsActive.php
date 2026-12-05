<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureAccountIsActive
{
    /**
     * Tolak akun yang sudah dinonaktifkan dan bersihkan sesinya.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user !== null && ! $user->aktif) {
            Auth::guard('web')->logout();

            $request->session()->invalidate();
            $request->session()->regenerateToken();

            $loginRoute = $request->is('admin/*')
                ? 'admin.login'
                : 'login';

            return redirect()
                ->route($loginRoute)
                ->withErrors([
                    'email' => 'Akun Anda tidak aktif. Hubungi admin untuk bantuan.',
                ]);
        }

        return $next($request);
    }
}
