<?php

namespace App\Models;

use Database\Factories\ItemPesananFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class ItemPesanan extends Model
{
    /** @use HasFactory<ItemPesananFactory> */
    use HasFactory;

    protected $table = 'item_pesanan';

    protected $primaryKey = 'item_id';

    protected $fillable = [
        'pesanan_id',
        'menu_id',
        'jumlah',
        'catatan_item',
        'harga_satuan',
        'nama_menu_snapshot',
    ];

    protected $casts = [
        'jumlah' => 'integer',
        'harga_satuan' => 'decimal:2',
    ];

    /**
     * @return BelongsTo<Pesanan, $this>
     */
    public function pesanan(): BelongsTo
    {
        return $this->belongsTo(
            Pesanan::class,
            'pesanan_id',
            'pesanan_id'
        );
    }

    /**
     * @return BelongsTo<Menu, $this>
     */
    public function menu(): BelongsTo
    {
        return $this->belongsTo(Menu::class, 'menu_id', 'menu_id');
    }

    /**
     * @return HasMany<ItemPesananAdditionalItem, $this>
     */
    public function itemPesananAdditionalItem(): HasMany
    {
        return $this->hasMany(
            ItemPesananAdditionalItem::class,
            'item_id',
            'item_id'
        );
    }

    /**
     * @return HasOne<CustomKarakter, $this>
     */
    public function customKarakter(): HasOne
    {
        return $this->hasOne(CustomKarakter::class, 'item_id', 'item_id');
    }
}
