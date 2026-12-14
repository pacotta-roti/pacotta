<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Optional first admin account
    |--------------------------------------------------------------------------
    |
    | The AdminUserSeeder creates an account only when all three required
    | values are supplied. There is deliberately no default password.
    |
    */
    'admin' => [
        'name' => env('PACOTTA_ADMIN_NAME'),
        'email' => env('PACOTTA_ADMIN_EMAIL'),
        'password' => env('PACOTTA_ADMIN_PASSWORD'),
        'whatsapp' => env('PACOTTA_ADMIN_WHATSAPP'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Additional item prices
    |--------------------------------------------------------------------------
    |
    | Harga additional item dari toko. Nilai yang kosong membuat item
    | terkait tetap nonaktif sampai harganya dikonfirmasi. Set 0 hanya
    | bila toko memastikan bahwa item tersebut gratis.
    |
    */
    'additional_item_prices' => [
        'LILIN' => env('PACOTTA_PRICE_LILIN'),
        'PISAU_KUE' => env('PACOTTA_PRICE_PISAU_KUE'),
        'KARTU_UCAPAN' => env('PACOTTA_PRICE_KARTU_UCAPAN'),
        'PAPER_BAG' => env('PACOTTA_PRICE_PAPER_BAG'),
        'SIMPLE_DESIGN' => env('PACOTTA_PRICE_SIMPLE_DESIGN'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Payment method initial settings
    |--------------------------------------------------------------------------
    |
    | Actual QRIS/account information must be provided by the shop owner.
    | A payment method is not activated until its required configuration
    | is complete.
    |
    */
    'payment_methods' => [
        'qris_image_path' => env('PACOTTA_QRIS_IMAGE_PATH'),
        'bca_account_name' => env('PACOTTA_BCA_ACCOUNT_NAME'),
        'bca_account_number' => env('PACOTTA_BCA_ACCOUNT_NUMBER'),
        'bca_instructions' => env('PACOTTA_BCA_INSTRUCTIONS'),
    ],
];
