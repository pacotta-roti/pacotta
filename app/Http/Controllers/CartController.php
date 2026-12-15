<?php

namespace App\Http\Controllers;

use App\Models\KeranjangItem;
use App\Models\Menu;
use App\Models\User;
use App\Rules\CatatanValid;
use App\Support\ReferensiCustom;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CartController extends Controller
{
    public function page(): Response
    {
        return Inertia::render('keranjang');
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $this->user($request);
        $customDesign = $request->boolean('custom_design');

        $validated = $request->validate([
            'menu_id' => ['required', 'integer'],
            'jumlah' => ['required', 'integer', 'min:1'],
            'additional_ids' => ['sometimes', 'array'],
            'additional_ids.*' => ['integer', 'distinct'],
            'catatan_item' => ['nullable', 'string', new CatatanValid],
            'dicentang' => ['sometimes', 'boolean'],
            'custom_design' => ['sometimes', 'boolean'],
            'idempotency_key' => ['sometimes', 'nullable', 'string', 'max:64'],
        ]);

        $menuIdValue = $validated['menu_id'] ?? null;
        $menuId = filter_var($menuIdValue, FILTER_VALIDATE_INT);

        if ($menuId === false) {
            throw ValidationException::withMessages([
                'menu_id' => 'Menu tidak valid.',
            ]);
        }

        $quantityValue = $validated['jumlah'] ?? null;
        $quantity = filter_var($quantityValue, FILTER_VALIDATE_INT);

        if ($quantity === false || $quantity < 1) {
            throw ValidationException::withMessages([
                'jumlah' => 'Jumlah minimal 1.',
            ]);
        }

        $menu = Menu::query()
            ->where('menu_id', $menuId)
            ->whereNull('deleted_at')
            ->first();

        if (! $menu instanceof Menu) {
            throw ValidationException::withMessages([
                'menu_id' => 'Menu tidak ditemukan.',
            ]);
        }

        if (! $menu->tersedia) {
            throw ValidationException::withMessages([
                'menu_id' => 'Menu sedang tidak tersedia.',
            ]);
        }

        $additionalIds = $this->integerList($validated['additional_ids'] ?? []);
        $this->validateAdditionalIds($menu, $additionalIds);

        $noteValue = $validated['catatan_item'] ?? null;
        $note = is_string($noteValue) ? $noteValue : null;

        $selected = array_key_exists('dicentang', $validated)
            ? $request->boolean('dicentang')
            : true;

        $referencePath = null;
        $referenceFile = null;

        try {
            if ($customDesign) {
                $request->validate([
                    'reference_file' => [
                        'required',
                        'file',
                        'mimes:jpg,jpeg,png,pdf',
                        'mimetypes:image/jpeg,image/png,application/pdf',
                        'max:5120',
                    ],
                ]);

                $referenceFile = $request->file('reference_file');

                if (! $referenceFile instanceof UploadedFile) {
                    throw ValidationException::withMessages([
                        'reference_file' => 'Foto referensi wajib diupload.',
                    ]);
                }

                $referenceFileSize = $referenceFile->getSize();

                if ($referenceFileSize === false || $referenceFileSize < 1) {
                    throw ValidationException::withMessages([
                        'reference_file' => 'Berkas referensi kosong.',
                    ]);
                }

                $storedReferencePath = $referenceFile->store(
                    'custom-karakter/'.$user->id,
                    'local',
                );

                if (! is_string($storedReferencePath) || $storedReferencePath === '') {
                    throw ValidationException::withMessages([
                        'reference_file' => 'Foto referensi gagal disimpan.',
                    ]);
                }

                $referencePath = $storedReferencePath;
            }

            $idempotencyKeyValue = $validated['idempotency_key'] ?? null;
            $idempotencyKey = is_string($idempotencyKeyValue)
                && trim($idempotencyKeyValue) !== ''
                    ? trim($idempotencyKeyValue)
                    : $this->idempotencyKey(
                        $menu->menu_id,
                        $quantity,
                        $additionalIds,
                        $note,
                        $selected,
                        $referenceFile,
                    );

            $created = DB::transaction(function () use (
                $user,
                $menu,
                $quantity,
                $additionalIds,
                $note,
                $selected,
                $referencePath,
                $idempotencyKey,
            ): bool {
                $existing = KeranjangItem::query()
                    ->where('user_id', $user->id)
                    ->where('idempotency_key', $idempotencyKey)
                    ->lockForUpdate()
                    ->first();

                // Request yang sama tidak membuat baris baru dan tidak
                // menambah quantity: satu niat submit = satu baris keranjang.
                if ($existing instanceof KeranjangItem) {
                    return false;
                }

                $item = KeranjangItem::create([
                    'user_id' => $user->id,
                    'menu_id' => $menu->menu_id,
                    'idempotency_key' => $idempotencyKey,
                    'jumlah' => $quantity,
                    'dicentang' => $selected,
                    'catatan_item' => $note,
                    'foto_referensi_path' => $referencePath,
                ]);

                $item->additionalItems()->sync($additionalIds);

                return true;
            });
        } catch (UniqueConstraintViolationException) {
            // Request paralel sudah lebih dulu membuat baris dengan key sama.
            if ($referencePath !== null) {
                Storage::disk('local')->delete($referencePath);
            }

            return back();
        } catch (\Throwable $exception) {
            if ($referencePath !== null) {
                Storage::disk('local')->delete($referencePath);
            }

            throw $exception;
        }

        if (! $created && $referencePath !== null) {
            Storage::disk('local')->delete($referencePath);
        }

        return back();
    }

    /**
     * Key idempotensi dari niat submit. Dipakai bila klien tidak mengirim key
     * eksplisit, termasuk request langsung/otomatis.
     *
     * @param  list<int>  $additionalIds
     */
    private function idempotencyKey(
        int $menuId,
        int $quantity,
        array $additionalIds,
        ?string $note,
        bool $selected,
        ?UploadedFile $referenceFile,
    ): string {
        $sortedAdditionalIds = $additionalIds;
        sort($sortedAdditionalIds);

        $referenceHash = null;

        if ($referenceFile instanceof UploadedFile) {
            $pathname = $referenceFile->getPathname();
            $contentHash = is_file($pathname)
                ? hash_file('sha256', $pathname)
                : null;

            // Nama asli membedakan berkas berbeda yang isinya kebetulan sama,
            // sementara retry berkas yang sama tetap menghasilkan key sama.
            $referenceHash = $contentHash === null
                ? null
                : $contentHash.'|'.$referenceFile->getClientOriginalName();
        }

        return hash('sha256', json_encode([
            'menu_id' => $menuId,
            'jumlah' => $quantity,
            'additional_ids' => $sortedAdditionalIds,
            'catatan_item' => $note,
            'dicentang' => $selected,
            'reference_hash' => $referenceHash,
        ], JSON_THROW_ON_ERROR));
    }

    /**
     * Tampilkan foto referensi custom pada baris keranjang milik pembeli.
     */
    public function reference(
        Request $request,
        int $keranjang_item
    ): StreamedResponse {
        $user = $this->user($request);
        $item = $user->keranjangItems()->findOrFail($keranjang_item);

        return ReferensiCustom::response($item->foto_referensi_path);
    }

    public function update(Request $request, int $keranjang_item): RedirectResponse
    {
        $user = $this->user($request);

        $validated = $request->validate([
            'jumlah' => ['sometimes', 'integer', 'min:0'],
            'additional_ids' => ['sometimes', 'array'],
            'additional_ids.*' => ['integer', 'distinct'],
            'dicentang' => ['sometimes', 'boolean'],
            'catatan_item' => ['sometimes', 'nullable', 'string', new CatatanValid],
        ]);

        $hasQuantity = array_key_exists('jumlah', $validated);
        $quantity = null;

        if ($hasQuantity) {
            $quantityValue = $validated['jumlah'];
            $quantity = filter_var($quantityValue, FILTER_VALIDATE_INT);

            if ($quantity === false || $quantity < 0) {
                throw ValidationException::withMessages([
                    'jumlah' => 'Jumlah tidak valid.',
                ]);
            }
        }

        $hasAdditional = array_key_exists('additional_ids', $validated);
        $additionalIds = [];

        if ($hasAdditional) {
            $additionalIds = $this->integerList($validated['additional_ids']);
        }

        DB::transaction(function () use (
            $request,
            $user,
            $keranjang_item,
            $validated,
            $hasQuantity,
            $quantity,
            $hasAdditional,
            $additionalIds,
        ): void {
            $item = $user->keranjangItems()
                ->where('keranjang_item_id', $keranjang_item)
                ->lockForUpdate()
                ->firstOrFail();

            if ($hasQuantity && $quantity === 0) {
                $item->delete();

                return;
            }

            if ($quantity !== null) {
                $item->jumlah = $quantity;
            }

            if (array_key_exists('dicentang', $validated)) {
                $item->dicentang = $request->boolean('dicentang');
            }

            if (array_key_exists('catatan_item', $validated)) {
                $note = $validated['catatan_item'];

                if ($note !== null && ! is_string($note)) {
                    throw ValidationException::withMessages([
                        'catatan_item' => 'Catatan tidak valid.',
                    ]);
                }

                $item->catatan_item = $note;
            }

            if ($hasAdditional) {
                $menu = Menu::query()
                    ->where('menu_id', $item->menu_id)
                    ->whereNull('deleted_at')
                    ->first();

                if (! $menu instanceof Menu) {
                    throw ValidationException::withMessages([
                        'menu_id' => 'Menu tidak ditemukan.',
                    ]);
                }

                $this->validateAdditionalIds($menu, $additionalIds);
                $item->additionalItems()->sync($additionalIds);
            }

            $item->save();
        });

        return back();
    }

    public function showReference(Request $request, int $keranjang_item): StreamedResponse
    {
        $user = $this->user($request);

        $item = $user->keranjangItems()
            ->where('keranjang_item_id', $keranjang_item)
            ->firstOrFail();

        return ReferensiCustom::response($item->foto_referensi_path);
    }

    public function updateReference(Request $request, int $keranjang_item): RedirectResponse
    {
        $user = $this->user($request);

        $request->validate([
            'reference_file' => [
                'required',
                'file',
                'mimes:jpg,jpeg,png,pdf',
                'mimetypes:image/jpeg,image/png,application/pdf',
                'max:5120',
            ],
        ]);

        $referenceFile = $request->file('reference_file');

        if (! $referenceFile instanceof UploadedFile) {
            throw ValidationException::withMessages([
                'reference_file' => 'Berkas referensi tidak valid.',
            ]);
        }

        $referenceFileSize = $referenceFile->getSize();

        if ($referenceFileSize === false || $referenceFileSize < 1) {
            throw ValidationException::withMessages([
                'reference_file' => 'Berkas referensi kosong.',
            ]);
        }

        $storedReferencePath = $referenceFile->store(
            'custom-karakter/'.$user->id,
            'local',
        );

        if (! is_string($storedReferencePath) || $storedReferencePath === '') {
            throw ValidationException::withMessages([
                'reference_file' => 'Berkas referensi gagal disimpan.',
            ]);
        }

        try {
            $oldReferencePath = DB::transaction(function () use (
                $user,
                $keranjang_item,
                $storedReferencePath,
            ): ?string {
                $item = $user->keranjangItems()
                    ->where('keranjang_item_id', $keranjang_item)
                    ->lockForUpdate()
                    ->firstOrFail();

                $oldReferencePath = $item->foto_referensi_path;
                $oldReferencePath = is_string($oldReferencePath) && $oldReferencePath !== ''
                    ? $oldReferencePath
                    : null;

                $item->foto_referensi_path = $storedReferencePath;
                $item->save();

                return $oldReferencePath;
            });
        } catch (\Throwable $exception) {
            Storage::disk('local')->delete($storedReferencePath);

            throw $exception;
        }

        if (
            $oldReferencePath !== null
            && $oldReferencePath !== $storedReferencePath
        ) {
            $this->deleteReferenceFile($oldReferencePath, $user->id);
        }

        return back();
    }

    public function destroyReference(Request $request, int $keranjang_item): RedirectResponse
    {
        $user = $this->user($request);

        $oldReferencePath = DB::transaction(function () use (
            $user,
            $keranjang_item,
        ): ?string {
            $item = $user->keranjangItems()
                ->where('keranjang_item_id', $keranjang_item)
                ->lockForUpdate()
                ->firstOrFail();

            $oldReferencePath = $item->foto_referensi_path;
            $oldReferencePath = is_string($oldReferencePath) && $oldReferencePath !== ''
                ? $oldReferencePath
                : null;

            $item->foto_referensi_path = null;
            $item->save();

            return $oldReferencePath;
        });

        if ($oldReferencePath !== null) {
            $this->deleteReferenceFile($oldReferencePath, $user->id);
        }

        return back();
    }

    public function setAllSelected(Request $request): RedirectResponse
    {
        $user = $this->user($request);

        $validated = $request->validate([
            'dicentang' => ['required', 'boolean'],
        ]);

        $selected = $request->boolean('dicentang');

        // Validasi tetap memakai key `dicentang`, sumber value diambil request.
        if (! array_key_exists('dicentang', $validated)) {
            throw ValidationException::withMessages([
                'dicentang' => 'Pilihan checkout tidak valid.',
            ]);
        }

        $user->keranjangItems()->update(['dicentang' => $selected]);

        return back();
    }

    public function destroy(Request $request, int $keranjang_item): RedirectResponse
    {
        $user = $this->user($request);
        $item = $user->keranjangItems()->findOrFail($keranjang_item);
        $item->delete();

        return back();
    }

    public function destroyAll(Request $request): RedirectResponse
    {
        $user = $this->user($request);
        $user->keranjangItems()->delete();

        return back();
    }

    private function deleteReferenceFile(string $path, int $userId): void
    {
        if (! ReferensiCustom::isSafePath($path)) {
            return;
        }

        if (! str_starts_with($path, 'custom-karakter/'.$userId.'/')) {
            return;
        }

        Storage::disk('local')->delete($path);
    }

    private function user(Request $request): User
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(401);
        }

        return $user;
    }

    /**
     * @return list<int>
     */
    private function integerList(mixed $value): array
    {
        if ($value === null || $value === []) {
            return [];
        }

        if (! is_array($value)) {
            throw ValidationException::withMessages([
                'additional_ids' => 'Daftar additional item tidak valid.',
            ]);
        }

        $integers = [];

        foreach ($value as $itemValue) {
            $integer = filter_var($itemValue, FILTER_VALIDATE_INT);

            if ($integer === false) {
                throw ValidationException::withMessages([
                    'additional_ids' => 'Additional item tidak valid.',
                ]);
            }

            $integers[] = $integer;
        }

        return $integers;
    }

    /**
     * @param  list<int>  $additionalIds
     */
    private function validateAdditionalIds(Menu $menu, array $additionalIds): void
    {
        if ($additionalIds === []) {
            return;
        }

        if (count($additionalIds) !== count(array_unique($additionalIds))) {
            throw ValidationException::withMessages([
                'additional_ids' => 'Additional item tidak boleh dipilih dua kali.',
            ]);
        }

        $matchingCount = DB::table('menu_additional_item')
            ->join(
                'additional_item',
                'additional_item.additional_id',
                '=',
                'menu_additional_item.additional_id'
            )
            ->where('menu_additional_item.menu_id', $menu->menu_id)
            ->where('additional_item.aktif', true)
            ->whereIn('menu_additional_item.additional_id', $additionalIds)
            ->count();

        if ($matchingCount !== count($additionalIds)) {
            throw ValidationException::withMessages([
                'additional_ids' => 'Additional item tidak valid untuk menu ini.',
            ]);
        }
    }
}
