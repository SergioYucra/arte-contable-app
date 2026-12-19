<?php

namespace App\Modules\SiatAcademico\Requests;

/** Borrar un ejercicio propio: solo trae la versión que se leyó. */
class DeleteExerciseRequest extends SiatJsonRequest
{
    protected function maxBytes(): int
    {
        return 1024;
    }
}
