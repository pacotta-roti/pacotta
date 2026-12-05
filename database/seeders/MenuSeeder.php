<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class MenuSeeder extends Seeder
{
    /**
     * Initial Pacotta product catalogue.
     *
     * The image filename is stored in menu.gambar_menu. The frontend can use
     * that filename with the product-images.show route.
     *
     * Prices have not been confirmed by an authoritative Pacotta price list.
     * New records therefore start at Rp0 and unavailable, so they cannot be
     * ordered accidentally before the shop configures their actual prices.
     *
     * @var array<int, array{image: string, name: string, category: string}>
     */
    private const PRODUCTS = [
        // Basque Burnt Cheesecake
        ['image' => 'basque_choco-roka.png', 'name' => 'Choco Roka', 'category' => 'Basque Burnt Cheesecake'],
        ['image' => 'basque_choco-strawberry.png', 'name' => 'Choco Strawberry', 'category' => 'Basque Burnt Cheesecake'],
        ['image' => 'basque_cookies-n-cream.png', 'name' => 'Cookies N Cream', 'category' => 'Basque Burnt Cheesecake'],
        ['image' => 'basque_creamy-strawberry.png', 'name' => 'Creamy Strawberry', 'category' => 'Basque Burnt Cheesecake'],
        ['image' => 'basque_joy-bbc.png', 'name' => 'Joy BBC', 'category' => 'Basque Burnt Cheesecake'],
        ['image' => 'basque_strawberry-bliss.png', 'name' => 'Strawberry Bliss', 'category' => 'Basque Burnt Cheesecake'],
        ['image' => 'basque_strawberry-roka.png', 'name' => 'Strawberry Roka', 'category' => 'Basque Burnt Cheesecake'],
        ['image' => 'basque_the-og.png', 'name' => 'The OG', 'category' => 'Basque Burnt Cheesecake'],

        // BBC Cake
        ['image' => 'bbc-cake_cookies-n-cream.png', 'name' => 'Cookies N Cream', 'category' => 'BBC Cake'],
        ['image' => 'bbc-cake_fudgy-bbc.png', 'name' => 'Fudgy BBC', 'category' => 'BBC Cake'],
        ['image' => 'bbc-cake_strawberry-bliss.png', 'name' => 'Strawberry Bliss', 'category' => 'BBC Cake'],
        ['image' => 'bbc-cake_the-og.png', 'name' => 'The OG', 'category' => 'BBC Cake'],

        // Fudgy Brownies
        ['image' => 'brownies_brookie.png', 'name' => 'Brookie', 'category' => 'Fudgy Brownies'],
        ['image' => 'brownies_cookie-n-berry.png', 'name' => 'Cookie N Berry', 'category' => 'Fudgy Brownies'],
        ['image' => 'brownies_cookie-n-cream.png', 'name' => 'Cookie N Cream', 'category' => 'Fudgy Brownies'],
        ['image' => 'brownies_fudgy-tower.png', 'name' => 'Fudgy Tower', 'category' => 'Fudgy Brownies'],
        ['image' => 'brownies_regal.png', 'name' => 'Regal', 'category' => 'Fudgy Brownies'],
        ['image' => 'brownies_strawberry-bites-fullbox.png', 'name' => 'Strawberry Bites Full Box', 'category' => 'Fudgy Brownies'],
        ['image' => 'brownies_strawberry-bites-single.png', 'name' => 'Strawberry Bites Single', 'category' => 'Fudgy Brownies'],
        ['image' => 'brownies_the-og.png', 'name' => 'The OG', 'category' => 'Fudgy Brownies'],

        // Cookie Cake
        ['image' => 'cookie-cake_flower-garden.png', 'name' => 'Flower Garden', 'category' => 'Cookie Cake'],
        ['image' => 'cookie-cake_huge-strawcheese.png', 'name' => 'Huge Strawcheese', 'category' => 'Cookie Cake'],
        ['image' => 'cookie-cake_strawberry-crown.png', 'name' => 'Strawberry Crown', 'category' => 'Cookie Cake'],
        ['image' => 'cookie-cake_the-og.png', 'name' => 'The OG', 'category' => 'Cookie Cake'],

        // Cookies
        ['image' => 'cookies_choco-n-biscuit.png', 'name' => 'Choco N Biscuit', 'category' => 'Cookies'],
        ['image' => 'cookies_confetti.png', 'name' => 'Confetti', 'category' => 'Cookies'],
        ['image' => 'cookies_strawcheese.png', 'name' => 'Strawcheese', 'category' => 'Cookies'],
        ['image' => 'cookies_the-og.png', 'name' => 'The OG', 'category' => 'Cookies'],

        // Fudgy Cake
        ['image' => 'fudgy-cake_joy-fudgy.png', 'name' => 'Joy Fudgy', 'category' => 'Fudgy Cake'],
        ['image' => 'fudgy-cake_regal-cnc-fudgy.png', 'name' => 'Regal CNC Fudgy', 'category' => 'Fudgy Cake'],
        ['image' => 'fudgy-cake_strawberries-fudgy.png', 'name' => 'Strawberries Fudgy', 'category' => 'Fudgy Cake'],
        ['image' => 'fudgy-cake_the-og.png', 'name' => 'The OG', 'category' => 'Fudgy Cake'],
    ];

    public function run(): void
    {
        $disk = Storage::disk('public');
        $created = 0;
        $existing = 0;

        foreach (self::PRODUCTS as $product) {
            $filename = $product['image'];
            $storagePath = 'product-images/'.$filename;

            // Restore a missing storage copy from the tracked seed assets.
            if (! $disk->exists($storagePath)) {
                $sourcePath = public_path('seed/product-images/'.$filename);

                if (! is_file($sourcePath)) {
                    throw new RuntimeException(
                        "Gambar produk tidak ditemukan di storage maupun seed assets: {$filename}"
                    );
                }

                $stream = fopen($sourcePath, 'rb');

                if ($stream === false) {
                    throw new RuntimeException("Gagal membuka gambar produk: {$sourcePath}");
                }

                try {
                    $copied = $disk->put($storagePath, $stream);
                } finally {
                    fclose($stream);
                }

                if (! $copied || ! $disk->exists($storagePath)) {
                    throw new RuntimeException("Gagal menyalin gambar produk ke storage: {$filename}");
                }
            }

            // Use image filename as the natural idempotency key.
            $menuExists = DB::table('menu')
                ->where('gambar_menu', $filename)
                ->exists();

            if ($menuExists) {
                $existing++;
                continue;
            }

            DB::table('menu')->insert([
                'nama_menu' => $product['name'],
                'deskripsi' => null,
                'harga_dasar' => '0.00',
                'gambar_menu' => $filename,
                'kategori' => $product['category'],
                'tersedia' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $created++;
        }

        $this->command?->info("MenuSeeder selesai: {$created} menu ditambahkan, {$existing} menu sudah ada.");
        $this->command?->warn('Harga menu baru diset Rp0 dan status tidak tersedia. Isi harga final dan aktifkan menu setelah dikonfirmasi oleh pemilik toko.');
    }
}
