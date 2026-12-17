<?php

namespace App\Models;

use Database\Factories\PesananFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Pesanan extends Model
{
    /** @use HasFactory<PesananFactory> */
    use HasFactory;

    protected $table = 'pesanan';

    protected $primaryKey = 'pesanan_id';

    protected $fillable = [
        'pembeli_id',
        'nomor_pesanan',
        'nama_pembeli',
        'kontak_pembeli',
        'metode_pengambilan',
        'alamat_pengiriman',
        'tanggal_pelaksanaan',
        'catatan_custom',
        'biaya_pengiriman',
        'biaya_tambahan',
        'tautan_pengiriman',
        'total_harga',
        'status',
        'catatan_penolakan',
        'batas_pembayaran_pada',
        'konfirmasi_bayar_pada',
        'dibatalkan_pada',
        'dibatalkan_oleh',
        'alasan_pembatalan',
        'dibayar_pada',
        'admin_finalisasi_id',
        'difinalisasi_pada',
    ];

    protected $casts = [
        'tanggal_pelaksanaan' => 'date',
        'biaya_pengiriman' => 'decimal:2',
        'biaya_tambahan' => 'decimal:2',
        'total_harga' => 'decimal:2',
        'batas_pembayaran_pada' => 'datetime',
        'konfirmasi_bayar_pada' => 'datetime',
        'dibatalkan_pada' => 'datetime',
        'dibayar_pada' => 'datetime',
        'difinalisasi_pada' => 'datetime',
    ];

    /**
     * @return BelongsTo<User, $this>
     */
    public function pembeli(): BelongsTo
    {
        return $this->belongsTo(User::class, 'pembeli_id', 'id');
    }

    /**
     * Admin yang menyetujui/menfinalisasi pesanan (belum tentu ada).
     *
     * @return BelongsTo<User, $this>
     */
    public function adminFinalisasi(): BelongsTo
    {
        return $this->belongsTo(
            User::class,
            'admin_finalisasi_id',
            'id'
        );
    }

    /**
     * @return HasMany<ItemPesanan, $this>
     */
    public function itemPesanan(): HasMany
    {
        return $this->hasMany(ItemPesanan::class, 'pesanan_id', 'pesanan_id');
    }

    /**
     * @return HasMany<Pembayaran, $this>
     */
    public function pembayaran(): HasMany
    {
        return $this->hasMany(Pembayaran::class, 'pesanan_id', 'pesanan_id');
    }

    /**
     * @return HasMany<RiwayatStatusPesanan, $this>
     */
    public function riwayatStatusPesanan(): HasMany
    {
        return $this->hasMany(
            RiwayatStatusPesanan::class,
            'pesanan_id',
            'pesanan_id'
        );
    }

    /**
     * @return HasMany<RekonsiliasiPembayaran, $this>
     */
    public function rekonsiliasiPembayaran(): HasMany
    {
        return $this->hasMany(
            RekonsiliasiPembayaran::class,
            'pesanan_id',
            'pesanan_id'
        );
    }
}
