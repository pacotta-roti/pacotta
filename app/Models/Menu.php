<?php

namespace App\Models;

use Database\Factories\MenuFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Menu extends Model
{
    /** @use HasFactory<MenuFactory> */
    use HasFactory, SoftDeletes;

    protected $table = 'menu';

    protected $primaryKey = 'menu_id';

    protected $fillable = [
        'nama_menu',
        'deskripsi',
        'harga_dasar',
        'gambar_menu',
        'kategori',
        'tersedia',
    ];

    protected $casts = [
        'harga_dasar' => 'decimal:2',
        'tersedia' => 'boolean',
    ];

    /**
     * @return BelongsToMany<AdditionalItem, $this>
     */
    public function additionalItems(): BelongsToMany
    {
        return $this->belongsToMany(
            AdditionalItem::class,
            'menu_additional_item',
            'menu_id',
            'additional_id',
            'menu_id',
            'additional_id'
        )->withTimestamps();
    }

    /**
     * Baris keranjang yang memilih menu ini.
     *
     * @return HasMany<KeranjangItem, $this>
     */
    public function keranjangItems(): HasMany
    {
        return $this->hasMany(KeranjangItem::class, 'menu_id', 'menu_id');
    }
}
