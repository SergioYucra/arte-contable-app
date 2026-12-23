<?php

namespace App\Modules\SiatAcademico\Services;

use App\Models\User;

/**
 * Quién entra al simulador y quién entra como docente.
 *
 * Es el único lugar donde se decide: si más adelante hay docentes que no son
 * administradores, se cambia aquí.
 */
class SiatAccess
{
    public const OFF = 'nadie';

    public const STAFF = 'personal';

    public const MEMBERS = 'miembros';

    /**
     * Posición del interruptor de estreno (config/siat.php). Vacío es lo mismo que no tenerlo:
     * "miembros". Una palabra desconocida deja solo al personal.
     */
    public function mode(): string
    {
        $mode = mb_strtolower(trim((string) config('siat.acceso')));

        if ($mode === '') {
            return self::MEMBERS;
        }

        return in_array($mode, [self::OFF, self::STAFF, self::MEMBERS], true) ? $mode : self::STAFF;
    }

    public function enabled(): bool
    {
        return $this->mode() !== self::OFF;
    }

    /** El docente es el personal administrativo, igual que en el resto de la app. */
    public function isTeacher(User $user): bool
    {
        return $user->can('manage-users');
    }

    /** Puede abrir el simulador: personal administrativo, o estudiante con membresía vigente. */
    public function canEnter(User $user): bool
    {
        if (! $this->enabled()) {
            return false;
        }

        if ($this->isTeacher($user)) {
            return true;
        }

        return $this->mode() === self::MEMBERS && $user->hasActiveSubscription();
    }

    /**
     * Ve la entrada del menú y la página de presentación. Con el interruptor en "miembros"
     * la ven todos: quien no tiene membresía encuentra ahí la invitación.
     */
    public function isVisibleTo(User $user): bool
    {
        return $this->enabled() && ($this->mode() === self::MEMBERS || $this->isTeacher($user));
    }
}
