<?php

namespace App\Modules\SiatAcademico\Requests;

use App\Modules\SiatAcademico\Services\SiatRules;

/** Guardar el avance del estudiante (hasta 4 MiB). */
class SaveProgressRequest extends SiatJsonRequest
{
    protected function maxBytes(): int
    {
        return SiatRules::PROGRESS_BYTES;
    }
}
