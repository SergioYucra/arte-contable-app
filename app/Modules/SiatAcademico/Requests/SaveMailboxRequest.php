<?php

namespace App\Modules\SiatAcademico\Requests;

use App\Modules\SiatAcademico\Services\SiatRules;

/** Crear o editar un caso del buzón (solo el docente). */
class SaveMailboxRequest extends SiatJsonRequest
{
    protected function maxBytes(): int
    {
        return SiatRules::MAILBOX_BYTES;
    }
}
