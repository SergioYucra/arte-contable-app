<?php

namespace App\Modules\Practices\Services;

use App\Core\Storage\PrivateVault;
use App\Modules\Practices\Models\Practice;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use ZipArchive;

class PracticeStorageService
{
    public const TARGET_PRACTICA = 'practica';

    public const TARGET_RESOLUCION = 'resolucion';

    private const EXTENSION_CONTENT_TYPES = [
        'pdf' => 'application/pdf',
        'doc' => 'application/msword',
        'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'xls' => 'application/vnd.ms-excel',
        'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ];

    public static function assertValidTarget(string $target): string
    {
        if (! in_array($target, [self::TARGET_PRACTICA, self::TARGET_RESOLUCION], true)) {
            abort(404);
        }

        return $target;
    }

    /**
     * Valida estrictamente formato y firma binaria real (PDF, Word o Excel sin macros)
     * y almacena el documento en PrivateVault.
     *
     * @return array{path: string, ext: string, size_bytes: int}
     */
    public function storePracticeDocument(Practice $practice, UploadedFile $file, string $target): array
    {
        $safeTarget = self::assertValidTarget($target);
        $ext = $this->validateDocument($file);

        $subfolder = PrivateVault::validateSubfolder("practices/{$practice->id}/{$safeTarget}");
        $fileName = Str::uuid()->toString().'.'.$ext;
        $relativePath = PrivateVault::validatePath("{$subfolder}/{$fileName}");

        $oldPath = $safeTarget === self::TARGET_RESOLUCION
            ? $practice->resolution_vault_path
            : $practice->practice_vault_path;

        Storage::disk(PrivateVault::DISK)->putFileAs($subfolder, $file, $fileName);

        if (! empty($oldPath) && $oldPath !== $relativePath) {
            PrivateVault::delete($oldPath);
        }

        return [
            'path' => $relativePath,
            'ext' => $ext,
            'size_bytes' => $file->getSize() ?: 0,
        ];
    }

    public function removeDocument(Practice $practice, string $target): void
    {
        $safeTarget = self::assertValidTarget($target);
        $path = $safeTarget === self::TARGET_RESOLUCION
            ? $practice->resolution_vault_path
            : $practice->practice_vault_path;

        if (! empty($path)) {
            PrivateVault::delete($path);
        }
    }

    public function downloadDocument(Practice $practice, string $target): StreamedResponse
    {
        $safeTarget = self::assertValidTarget($target);
        $path = $safeTarget === self::TARGET_RESOLUCION
            ? $practice->resolution_vault_path
            : $practice->practice_vault_path;
        $ext = strtolower((string) ($safeTarget === self::TARGET_RESOLUCION
            ? $practice->resolution_ext
            : $practice->practice_ext));

        if (empty($path)) {
            abort(404, 'El archivo solicitado no está disponible.');
        }

        $validatedPath = PrivateVault::validatePath($path);
        $disk = Storage::disk(PrivateVault::DISK);

        if (! $disk->exists($validatedPath)) {
            abort(404, 'El archivo solicitado no se encuentra en la bóveda.');
        }

        $safeExt = array_key_exists($ext, self::EXTENSION_CONTENT_TYPES) ? $ext : 'pdf';
        $base = trim(($practice->code ? $practice->code.'-' : '').$practice->title);
        $slug = Str::slug($base) ?: "practica-{$practice->id}";
        $downloadName = $safeTarget === self::TARGET_RESOLUCION
            ? "{$slug}-resolucion.{$safeExt}"
            : "{$slug}.{$safeExt}";

        $headers = [
            'Content-Type' => self::EXTENSION_CONTENT_TYPES[$safeExt],
            'Content-Disposition' => 'attachment; filename="'.addslashes($downloadName).'"',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'no-store, no-cache, must-revalidate, private',
            'Pragma' => 'no-cache',
        ];

        return $disk->download($validatedPath, $downloadName, $headers);
    }

    private function validateDocument(UploadedFile $file): string
    {
        $clientExt = strtolower((string) preg_replace('/[^a-z0-9]/i', '', $file->getClientOriginalExtension()));
        if (! array_key_exists($clientExt, self::EXTENSION_CONTENT_TYPES)) {
            throw ValidationException::withMessages([
                'file' => 'Solo se permiten archivos PDF (.pdf), Word (.doc, .docx) o Excel (.xls, .xlsx).',
            ]);
        }

        $realPath = $file->getRealPath();
        if (! is_string($realPath) || $realPath === '' || ! is_readable($realPath)) {
            throw ValidationException::withMessages([
                'file' => 'No se pudo leer el archivo subido.',
            ]);
        }

        $header = @file_get_contents($realPath, false, null, 0, 8);
        if (! is_string($header) || strlen($header) < 4) {
            throw ValidationException::withMessages([
                'file' => 'El archivo está vacío o dañado.',
            ]);
        }

        $detectedMime = strtolower((string) ($file->getMimeType() ?: ''));

        if ($clientExt === 'pdf') {
            if ($detectedMime !== 'application/pdf' || ! str_starts_with($header, '%PDF-')) {
                throw ValidationException::withMessages([
                    'file' => 'El archivo no tiene una estructura PDF válida.',
                ]);
            }

            return 'pdf';
        }

        if ($clientExt === 'docx' || $clientExt === 'xlsx') {
            if (! str_starts_with($header, "PK\x03\x04")) {
                throw ValidationException::withMessages([
                    'file' => 'El archivo no corresponde a un documento Office válido.',
                ]);
            }

            $this->assertValidOoxmlArchive($realPath, $clientExt);

            return $clientExt;
        }

        // Formatos clásicos OLE2 (.doc / .xls)
        if ($header !== "\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1") {
            throw ValidationException::withMessages([
                'file' => 'El archivo no corresponde a un documento Word o Excel válido.',
            ]);
        }

        return $clientExt;
    }

    private function assertValidOoxmlArchive(string $realPath, string $ext): void
    {
        $zip = new ZipArchive;
        if ($zip->open($realPath) !== true) {
            throw ValidationException::withMessages([
                'file' => 'No se pudo verificar la estructura interna del documento Office.',
            ]);
        }

        try {
            $requiredEntry = $ext === 'docx' ? 'word/document.xml' : 'xl/workbook.xml';
            $hasRequired = $zip->locateName($requiredEntry) !== false;

            $hasMacros = false;
            for ($i = 0; $i < $zip->numFiles; $i++) {
                $entryName = strtolower((string) $zip->getNameIndex($i));
                if (str_ends_with($entryName, 'vbaproject.bin')) {
                    $hasMacros = true;
                    break;
                }
            }

            if (! $hasRequired || $hasMacros) {
                throw ValidationException::withMessages([
                    'file' => $hasMacros
                        ? 'Por seguridad no se admiten documentos con macros ejecutables.'
                        : 'El contenido del archivo no coincide con un documento Word/Excel válido.',
                ]);
            }
        } finally {
            $zip->close();
        }
    }
}
