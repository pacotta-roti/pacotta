<?php

namespace App\Models;

use Database\Factories\ResetPasswordTokenFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ResetPasswordToken extends Model
{
    /** @use HasFactory<ResetPasswordTokenFactory> */
    use HasFactory;

    protected $table = 'reset_password_token';

    protected $primaryKey = 'id_user';

    /**
     * Primary key adalah foreign key ke user, bukan auto-increment.
     */
    public $incrementing = false;

    protected $keyType = 'int';

    /**
     * Tabel memakai `dibuat_pada`/`kedaluwarsa_pada`, bukan timestamp bawaan.
     */
    public $timestamps = false;

    protected $fillable = [
        'id_user',
        'token_hash',
        'dibuat_pada',
        'kedaluwarsa_pada',
        'portal',
    ];

    protected $casts = [
        'dibuat_pada' => 'datetime',
        'kedaluwarsa_pada' => 'datetime',
    ];

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'id_user', 'id');
    }
}
