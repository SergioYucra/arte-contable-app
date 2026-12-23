<?php

namespace App\Modules\SiatAcademico\Requests;

use App\Modules\SiatAcademico\Exceptions\SiatRejection;
use App\Modules\SiatAcademico\Services\SiatRules;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Base de los pedidos del simulador que traen datos en JSON.
 *
 * Lee el cuerpo crudo, no `input()`: Laravel recorta los textos y cambia `''` por `null`
 * antes de llegar aquí, y en el buzón un `''` tiene significado. Se decodifica con objetos
 * para no confundir `{}` con `[]`. El contenido lo revisa SiatRules, que es la copia de las
 * validaciones del servidor original; quién puede entrar lo decide EnsureSiatAccess.
 */
abstract class SiatJsonRequest extends FormRequest
{
    /** Tamaño máximo del cuerpo, en bytes (servidor/http.mjs:103-106). */
    abstract protected function maxBytes(): int;

    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [];
    }

    /** El cuerpo decodificado. Equivale a `cuerpo()` del original (servidor/http.mjs:23). */
    public function payload(): mixed
    {
        $type = strtolower(trim(explode(';', (string) $this->headers->get('Content-Type'))[0]));

        if ($type !== 'application/json') {
            throw new SiatRejection(415, 'Formato no admitido.');
        }

        $body = $this->getContent();

        if ((int) $this->headers->get('Content-Length', '0') > $this->maxBytes() || strlen($body) > $this->maxBytes()) {
            throw new SiatRejection(413, $this->maxBytes() === SiatRules::PROGRESS_BYTES
                ? 'Tu avance llegó a 4 MiB. Revisa las copias archivadas.'
                : 'Reduce el tamaño del envío.');
        }

        $data = json_decode($body);

        if (json_last_error() !== JSON_ERROR_NONE) {
            throw new SiatRejection(400, 'Datos incompletos.');
        }

        return $data;
    }
}
