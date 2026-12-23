<?php

namespace App\Modules\SiatAcademico\Exceptions;

use Illuminate\Http\JsonResponse;
use RuntimeException;

/**
 * Rechazo de un pedido del simulador, con el estado HTTP y el mensaje que ve el estudiante.
 *
 * Equivale a la clase `Rechazo` del servidor original (servidor/datos.mjs). El simulador lee
 * el mensaje del campo `error`.
 */
class SiatRejection extends RuntimeException
{
    public function __construct(public readonly int $status, string $message)
    {
        parent::__construct($message);
    }

    public static function conflict(): self
    {
        return new self(409, 'La versión ha cambiado. Vuelve a cargar la lista para evitar sobrescribir cambios.');
    }

    public static function missing(): self
    {
        return new self(404, 'Registro no disponible.');
    }

    public static function sessionClosed(): self
    {
        return new self(401, 'La sesión terminó o la cuenta cambió. Vuelve a entrar desde la biblioteca.');
    }

    public function render(): JsonResponse
    {
        return response()->json(['error' => $this->getMessage()], $this->status);
    }

    /** Es una respuesta esperada, no una falla: no se escribe en el registro de errores. */
    public function report(): void {}
}
