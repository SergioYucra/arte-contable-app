<?php

namespace App\Modules\Regulations\Services;

use App\Core\Storage\PrivateVault;
use App\Modules\Regulations\Models\Regulation;
use App\Services\BookStorageService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class RegulationStorageService
{
    public const TARGET_NORMA = 'norma';

    public const TARGET_RESUMEN = 'resumen';

    public static function assertValidTarget(string $target): string
    {
        if (! in_array($target, [self::TARGET_NORMA, self::TARGET_RESUMEN], true)) {
            abort(404);
        }

        return $target;
    }

    public static function hasValidPdfSignature(UploadedFile $file): bool
    {
        $realPath = $file->getRealPath();
        if (! is_string($realPath) || $realPath === '' || ! is_readable($realPath)) {
            return false;
        }

        $header = @file_get_contents($realPath, false, null, 0, 5);

        return is_string($header) && $header === '%PDF-';
    }

    /**
     * Guarda el archivo .pdf original en PrivateVault para descarga de miembros con membresía.
     *
     * @return array{path: string, size_bytes: int}
     */
    public function storeOriginalPdf(Regulation $regulation, UploadedFile $file, string $target): array
    {
        $safeTarget = self::assertValidTarget($target);
        $detectedMime = $file->getMimeType() ?: '';

        if ($detectedMime !== 'application/pdf' || ! self::hasValidPdfSignature($file)) {
            throw ValidationException::withMessages([
                'pdf' => 'El archivo seleccionado no es un documento PDF válido.',
            ]);
        }

        $oldPath = $safeTarget === self::TARGET_RESUMEN
            ? $regulation->summary_pdf_vault_path
            : $regulation->pdf_vault_path;

        $stored = PrivateVault::store(
            $file,
            "regulations/{$regulation->id}/{$safeTarget}",
            ['application/pdf']
        );

        if (! empty($oldPath) && $oldPath !== $stored['path']) {
            PrivateVault::delete($oldPath);
        }

        return [
            'path' => $stored['path'],
            'size_bytes' => $stored['size_bytes'],
        ];
    }

    /**
     * Guarda un lote de páginas WebP para lectura gratuita en línea.
     *
     * @param  array<int, array{number: int, file: UploadedFile}>  $pagesBatch
     */
    public function storePagesBatch(
        int $regulationId,
        string $target,
        array $pagesBatch,
        int $totalPages,
        bool $isFinalBatch
    ): int {
        $safeTarget = self::assertValidTarget($target);
        $subfolder = PrivateVault::validateSubfolder("regulations/{$regulationId}/{$safeTarget}-pages");
        $disk = Storage::disk(PrivateVault::DISK);

        foreach ($pagesBatch as $item) {
            $pageNumber = (int) $item['number'];
            /** @var UploadedFile $file */
            $file = $item['file'];

            if (($file->getMimeType() ?: '') !== 'image/webp' || ! BookStorageService::hasValidWebpSignature($file)) {
                throw ValidationException::withMessages([
                    'pages' => "La página {$pageNumber} no corresponde a una imagen optimizada WebP válida.",
                ]);
            }

            $fileName = "page-{$pageNumber}.webp";
            PrivateVault::validatePath("{$subfolder}/{$fileName}");
            $disk->putFileAs($subfolder, $file, $fileName);
        }

        if ($isFinalBatch) {
            $this->cleanupOrphanPages($subfolder, $totalPages);
        }

        return $this->countStoredPages($regulationId, $safeTarget);
    }

    public function countStoredPages(int $regulationId, string $target): int
    {
        $safeTarget = self::assertValidTarget($target);
        $subfolder = PrivateVault::validateSubfolder("regulations/{$regulationId}/{$safeTarget}-pages");
        $disk = Storage::disk(PrivateVault::DISK);

        if (! $disk->exists($subfolder)) {
            return 0;
        }

        $count = 0;
        foreach ($disk->files($subfolder) as $filePath) {
            if (preg_match('/^page-[1-9][0-9]*\.webp$/', basename($filePath))) {
                $count++;
            }
        }

        return $count;
    }

    public function pageVaultPath(int $regulationId, string $target, int $page): string
    {
        $safeTarget = self::assertValidTarget($target);
        $subfolder = PrivateVault::validateSubfolder("regulations/{$regulationId}/{$safeTarget}-pages");

        return PrivateVault::validatePath("{$subfolder}/page-{$page}.webp");
    }

    public function removeTargetFiles(Regulation $regulation, string $target): void
    {
        $safeTarget = self::assertValidTarget($target);
        $pdfPath = $safeTarget === self::TARGET_RESUMEN
            ? $regulation->summary_pdf_vault_path
            : $regulation->pdf_vault_path;

        if (! empty($pdfPath)) {
            PrivateVault::delete($pdfPath);
        }

        $pagesFolder = PrivateVault::validateSubfolder("regulations/{$regulation->id}/{$safeTarget}-pages");
        $disk = Storage::disk(PrivateVault::DISK);
        if ($disk->exists($pagesFolder)) {
            $disk->deleteDirectory($pagesFolder);
        }
    }

    public function downloadFilename(Regulation $regulation, string $target): string
    {
        $safeTarget = self::assertValidTarget($target);
        $base = trim(($regulation->code ? $regulation->code.'-' : '').$regulation->title);
        $slug = Str::slug($base) ?: "normativa-{$regulation->id}";

        return $safeTarget === self::TARGET_RESUMEN
            ? "{$slug}-resumen.pdf"
            : "{$slug}.pdf";
    }

    private function cleanupOrphanPages(string $subfolder, int $maxValidPage): void
    {
        $disk = Storage::disk(PrivateVault::DISK);
        if (! $disk->exists($subfolder)) {
            return;
        }

        foreach ($disk->files($subfolder) as $filePath) {
            if (preg_match('/^page-([1-9][0-9]*)\.webp$/', basename($filePath), $matches)) {
                if ((int) $matches[1] > $maxValidPage) {
                    $disk->delete($filePath);
                }
            }
        }
    }
}
