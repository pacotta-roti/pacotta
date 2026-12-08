<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $remember_token
 * @property string|null $no_whatsapp
 * @property bool $is_admin
 * @property bool $aktif
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 */
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, SoftDeletes;

    /**
     * Peran (is_admin) sengaja tidak masuk $fillable: hanya alur admin/seed
     * yang boleh menetapkannya, bukan input registrasi pembeli.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'no_whatsapp',
        'aktif',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'no_whatsapp' => 'string',
            'is_admin' => 'boolean',
            'aktif' => 'boolean',
            'deleted_at' => 'datetime',
        ];
    }

    /**
     * Baris keranjang milik pembeli.
     *
     * @return HasMany<KeranjangItem, $this>
     */
    public function keranjangItems(): HasMany
    {
        return $this->hasMany(KeranjangItem::class, 'user_id', 'id');
    }

    /**
     * Pesanan yang dibuat sebagai pembeli.
     *
     * @return HasMany<Pesanan, $this>
     */
    public function pesanan(): HasMany
    {
        return $this->hasMany(Pesanan::class, 'pembeli_id', 'id');
    }

    /**
     * Pesanan yang disetujui/difinalisasi sebagai admin.
     *
     * @return HasMany<Pesanan, $this>
     */
    public function pesananFinalisasi(): HasMany
    {
        return $this->hasMany(Pesanan::class, 'admin_finalisasi_id', 'id');
    }

    /**
     * Pembayaran yang divalidasi sebagai admin.
     *
     * @return HasMany<Pembayaran, $this>
     */
    public function pembayaran(): HasMany
    {
        return $this->hasMany(Pembayaran::class, 'admin_id', 'id');
    }

    /**
     * Harga custom yang ditetapkan sebagai admin.
     *
     * @return HasMany<CustomKarakter, $this>
     */
    public function customKarakter(): HasMany
    {
        return $this->hasMany(CustomKarakter::class, 'admin_id', 'id');
    }

    /**
     * @return HasMany<RiwayatStatusPesanan, $this>
     */
    public function riwayatStatusSebagaiPembeli(): HasMany
    {
        return $this->hasMany(RiwayatStatusPesanan::class, 'pembeli_id', 'id');
    }

    /**
     * @return HasMany<RiwayatStatusPesanan, $this>
     */
    public function riwayatStatusSebagaiAdmin(): HasMany
    {
        return $this->hasMany(RiwayatStatusPesanan::class, 'admin_id', 'id');
    }

    /**
     * @return HasMany<RekonsiliasiPembayaran, $this>
     */
    public function rekonsiliasiPembayaran(): HasMany
    {
        return $this->hasMany(RekonsiliasiPembayaran::class, 'admin_id', 'id');
    }

    /**
     * @return HasOne<ResetPasswordToken, $this>
     */
    public function resetPasswordToken(): HasOne
    {
        return $this->hasOne(ResetPasswordToken::class, 'id_user', 'id');
    }
}
