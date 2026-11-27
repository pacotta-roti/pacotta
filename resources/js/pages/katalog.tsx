import { Head } from '@inertiajs/react';
import React from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { ProductGrid } from '@/components/ecommerce/ProductGrid';
import { dummyProducts } from '@/data/dummy';
import { Input } from '@/components/ui/Input';

export default function Katalog() {
    const [searchQuery, setSearchQuery] = React.useState('');
    const [categoryFilter, setCategoryFilter] = React.useState('');

    const categories = [...new Set(dummyProducts.map((p) => p.category))];

    const filteredProducts = dummyProducts.filter((product) => {
        const matchesSearch = product.name
            .toLowerCase()
            .includes(searchQuery.toLowerCase());
        const matchesCategory =
            !categoryFilter || product.category === categoryFilter;
        return matchesSearch && matchesCategory;
    });

    const handleAddToCart = (product: (typeof dummyProducts)[number]) => {
        alert(`${product.name} ditambahkan ke keranjang (data dummy)`);
    };

    const handleCustomize = (product: (typeof dummyProducts)[number]) => {
        alert(`Kustomisasi ${product.name} (data dummy)`);
    };

    return (
        <AppLayout>
            <Head title="Katalog & Kustomisasi" />
            <div className="space-y-8">
                <div>
                    <h1 className="mb-2 text-3xl font-bold text-[#1B1B18]">
                        Katalog Kue
                    </h1>
                    <p className="text-[#706F6C]">
                        Pilih kue favorit Anda dan sesuaikan sesuai selera.
                    </p>
                </div>

                <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="min-w-[280px] flex-1">
                        <Input
                            label="Cari kue..."
                            placeholder="Ketik nama kue..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    <div className="min-w-[200px] flex-1">
                        <div className="space-y-2">
                            <label className="block text-sm font-medium text-[#4A2C1A]">
                                Kategori
                            </label>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setCategoryFilter('')}
                                    className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
                                        !categoryFilter
                                            ? 'border-[#8B4513] bg-[#8B4513] text-white'
                                            : 'border-[#D4C3B3] bg-[#FFFFFF] text-[#4A2C1A] hover:bg-[#F5E6D3]'
                                    }`}
                                >
                                    Semua
                                </button>
                                {categories.map((category) => (
                                    <button
                                        key={category}
                                        onClick={() =>
                                            setCategoryFilter(category)
                                        }
                                        className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
                                            categoryFilter === category
                                                ? 'border-[#8B4513] bg-[#8B4513] text-white'
                                                : 'border-[#D4C3B3] bg-[#FFFFFF] text-[#4A2C1A] hover:bg-[#F5E6D3]'
                                        }`}
                                    >
                                        {category}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mb-4 flex items-end gap-4 text-sm text-[#706F6C]">
                    <span>{filteredProducts.length} produk ditemukan</span>
                </div>

                {filteredProducts.length > 0 ? (
                    <ProductGrid
                        products={filteredProducts}
                        onAddToCart={handleAddToCart}
                        onCustomize={handleCustomize}
                    />
                ) : (
                    <div className="py-12 text-center">
                        <p className="text-lg text-[#706F6C]">
                            Tidak ada produk yang ditemukan.
                        </p>
                        <p className="mt-2 text-sm text-[#706F6C]">
                            Coba ubah kata kunci pencarian atau filter kategori.
                        </p>
                    </div>
                )}

                <div className="flex justify-center pt-8">
                    <div className="flex gap-2">
                        {[1, 2, 3].map((page) => (
                            <button
                                key={page}
                                className="flex h-8 w-8 items-center justify-center rounded-md border border-[#D4C3B3] text-sm text-[#4A2C1A] hover:bg-[#8B4513] hover:text-white"
                            >
                                {page}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
