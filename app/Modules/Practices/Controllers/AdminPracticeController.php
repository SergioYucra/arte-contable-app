<?php

namespace App\Modules\Practices\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Practices\Models\Practice;
use App\Modules\Practices\Services\PracticeStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use Illuminate\View\View;

class AdminPracticeController extends Controller
{
    public function __construct(
        private readonly PracticeStorageService $storage
    ) {}

    public function index(): View
    {
        $practices = Practice::withTrashed()
            ->withCount([
                'reviews as pending_reviews_count' => fn ($q) => $q->whereNull('hidden_at')->whereNull('admin_reply'),
            ])
            ->orderByRaw('deleted_at IS NOT NULL')
            ->orderBy('sort_order')
            ->latest('updated_at')
            ->get()
            ->map(fn (Practice $practice): array => $practice->toAdminArray())
            ->values()
            ->all();

        return view('admin.practices.index', [
            'practices' => $practices,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatePayload($request);

        $practice = Practice::create([
            'code' => $data['code'],
            'title' => $data['title'],
            'slug' => $this->resolveUniqueSlug($data['code'] ? "{$data['code']} {$data['title']}" : $data['title']),
            'description' => $data['description'],
            'resolution_requires_membership' => $data['resolution_requires_membership'],
            'sort_order' => $data['sort_order'],
            'is_published' => $data['is_published'],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Práctica registrada correctamente.',
            'practice' => $this->freshAdminArray($practice->id),
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $practice = Practice::withTrashed()->findOrFail($id);
        $data = $this->validatePayload($request);

        $baseForSlug = $data['code'] ? "{$data['code']} {$data['title']}" : $data['title'];
        $slug = ($practice->title !== $data['title'] || $practice->code !== $data['code'])
            ? $this->resolveUniqueSlug($baseForSlug, $practice->id)
            : $practice->slug;

        $practice->update([
            'code' => $data['code'],
            'title' => $data['title'],
            'slug' => $slug,
            'description' => $data['description'],
            'resolution_requires_membership' => $data['resolution_requires_membership'],
            'sort_order' => $data['sort_order'],
            'is_published' => $practice->trashed() ? false : $data['is_published'],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Práctica actualizada correctamente.',
            'practice' => $this->freshAdminArray($practice->id),
        ]);
    }

    public function uploadFile(Request $request, Practice $practice, string $target): JsonResponse
    {
        $safeTarget = PracticeStorageService::assertValidTarget($target);

        $request->validate([
            'file' => ['required', 'file', 'max:25600'],
        ], [
            'file.required' => 'Selecciona un archivo PDF, Word o Excel.',
            'file.max' => 'El archivo no debe superar los 25 MB.',
        ]);

        /** @var UploadedFile $file */
        $file = $request->file('file');
        $stored = $this->storage->storePracticeDocument($practice, $file, $safeTarget);

        if ($safeTarget === PracticeStorageService::TARGET_RESOLUCION) {
            $practice->update([
                'resolution_vault_path' => $stored['path'],
                'resolution_ext' => $stored['ext'],
                'resolution_size_bytes' => $stored['size_bytes'],
            ]);
        } else {
            $practice->update([
                'practice_vault_path' => $stored['path'],
                'practice_ext' => $stored['ext'],
                'practice_size_bytes' => $stored['size_bytes'],
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => $safeTarget === PracticeStorageService::TARGET_RESOLUCION
                ? 'Archivo de resolución guardado.'
                : 'Archivo de la práctica guardado.',
            'practice' => $this->freshAdminArray($practice->id),
        ]);
    }

    public function removeFile(Practice $practice, string $target): JsonResponse
    {
        $safeTarget = PracticeStorageService::assertValidTarget($target);
        $this->storage->removeDocument($practice, $safeTarget);

        if ($safeTarget === PracticeStorageService::TARGET_RESOLUCION) {
            $practice->update([
                'resolution_vault_path' => null,
                'resolution_ext' => null,
                'resolution_size_bytes' => 0,
            ]);
        } else {
            $practice->update([
                'practice_vault_path' => null,
                'practice_ext' => null,
                'practice_size_bytes' => 0,
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => $safeTarget === PracticeStorageService::TARGET_RESOLUCION
                ? 'Se quitó el archivo de resolución.'
                : 'Se quitó el archivo de la práctica.',
            'practice' => $this->freshAdminArray($practice->id),
        ]);
    }

    public function destroy(Practice $practice): JsonResponse
    {
        $practice->update(['is_published' => false]);
        $practice->delete();

        return response()->json([
            'success' => true,
            'message' => 'La práctica fue archivada.',
            'practice' => $this->freshAdminArray($practice->id),
        ]);
    }

    public function restore(int $id): JsonResponse
    {
        $practice = Practice::onlyTrashed()->findOrFail($id);
        $practice->restore();

        return response()->json([
            'success' => true,
            'message' => 'La práctica fue restaurada en borrador.',
            'practice' => $this->freshAdminArray($practice->id),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function freshAdminArray(int $id): array
    {
        return Practice::withTrashed()
            ->withCount([
                'reviews as pending_reviews_count' => fn ($q) => $q->whereNull('hidden_at')->whereNull('admin_reply'),
            ])
            ->findOrFail($id)
            ->toAdminArray();
    }

    /**
     * @return array{code: ?string, title: string, description: ?string, resolution_requires_membership: bool, sort_order: int, is_published: bool}
     */
    private function validatePayload(Request $request): array
    {
        $code = trim((string) preg_replace('/\s+/u', ' ', (string) $request->input('code', '')));
        $title = trim((string) preg_replace('/\s+/u', ' ', (string) $request->input('title', '')));
        $description = trim((string) $request->input('description', ''));

        $request->merge([
            'code' => $code === '' ? null : $code,
            'title' => $title,
            'description' => $description === '' ? null : $description,
            'resolution_requires_membership' => filter_var($request->input('resolution_requires_membership', false), FILTER_VALIDATE_BOOLEAN),
            'sort_order' => (int) $request->input('sort_order', 0),
            'is_published' => filter_var($request->input('is_published', false), FILTER_VALIDATE_BOOLEAN),
        ]);

        $validated = $request->validate([
            'code' => ['nullable', 'string', 'max:40'],
            'title' => ['required', 'string', 'min:2', 'max:255'],
            'description' => ['nullable', 'string', 'max:500'],
            'resolution_requires_membership' => ['required', 'boolean'],
            'sort_order' => ['required', 'integer', 'min:0', 'max:99999'],
            'is_published' => ['required', 'boolean'],
        ], [
            'title.required' => 'Ingresa el título de la práctica.',
            'title.min' => 'El título debe tener al menos 2 caracteres.',
        ]);

        return [
            'code' => $validated['code'],
            'title' => (string) $validated['title'],
            'description' => $validated['description'],
            'resolution_requires_membership' => (bool) $validated['resolution_requires_membership'],
            'sort_order' => (int) $validated['sort_order'],
            'is_published' => (bool) $validated['is_published'],
        ];
    }

    private function resolveUniqueSlug(string $baseText, ?int $ignoreId = null): string
    {
        $base = Str::slug($baseText);
        if ($base === '') {
            $base = 'practica';
        }

        $candidate = $base;
        $counter = 2;

        while (
            Practice::withTrashed()
                ->where('slug', $candidate)
                ->when($ignoreId !== null, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $candidate = "{$base}-{$counter}";
            $counter++;
        }

        return $candidate;
    }
}
