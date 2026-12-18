<?php

namespace App\Modules\SiatAcademico\Services;

use FilesystemIterator;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;

/**
 * Comprueba que las pantallas del simulador son las que entregó Max.
 *
 * Compara cada archivo con `SHA256SUMS.txt`, que vino en su paquete. Los pocos archivos que
 * cambiamos a propósito están anotados en `PARCHES.md` y su suma, en `PARCHES.sha256`.
 * Cualquier otra diferencia es un cambio que nadie anotó.
 */
class SiatIntegrity
{
    /** Carpetas del paquete de Max que se traen a la app. */
    private const FOLDERS = ['app', 'public'];

    /**
     * Lista de diferencias, en lenguaje llano. Vacía si todo coincide.
     *
     * @return list<string>
     */
    public function problems(): array
    {
        $root = SiatScreens::root();
        $delivered = $this->sums($root.'/SHA256SUMS.txt');
        $patched = $this->sums($root.'/PARCHES.sha256');

        if ($delivered === []) {
            return ['No se encontró SHA256SUMS.txt, la lista de archivos que entregó Max.'];
        }

        $problems = [];
        $expected = [];

        foreach ($delivered as $path => $hash) {
            if (in_array(strtok($path, '/'), self::FOLDERS, true)) {
                $expected[$path] = $patched[$path] ?? $hash;
            }
        }

        foreach (array_diff_key($patched, $expected) as $path => $hash) {
            $problems[] = "PARCHES.sha256 nombra un archivo que no vino en la entrega: {$path}";
        }

        foreach ($expected as $path => $hash) {
            if (! is_file($root.'/'.$path)) {
                $problems[] = "Falta el archivo {$path}";
            } elseif (! hash_equals($hash, (string) hash_file('sha256', $root.'/'.$path))) {
                $problems[] = isset($patched[$path])
                    ? "{$path} cambió y ya no coincide con el parche anotado en PARCHES.md"
                    : "{$path} cambió respecto a lo que entregó Max y no está anotado en PARCHES.md";
            }
        }

        foreach ($this->present($root) as $path) {
            if (! isset($expected[$path])) {
                $problems[] = "Sobra el archivo {$path}: no vino en la entrega de Max";
            }
        }

        return $problems;
    }

    /**
     * Lee un archivo de sumas ("<suma>  <ruta>" por línea).
     *
     * @return array<string, string> ruta => suma
     */
    private function sums(string $file): array
    {
        $sums = [];

        foreach (is_file($file) ? file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) : [] as $line) {
            if (preg_match('/^([0-9a-f]{64})\s+\*?(\S.*)\z/', trim($line), $m) === 1) {
                $sums[$m[2]] = $m[1];
            }
        }

        return $sums;
    }

    /**
     * Archivos que hay hoy en las carpetas traídas.
     *
     * @return list<string>
     */
    private function present(string $root): array
    {
        $paths = [];

        foreach (self::FOLDERS as $folder) {
            if (! is_dir($root.'/'.$folder)) {
                continue;
            }

            $files = new RecursiveIteratorIterator(
                new RecursiveDirectoryIterator($root.'/'.$folder, FilesystemIterator::SKIP_DOTS)
            );

            foreach ($files as $file) {
                $paths[] = str_replace('\\', '/', substr($file->getPathname(), strlen($root) + 1));
            }
        }

        sort($paths);

        return $paths;
    }
}
