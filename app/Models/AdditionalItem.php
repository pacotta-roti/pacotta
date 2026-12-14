<?php

namespace App\Models;

use Database\Factories\AdditionalItemFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AdditionalItem extends Model
{
    /** @use HasFactory<AdditionalItemFactory> */
    use HasFactory;

    public const FIXED_KODES = [
        'LILIN',
        'PISAU_KUE',
        'KARTU_UCAPAN',
        'PAPER_BAG',
    ];

    public const SIMPLE_DESIGN_KODE = 'SIMPLE_DESIGN';

    /**
     * Seluruh tipe additional master, termasuk Simple design.
     *
     * `FIXED_KODES` sengaja dipertahankan tanpa Simple design karena migrasi
     * historis memakai konstanta tersebut.
     */
    public const ALL_KODES = [
        'LILIN',
        'PISAU_KUE',
        'KARTU_UCAPAN',
        'PAPER_BAG',
        self::SIMPLE_DESIGN_KODE,
    ];

    protected $table = 'additional_item';

    protected $primaryKey = 'additional_id';

    protected $fillable = [
        'kode',
        'nama_item',
        'deskripsi',
        'harga_default',
        'aktif',
    ];

    protected $casts = [
        'harga_default' => 'decimal:2',
        'aktif' => 'boolean',
    ];

    /**
     * Menu yang menawarkan item tambahan ini.
     *
     * @return BelongsToMany<Menu, $this>
     */
    public function menu(): BelongsToMany
    {
        return $this->belongsToMany(
            Menu::class,
            'menu_additional_item',
            'additional_id',
            'menu_id',
            'additional_id',
            'menu_id'
        );
    }

    /**
     * Pilihan item tambahan pada baris pesanan.
     *
     * @return HasMany<ItemPesananAdditionalItem, $this>
     */
    public function itemPesananAdditionalItem(): HasMany
    {
        return $this->hasMany(
            ItemPesananAdditionalItem::class,
            'additional_id',
            'additional_id'
        );
    }
}
