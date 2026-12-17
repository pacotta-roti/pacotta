<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class KeranjangItem extends Model
{
    protected $table = 'keranjang_item';

    protected $primaryKey = 'keranjang_item_id';

    protected $fillable = [
        'user_id',
        'menu_id',
        'idempotency_key',
        'jumlah',
        'dicentang',
        'catatan_item',
        'foto_referensi_path',
    ];

    protected $casts = [
        'jumlah' => 'integer',
        'dicentang' => 'boolean',
    ];

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Menu, $this>
     */
    public function menu(): BelongsTo
    {
        return $this->belongsTo(Menu::class, 'menu_id', 'menu_id');
    }

    /**
     * Additional item yang dipilih pada baris kue ini.
     *
     * @return BelongsToMany<AdditionalItem, $this>
     */
    public function additionalItems(): BelongsToMany
    {
        return $this->belongsToMany(
            AdditionalItem::class,
            'keranjang_item_additional_item',
            'keranjang_item_id',
            'additional_id',
            'keranjang_item_id',
            'additional_id'
        )->withTimestamps();
    }
}
