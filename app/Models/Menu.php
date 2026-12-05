<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Menu extends Model
{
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

    public function additionalItems()
    {
        return $this->belongsToMany(
            AdditionalItem::class,
            'menu_additional_item',
            'menu_id',
            'additional_id'
        )->withTimestamps();
    }
}