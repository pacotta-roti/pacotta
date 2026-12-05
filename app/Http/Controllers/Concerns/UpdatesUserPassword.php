<?php

namespace App\Http\Controllers\Concerns;

use App\Http\Requests\Auth\UpdatePasswordRequest;
use App\Models\ResetPasswordToken;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

trait UpdatesUserPassword
{
    /**
     * Simpan password baru, hapus token reset, dan cabut sesi lain.
     */
    protected function persistPasswordChange(UpdatePasswordRequest $request): void
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(403);
        }

        /** @var string $password */
        $password = $request->validated('password');

        $user->update([
            'password' => $password,
        ]);

        ResetPasswordToken::query()
            ->where('id_user', $user->id)
            ->delete();

        $this->revokeOtherSessions($request, $user);
    }

    private function revokeOtherSessions(Request $request, User $user): void
    {
        if (config('session.driver') !== 'database') {
            return;
        }

        DB::table('sessions')
            ->where('user_id', $user->id)
            ->where('id', '!=', $request->session()->getId())
            ->delete();
    }
}
