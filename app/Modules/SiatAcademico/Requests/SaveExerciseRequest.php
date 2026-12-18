<?php

namespace App\Modules\SiatAcademico\Requests;

use App\Modules\SiatAcademico\Services\SiatRules;

/** Crear o editar un ejercicio del banco. */
class SaveExerciseRequest extends SiatJsonRequest
{
    protected function maxBytes(): int
    {
        return SiatRules::EXERCISE_BYTES;
    }
}
