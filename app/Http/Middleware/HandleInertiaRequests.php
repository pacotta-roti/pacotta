<?php

namespace App\Http\Middleware;

use App\Services\CartService;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $cartItems = [];

        if ($user !== null && $user->aktif) {
            $cartItems = app(CartService::class)->forCurrentUser($user);
        }

        $cartItemCount = array_sum(array_column($cartItems, 'quantity'));

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'appUrl' => config('app.url'),
            'auth' => [
                'user' => $user === null
                    ? null
                    : [
                        'id' => $user->id,
                        'name' => $user->name,
                        'email' => $user->email,
                        'no_whatsapp' => $user->no_whatsapp,
                        'is_admin' => $user->is_admin,
                    ],
            ],
            'cartItems' => $cartItems,
            'cartItemCount' => $cartItemCount,
            'flash' => [
                'success' => $request->session()->get('success'),
                'error' => $request->session()->get('error'),
                'nomor_pesanan' => $request->session()->get('nomor_pesanan'),
            ],
            // Nomor WA admin untuk Diskusi Via Whatsapp (wa.me).
            'adminWhatsappNumber' => $this->adminWhatsappNumber(),
        ];
    }

    private function adminWhatsappNumber(): string
    {
        $number = config('services.whatsapp.admin_number', '6281234567890');

        if (! is_string($number)) {
            return '6281234567890';
        }

        $digits = preg_replace('/\D+/', '', $number) ?? '';

        if (str_starts_with($digits, '0')) {
            $digits = '62'.substr($digits, 1);
        } elseif (str_starts_with($digits, '8')) {
            $digits = '62'.$digits;
        }

        return $digits !== '' ? $digits : '6281234567890';
    }
}
