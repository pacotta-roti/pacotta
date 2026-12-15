@include('errors.page', [
    'code' => '503',
    'title' => 'Website sedang dalam perawatan',
    'message' => 'Layanan sementara tidak tersedia. Silakan coba lagi beberapa saat lagi.',
    'reload' => true,
])
