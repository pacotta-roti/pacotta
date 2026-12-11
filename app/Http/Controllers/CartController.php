<?php

namespace App\Http\Controllers;

use App\Models\KeranjangItem;
use App\Models\Menu;
use App\Models\User;
use App\Support\ReferensiCustom;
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
            'catatan_item' => ['nullable', 'string'],
            'dicentang' => ['sometimes', 'boolean'],
            'custom_design' => ['sometimes', 'boolean'],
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

        try {
            if ($customDesign) {
                $request->validate([
                    'reference_file' => [
                        'required',
                        'file',
                        'mimes:jpg,jpeg,png,pdf',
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

            DB::transaction(function () use (
                $user,
                $menu,
                $quantity,
                $additionalIds,
                $note,
                $selected,
                $referencePath,
            ): void {
                $item = KeranjangItem::create([
                    'user_id' => $user->id,
                    'menu_id' => $menu->menu_id,
                    'jumlah' => $quantity,
                    'dicentang' => $selected,
                    'catatan_item' => $note,
                    'foto_referensi_path' => $referencePath,
                ]);

                $item->additionalItems()->sync($additionalIds);
            });
        } catch (\Throwable $exception) {
            if ($referencePath !== null) {
                Storage::disk('local')->delete($referencePath);
            }

            throw $exception;
        }

        return back();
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
            'catatan_item' => ['sometimes', 'nullable', 'string'],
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

        $path = $item->foto_referensi_path;

        abort_unless(is_string($path) && $path !== '', 404);
        abort_unless($this->isSafeCustomReferencePath($path), 404);

        $disk = Storage::disk('local');

        abort_unless($disk->exists($path), 404);
        abort_unless($disk->fileExists($path), 404);

        $mimeType = $disk->mimeType($path);
        $allowedMimeTypes = [
            'image/jpeg',
            'image/png',
            'application/pdf',
        ];

        abort_unless(
            is_string($mimeType) && in_array($mimeType, $allowedMimeTypes, true),
            404,
        );

        return $disk->response(
            $path,
            basename($path),
            [
                'Cache-Control' => 'private, no-store',
                'X-Content-Type-Options' => 'nosniff',
            ],
            'inline',
        );
    }

    public function updateReference(Request $request, int $keranjang_item): RedirectResponse
    {
        $user = $this->user($request);

        $request->validate([
            'reference_file' => [
                'required',
                'file',
                'mimes:jpg,jpeg,png,pdf',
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
        if (! $this->isSafeCustomReferencePath($path)) {
            return;
        }

        if (! str_starts_with($path, 'custom-karakter/'.$userId.'/')) {
            return;
        }

        Storage::disk('local')->delete($path);
    }

    private function isSafeCustomReferencePath(string $path): bool
    {
        if (
            $path === ''
            || str_contains($path, "\0")
            || str_contains($path, '\\')
            || str_starts_with($path, '/')
            || preg_match('/^[A-Za-z]:/', $path) === 1
            || ! str_starts_with($path, 'custom-karakter/')
        ) {
            return false;
        }

        foreach (explode('/', $path) as $segment) {
            if ($segment === '' || $segment === '.' || $segment === '..') {
                return false;
            }
        }

        $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));

        return in_array($extension, ['jpg', 'jpeg', 'png', 'pdf'], true);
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
