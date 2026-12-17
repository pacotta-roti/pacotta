<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CustomKarakter;
use App\Support\ReferensiCustom;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CustomKarakterReferenceController extends Controller
{
    public function show(CustomKarakter $custom_karakter): StreamedResponse
    {
        return ReferensiCustom::response(
            $custom_karakter->foto_referensi_path,
        );
    }
}
