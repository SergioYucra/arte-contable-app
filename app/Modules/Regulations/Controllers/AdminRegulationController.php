<?php

namespace App\Modules\Regulations\Controllers;

use App\Core\Storage\PrivateVault;
use App\Http\Controllers\Controller;
use App\Modules\Regulations\Models\Regulation;
use App\Modules\Regulations\Services\RegulationStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminRegulationController extends Controller
{
    public function __construct(
        private readonly RegulationStorageService $storage
    ) {}

    public function index(): View
    {
        $regulations = Regulation::withTrashed()
            ->orderByRaw('deleted_at IS NOT NULL')
            ->orderBy('sort_order')
            ->latest('updated_at')
            ->get()
            ->map(fn (Regulation $reg): array => $reg->toAdminArray())
            ->values()
            ->all();

        return view('admin.regulations.index', [
            'regulations' => $regulations,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatePayload($request);

        $regulation = Regulation::create([
            'code' => $data['code'],
            'title' => $data['title'],
            'slug' => $this->resolveUniqueSlug($data['code'] ? "{$data['code']} {$data['title']}" : $data['title']),
            'description' => $data['description'],
            'sort_order' => $data['sort_order'],
            'is_published' => $data['is_published'],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Normativa registrada correctamente.',
            'regulation' => $regulation->fresh()->toAdminArray(),
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $regulation = Regulation::withTrashed()->findOrFail($id);
        $data = $this->validatePayload($request);

        $baseForSlug = $data['code'] ? "{$data['code']} {$data['title']}" : $data['title'];
        $slug = ($regulation->title !== $data['title'] || $regulation->code !== $data['code'])
            ? $this->resolveUniqueSlug($baseForSlug, $regulation->id)
            : $regulation->slug;

        $regulation->update([
            'code' => $data['code'],
            'title' => $data['title'],
            'slug' => $slug,
            'description' => $data['description'],
            'sort_order' => $data['sort_order'],
            'is_published' => $regulation->trashed() ? false : $data['is_published'],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Normativa actualizada correctamente.',
            'regulation' => $regulation->fresh()->toAdminArray(),
        ]);
    }

    public function uploadPdf(Request $request, Regulation $regulation, string $target): JsonResponse
    {
        $safeTarget = RegulationStorageService::assertValidTarget($target);

        $request->validate([
            'pdf' => ['required', 'file', 'mimetypes:application/pdf', 'mimes:pdf', 'max:51200'],
        ], [
            'pdf.required' => 'Selecciona un documento PDF.',
            'pdf.mimetypes' => 'Solo se admiten archivos en formato PDF válido.',
            'pdf.mimes' => 'El archivo debe tener extensión .pdf.',
            'pdf.max' => 'El documento PDF no debe superar los 50 MB.',
        ]);

        /** @var UploadedFile $file */
        $file = $request->file('pdf');
        $stored = $this->storage->storeOriginalPdf($regulation, $file, $safeTarget);

        if ($safeTarget === RegulationStorageService::TARGET_RESUMEN) {
            $regulation->update([
                'summary_pdf_vault_path' => $stored['path'],
                'summary_pdf_size_bytes' => $stored['size_bytes'],
            ]);
        } else {
            $regulation->update([
                'pdf_vault_path' => $stored['path'],
                'pdf_size_bytes' => $stored['size_bytes'],
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => $safeTarget === RegulationStorageService::TARGET_RESUMEN
                ? 'PDF de resumen guardado en la bóveda segura.'
                : 'PDF de la normativa guardado en la bóveda segura.',
            'regulation' => $regulation->fresh()->toAdminArray(),
        ]);
    }

    public function uploadPages(Request $request, Regulation $regulation, string $target): JsonResponse
    {
        $safeTarget = RegulationStorageService::assertValidTarget($target);

        $request->merge([
            'is_first_batch' => filter_var($request->input('is_first_batch', false), FILTER_VALIDATE_BOOLEAN),
            'is_final_batch' => filter_var($request->input('is_final_batch', false), FILTER_VALIDATE_BOOLEAN),
        ]);

        $request->validate([
            'total_pages' => ['required', 'integer', 'min:1', 'max:2000'],
            'is_first_batch' => ['required', 'boolean'],
            'is_final_batch' => ['required', 'boolean'],
            'pages' => ['required', 'array', 'min:1', 'max:5'],
            'pages.*.number' => ['required', 'integer', 'min:1', 'max:2000', 'distinct'],
            'pages.*.file' => ['required', 'file', 'mimetypes:image/webp', 'mimes:webp', 'max:2048'],
        ], [
            'pages.max' => 'Cada lote admite hasta 5 páginas simultáneas.',
            'pages.*.file.mimetypes' => 'Solo se admiten páginas optimizadas en formato WebP.',
        ]);

        $totalPages = (int) $request->integer('total_pages');
        $isFinalBatch = (bool) $request->boolean('is_final_batch');

        $pagesBatch = [];
        foreach ($request->input('pages', []) as $index => $pageItem) {
            $pageNumber = (int) $pageItem['number'];
            if ($pageNumber > $totalPages) {
                throw ValidationException::withMessages([
                    "pages.{$index}.number" => "El número de página ({$pageNumber}) excede el total ({$totalPages}).",
                ]);
            }

            /** @var UploadedFile $file */
            $file = $request->file("pages.{$index}.file");
            $pagesBatch[] = [
                'number' => $pageNumber,
                'file' => $file,
            ];
        }

        $storedCount = $this->storage->storePagesBatch(
            $regulation->id,
            $safeTarget,
            $pagesBatch,
            $totalPages,
            $isFinalBatch
        );

        if ($isFinalBatch) {
            if ($safeTarget === RegulationStorageService::TARGET_RESUMEN) {
                $regulation->update(['summary_total_pages' => $storedCount]);
            } else {
                $regulation->update(['total_pages' => $storedCount]);
            }
        }

        return response()->json([
            'success' => true,
            'regulation' => $regulation->fresh()->toAdminArray(),
        ]);
    }

    public function removePdf(Regulation $regulation, string $target): JsonResponse
    {
        $safeTarget = RegulationStorageService::assertValidTarget($target);
        $this->storage->removeTargetFiles($regulation, $safeTarget);

        if ($safeTarget === RegulationStorageService::TARGET_RESUMEN) {
            $regulation->update([
                'summary_pdf_vault_path' => null,
                'summary_pdf_size_bytes' => 0,
                'summary_total_pages' => 0,
            ]);
        } else {
            $regulation->update([
                'pdf_vault_path' => null,
                'pdf_size_bytes' => 0,
                'total_pages' => 0,
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => $safeTarget === RegulationStorageService::TARGET_RESUMEN
                ? 'Se quitó el PDF de resumen.'
                : 'Se quitó el PDF de la normativa.',
            'regulation' => $regulation->fresh()->toAdminArray(),
        ]);
    }

    public function previewPage(Regulation $regulation, string $target, int $page): StreamedResponse
    {
        $safeTarget = RegulationStorageService::assertValidTarget($target);
        $vaultPath = $this->storage->pageVaultPath($regulation->id, $safeTarget, $page);

        return PrivateVault::streamInline($vaultPath, "preview-{$safeTarget}-p{$page}.webp");
    }

    public function destroy(Regulation $regulation): JsonResponse
    {
        $regulation->update(['is_published' => false]);
        $regulation->delete();

        return response()->json([
            'success' => true,
            'message' => 'La normativa fue archivada y ocultada del catálogo.',
            'regulation' => $regulation->fresh()->toAdminArray(),
        ]);
    }

    public function restore(int $id): JsonResponse
    {
        $regulation = Regulation::onlyTrashed()->findOrFail($id);
        $regulation->restore();

        return response()->json([
            'success' => true,
            'message' => 'La normativa fue restaurada en borrador.',
            'regulation' => $regulation->fresh()->toAdminArray(),
        ]);
    }

    /**
     * @return array{code: ?string, title: string, description: ?string, sort_order: int, is_published: bool}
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
            'sort_order' => (int) $request->input('sort_order', 0),
            'is_published' => filter_var($request->input('is_published', false), FILTER_VALIDATE_BOOLEAN),
        ]);

        $validated = $request->validate([
            'code' => ['nullable', 'string', 'max:40'],
            'title' => ['required', 'string', 'min:2', 'max:255'],
            'description' => ['nullable', 'string', 'max:500'],
            'sort_order' => ['required', 'integer', 'min:0', 'max:99999'],
            'is_published' => ['required', 'boolean'],
        ], [
            'title.required' => 'Ingresa el título de la normativa.',
            'title.min' => 'El título debe tener al menos 2 caracteres.',
        ]);

        return [
            'code' => $validated['code'],
            'title' => (string) $validated['title'],
            'description' => $validated['description'],
            'sort_order' => (int) $validated['sort_order'],
            'is_published' => (bool) $validated['is_published'],
        ];
    }

    private function resolveUniqueSlug(string $baseText, ?int $ignoreId = null): string
    {
        $base = Str::slug($baseText);
        if ($base === '') {
            $base = 'normativa';
        }

        $candidate = $base;
        $counter = 2;

        while (
            Regulation::withTrashed()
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
