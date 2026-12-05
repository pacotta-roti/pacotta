<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AdditionalItem extends Model
{
    use HasFactory;

    protected $table = 'additional_item';
    protected $primaryKey = 'additional_id';

    protected $fillable = [
        'kode',
        'nama_item',
        'harga_default',
        'aktif',
    ];

    protected $casts = [
        'harga_default' => 'decimal:2',
        'aktif' => 'boolean',
    ];

    public function menus()
    {
        return $this->belongsToMany(
            Menu::class,
            'menu_additional_item',
            'additional_id',
            'menu_id'
        )->withTimestamps();
    }
}