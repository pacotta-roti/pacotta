@include('errors.page', [
    'code' => '500',
    'title' => 'Website sedang bermasalah',
    'message' => 'Terjadi kesalahan pada server. Coba muat ulang halaman beberapa saat lagi.',
    'reload' => true,
])
