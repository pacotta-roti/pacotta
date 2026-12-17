<?php

namespace Database\Seeders;

use App\Services\MenuAdditionalItemSyncer;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class MenuSeeder extends Seeder
{
    /**
     * Initial Pacotta product catalogue with confirmed menu prices and descriptions.
     *
     * The image filename is stored in menu.gambar_menu. The frontend can use
     * that filename with the product-images.show route.
     *
     * @var array<int, array{image: string, name: string, category: string, price: string, description: string}>
     */
    private const PRODUCTS = [
        // Basque Burnt Cheesecake
        [
            'image' => 'basque_choco-roka.png',
            'name' => 'Choco Roka',
            'category' => 'Basque Burnt Cheesecake',
            'price' => '40000.00',
            'description' => 'Topping dark chocolate glazed, 3pcs Roka, and strawberry cuts (10cm)',
        ],
        [
            'image' => 'basque_choco-strawberry.png',
            'name' => 'Choco Strawberry',
            'category' => 'Basque Burnt Cheesecake',
            'price' => '39000.00',
            'description' => 'Topping dark chocolate glazed, 2 strawberries, and Regal crumble (10cm)',
        ],
        [
            'image' => 'basque_cookies-n-cream.png',
            'name' => 'Cookies N Cream',
            'category' => 'Basque Burnt Cheesecake',
            'price' => '39000.00',
            'description' => 'Topping tutty frutty cream, Nextar Noir crumble, Nextar Noir biscuit, and strawberry (10cm)',
        ],
        [
            'image' => 'basque_creamy-strawberry.png',
            'name' => 'Creamy Strawberry',
            'category' => 'Basque Burnt Cheesecake',
            'price' => '39000.00',
            'description' => 'Topping tutty frutty cream, 2 strawberries, and Regal crumble (10cm)',
        ],
        [
            'image' => 'basque_joy-bbc.png',
            'name' => 'Joy BBC',
            'category' => 'Basque Burnt Cheesecake',
            'price' => '47000.00',
            'description' => 'Topping tutty frutty cream, Monde biscuits, Nextar Noir, strawberries, Yupi, and choco balls (10cm)',
        ],
        [
            'image' => 'basque_strawberry-bliss.png',
            'name' => 'Strawberry Bliss',
            'category' => 'Basque Burnt Cheesecake',
            'price' => '45000.00',
            'description' => 'Topping strawberry jam and full strawberries (10cm)',
        ],
        [
            'image' => 'basque_strawberry-roka.png',
            'name' => 'Strawberry Roka',
            'category' => 'Basque Burnt Cheesecake',
            'price' => '40000.00',
            'description' => 'Topping tutty frutty cream, strawberry, 2 Roka, and Regal crumble (10cm)',
        ],
        [
            'image' => 'basque_the-og.png',
            'name' => 'The OG',
            'category' => 'Basque Burnt Cheesecake',
            'price' => '32000.00',
            'description' => 'No topping BBC (10cm)',
        ],

        // BBC Cake
        [
            'image' => 'bbc-cake_cookies-n-cream.png',
            'name' => 'Cookies N Cream',
            'category' => 'BBC Cake',
            'price' => '240000.00',
            'description' => 'Basque burnt cheesecake, tutty frutty cream, Nextar Noir, CnC crumbs, strawberries, transparent box, gift card, ribbon, and 2 mini candles (16cm)',
        ],
        [
            'image' => 'bbc-cake_fudgy-bbc.png',
            'name' => 'Fudgy BBC',
            'category' => 'BBC Cake',
            'price' => '265000.00',
            'description' => 'Basque burnt cheesecake, fudgy brownie, strawberry jam, full strawberries, tutty frutty cream, lettering, transparent box, gift card, ribbon, and 2 mini candles (16cm)',
        ],
        [
            'image' => 'bbc-cake_strawberry-bliss.png',
            'name' => 'Strawberry Bliss',
            'category' => 'BBC Cake',
            'price' => '245000.00',
            'description' => 'Basque burnt cheesecake, strawberry jam, full strawberries, tutty frutty cream, lettering, transparent box, gift card, ribbon, and 2 mini candles (16cm)',
        ],
        [
            'image' => 'bbc-cake_the-og.png',
            'name' => 'The OG',
            'category' => 'BBC Cake',
            'price' => '195000.00',
            'description' => 'Basque burnt cheesecake no topping, lettering, transparent box, gift card, ribbon, and 2 mini candles (16cm)',
        ],

        // Fudgy Brownies
        [
            'image' => 'brownies_brookie.png',
            'name' => 'Brookie',
            'category' => 'Fudgy Brownies',
            'price' => '60000.00',
            'description' => 'Fullbox 20x10cm (Halfbox 10x10cm: 35k)',
        ],
        [
            'image' => 'brownies_cookie-n-berry.png',
            'name' => 'Cookie N Berry',
            'category' => 'Fudgy Brownies',
            'price' => '30000.00',
            'description' => 'Fudgy OG d10cm, tutty frutty cream, Nextar Noir biscuits, Nextar Noir crumbs and strawberry',
        ],
        [
            'image' => 'brownies_cookie-n-cream.png',
            'name' => 'Cookie N Cream',
            'category' => 'Fudgy Brownies',
            'price' => '45000.00',
            'description' => 'Fullbox 20x10cm (Halfbox 10x10cm: 25k)',
        ],
        [
            'image' => 'brownies_fudgy-tower.png',
            'name' => 'Fudgy Tower',
            'category' => 'Fudgy Brownies',
            'price' => '150000.00',
            'description' => 'Bites 5x5cm, tutty frutty cream, strawberry, flower decor',
        ],
        [
            'image' => 'brownies_regal.png',
            'name' => 'Regal',
            'category' => 'Fudgy Brownies',
            'price' => '46000.00',
            'description' => 'Fullbox 20x10cm (Halfbox 10x10cm: 26k)',
        ],
        [
            'image' => 'brownies_strawberry-bites-fullbox.png',
            'name' => 'Strawberry Bites Full Box',
            'category' => 'Fudgy Brownies',
            'price' => '60000.00',
            'description' => 'Fullbox 20x10cm (10 bites)',
        ],
        [
            'image' => 'brownies_strawberry-bites-single.png',
            'name' => 'Strawberry Bites Single',
            'category' => 'Fudgy Brownies',
            'price' => '8000.00',
            'description' => 'Single bite (4x5cm)',
        ],
        [
            'image' => 'brownies_the-og.png',
            'name' => 'The OG',
            'category' => 'Fudgy Brownies',
            'price' => '42000.00',
            'description' => 'Fullbox 20x10cm (Halfbox 10x10cm: 23k)',
        ],

        // Cookie Cake
        [
            'image' => 'cookie-cake_flower-garden.png',
            'name' => 'Flower Garden',
            'category' => 'Cookie Cake',
            'price' => '160000.00',
            'description' => 'Cookie dough, double chocolate, flowers decor, transparent box, gift card, ribbon, 2 mini candles, and topper (16cm)',
        ],
        [
            'image' => 'cookie-cake_huge-strawcheese.png',
            'name' => 'Huge Strawcheese',
            'category' => 'Cookie Cake',
            'price' => '160000.00',
            'description' => 'Cookie dough, double chocolate, creamcheese, strawberry jam, strawberry cuts, Regal crumble, transparent box, gift card, ribbon, and 2 mini candles (16cm)',
        ],
        [
            'image' => 'cookie-cake_strawberry-crown.png',
            'name' => 'Strawberry Crown',
            'category' => 'Cookie Cake',
            'price' => '135000.00',
            'description' => 'Cookie dough, double chocolate, lettering, strawberries on side, transparent box, gift card, ribbon, and 2 mini candles (16cm)',
        ],
        [
            'image' => 'cookie-cake_the-og.png',
            'name' => 'The OG',
            'category' => 'Cookie Cake',
            'price' => '125000.00',
            'description' => 'Cookie dough, double chocolate, simple design, lettering, transparent box, gift card, ribbon, and 2 mini candles (16cm)',
        ],

        // Cookies
        [
            'image' => 'cookies_choco-n-biscuit.png',
            'name' => 'Choco N Biscuit',
            'category' => 'Cookies',
            'price' => '15000.00',
            'description' => 'Cookie dough, Nextar Noir crumble, and chocolate inside (90gr/10cm)',
        ],
        [
            'image' => 'cookies_confetti.png',
            'name' => 'Confetti',
            'category' => 'Cookies',
            'price' => '11000.00',
            'description' => 'Cookie dough and rainbow messes (85gr/10cm)',
        ],
        [
            'image' => 'cookies_strawcheese.png',
            'name' => 'Strawcheese',
            'category' => 'Cookies',
            'price' => '20000.00',
            'description' => 'The OG cookie, creamcheese, strawberry jam, strawberry cuts, and Regal crumble (100gr/10cm)',
        ],
        [
            'image' => 'cookies_the-og.png',
            'name' => 'The OG',
            'category' => 'Cookies',
            'price' => '13000.00',
            'description' => 'Cookie dough, choco chips, and dark choco chunk (85gr/10cm)',
        ],

        // Fudgy Cake
        [
            'image' => 'fudgy-cake_joy-fudgy.png',
            'name' => 'Joy Fudgy',
            'category' => 'Fudgy Cake',
            'price' => '150000.00',
            'description' => 'Fudgy brownie cake, tutty frutty cream, Nextar Noir, Monde biscuits, strawberries, Yupi, choco balls, transparent box, gift card, ribbon, and candles (18cm)',
        ],
        [
            'image' => 'fudgy-cake_regal-cnc-fudgy.png',
            'name' => 'Regal CNC Fudgy',
            'category' => 'Fudgy Cake',
            'price' => '130000.00',
            'description' => 'Fudgy brownie cake, Regal/Nextar Noir topping, lettering, transparent box, gift card, ribbon, and 2 mini candles (18cm)',
        ],
        [
            'image' => 'fudgy-cake_strawberries-fudgy.png',
            'name' => 'Strawberries Fudgy',
            'category' => 'Fudgy Cake',
            'price' => '145000.00',
            'description' => 'Fudgy brownie cake, full strawberries, tutty frutty cream, lettering, transparent box, gift card, ribbon, and 2 mini candles (18cm)',
        ],
        [
            'image' => 'fudgy-cake_the-og.png',
            'name' => 'The OG',
            'category' => 'Fudgy Cake',
            'price' => '120000.00',
            'description' => 'Fudgy brownie cake, simple design, lettering, transparent box, gift card, ribbon, and 2 mini candles (18cm)',
        ],
    ];

    public function run(): void
    {
        $disk = Storage::disk('public');
        $created = 0;
        $existing = 0;
        $timestamp = now();

        foreach (self::PRODUCTS as $product) {
            $filename = $product['image'];
            $storagePath = 'menu/'.$filename;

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

                if (! $copied || ! is_file($disk->path($storagePath))) {
                    throw new RuntimeException("Gagal menyalin gambar produk ke storage: {$filename}");
                }
            }

            // Use active (non-soft-deleted) image filename as the natural idempotency key.
            $menuExists = DB::table('menu')
                ->where('gambar_menu', $filename)
                ->whereNull('deleted_at')
                ->exists();

            if ($menuExists) {
                $existing++;

                continue;
            }

            $menuId = DB::table('menu')->insertGetId([
                'nama_menu' => $product['name'],
                'deskripsi' => $product['description'],
                'harga_dasar' => $product['price'],
                'gambar_menu' => $filename,
                'kategori' => $product['category'],
                'tersedia' => true,
                'created_at' => $timestamp,
                'updated_at' => $timestamp,
                'deleted_at' => null,
            ]);

            app(MenuAdditionalItemSyncer::class)
                ->syncForMenuId($menuId);

            $created++;
        }

        $this->command?->info("MenuSeeder selesai: {$created} menu ditambahkan (tersedia, harga & deskripsi sesuai katalog), {$existing} menu aktif sudah ada.");
    }
}
