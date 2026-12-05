<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ItemPesananAdditionalItem extends Model
{
    protected $table = 'item_pesanan_additional_item';

    protected $primaryKey = 'item_pesanan_additional_id';

    protected $fillable = [
        'item_id',
        'additional_id',
        'nama_item_snapshot',
        'jumlah',
        'harga_satuan_snapshot',
        'diedit_oleh_admin',
        'diedit_pada',
    ];

    protected $casts = [
        'jumlah' => 'integer',
        'harga_satuan_snapshot' => 'decimal:2',
        'diedit_oleh_admin' => 'boolean',
        'diedit_pada' => 'datetime',
    ];

    /**
     * @return BelongsTo<ItemPesanan, $this>
     */
    public function itemPesanan(): BelongsTo
    {
        return $this->belongsTo(
            ItemPesanan::class,
            'item_id',
            'item_id'
        );
    }

    /**
     * @return BelongsTo<AdditionalItem, $this>
     */
    public function additionalItem(): BelongsTo
    {
        return $this->belongsTo(
            AdditionalItem::class,
            'additional_id',
            'additional_id'
        );
    }
}
