<?php

namespace App\Models;

use App\Support\Waktu;
use Database\Factories\RiwayatStatusPesananFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RiwayatStatusPesanan extends Model
{
    /** @use HasFactory<RiwayatStatusPesananFactory> */
    use HasFactory;

    protected $table = 'riwayat_status_pesanan';

    protected $primaryKey = 'riwayat_id';

    /**
     * Riwayat adalah catatan audit: hanya `diubah_pada` yang dikelola,
     * bukan created_at/updated_at bawaan Eloquent.
     */
    public $timestamps = false;

    protected $fillable = [
        'pesanan_id',
        'status_lama',
        'status_baru',
        'diubah_oleh',
        'pembeli_id',
        'admin_id',
        'keterangan',
        'diubah_pada',
    ];

    protected $casts = [
        'diubah_pada' => 'datetime',
    ];

    protected static function booted(): void
    {
        static::updating(static function (): never {
            throw new \RuntimeException('Riwayat status pesanan append-only: tidak dapat diubah.');
        });

        static::deleting(static function (): never {
            throw new \RuntimeException('Riwayat status pesanan append-only: tidak dapat dihapus.');
        });
    }

    /**
     * Catat satu transisi status. Tabel ini append-only, jadi selalu
     * dibuatkan baris baru dan tidak pernah diubah/dihapus.
     */
    public static function catat(
        Pesanan $pesanan,
        ?string $statusLama,
        string $statusBaru,
        string $diubahOleh,
        ?User $pembeli = null,
        ?User $admin = null,
        ?string $keterangan = null,
    ): self {
        return self::create([
            'pesanan_id' => $pesanan->pesanan_id,
            'status_lama' => $statusLama,
            'status_baru' => $statusBaru,
            'diubah_oleh' => $diubahOleh,
            'pembeli_id' => $pembeli?->id,
            'admin_id' => $admin?->id,
            'keterangan' => $keterangan,
            'diubah_pada' => Waktu::sekarang(),
        ]);
    }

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
     * Pembeli yang mengubah status (khusus aksi pembeli).
     *
     * @return BelongsTo<User, $this>
     */
    public function pembeli(): BelongsTo
    {
        return $this->belongsTo(User::class, 'pembeli_id', 'id');
    }

    /**
     * Admin yang mengubah status (khusus aksi admin).
     *
     * @return BelongsTo<User, $this>
     */
    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_id', 'id');
    }
}
