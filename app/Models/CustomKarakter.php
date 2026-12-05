<?php

namespace App\Models;

use Database\Factories\CustomKarakterFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CustomKarakter extends Model
{
    /** @use HasFactory<CustomKarakterFactory> */
    use HasFactory;

    protected $table = 'custom_karakter';

    protected $primaryKey = 'custom_id';

    protected $fillable = [
        'item_id',
        'foto_referensi_path',
        'catatan',
        'harga_final',
        'admin_id',
        'ditetapkan_pada',
    ];

    protected $casts = [
        'harga_final' => 'decimal:2',
        'ditetapkan_pada' => 'datetime',
    ];

    /**
     * Baris kue yang diberi karakter khusus.
     *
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
     * Admin yang menetapkan harga final (belum tentu ditetapkan).
     *
     * @return BelongsTo<User, $this>
     */
    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_id', 'id');
    }
}
