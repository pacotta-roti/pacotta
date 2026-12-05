<?php

namespace App\Models;

use Database\Factories\PembayaranFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Pembayaran extends Model
{
    /** @use HasFactory<PembayaranFactory> */
    use HasFactory;

    protected $table = 'pembayaran';

    protected $primaryKey = 'pembayaran_id';

    protected $fillable = [
        'pesanan_id',
        'metode_bayar',
        'file_bukti',
        'status_validasi',
        'nominal_pembayaran',
        'referensi_transaksi',
        'diunggah_pada',
        'divalidasi_pada',
        'catatan_validasi',
        'admin_id',
        'detail_pembayaran_snapshot',
    ];

    protected $casts = [
        'nominal_pembayaran' => 'decimal:2',
        'diunggah_pada' => 'datetime',
        'divalidasi_pada' => 'datetime',
        'detail_pembayaran_snapshot' => 'array',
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
     * Admin yang memvalidasi pembayaran (belum tentu divalidasi).
     *
     * @return BelongsTo<User, $this>
     */
    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_id', 'id');
    }
}
