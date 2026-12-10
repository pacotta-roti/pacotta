<?php

namespace App\Http\Controllers;

use App\Models\CustomKarakter;
use App\Support\ReferensiCustom;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CustomKarakterReferenceController extends Controller
{
    public function show(
        Request $request,
        CustomKarakter $custom_karakter
    ): StreamedResponse {
        $user = $request->user();

        abort_unless($user !== null, 403);

        $itemPesanan = $custom_karakter->itemPesanan;
        $pesanan = $itemPesanan?->pesanan;

        abort_unless($pesanan !== null, 404);
        abort_unless((int) $pesanan->pembeli_id === (int) $user->id, 403);

        return ReferensiCustom::response($custom_karakter->foto_referensi_path);
    }
}
