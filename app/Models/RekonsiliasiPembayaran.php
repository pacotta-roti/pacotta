<?php

namespace App\Models;

use Database\Factories\RekonsiliasiPembayaranFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RekonsiliasiPembayaran extends Model
{
    /** @use HasFactory<RekonsiliasiPembayaranFactory> */
    use HasFactory;

    /** @var list<string> */
    public const JENIS_MASALAH = [
        'Terlambat',
        'Kurang',
        'Lebih',
        'Ganda',
        'Dana Masuk Sebelum Pembatalan',
    ];

    protected $table = 'rekonsiliasi_pembayaran';

    protected $primaryKey = 'rekonsiliasi_id';

    protected $fillable = [
        'pesanan_id',
        'admin_id',
        'jenis_masalah',
        'nominal_dana',
        'referensi_transaksi',
        'status_kasus',
        'keputusan',
        'nominal_refund',
        'keterangan',
        'bukti_penyelesaian',
        'diselesaikan_pada',
    ];

    protected $casts = [
        'nominal_dana' => 'decimal:2',
        'nominal_refund' => 'decimal:2',
        'diselesaikan_pada' => 'datetime',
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
     * @return BelongsTo<User, $this>
     */
    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_id', 'id');
    }
}
