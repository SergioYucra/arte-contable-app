<?php

namespace App\Modules\SiatAcademico\Middleware;

use App\Modules\SiatAcademico\Exceptions\SiatRejection;
use App\Modules\SiatAcademico\Services\SiatAccess;
use App\Modules\SiatAcademico\Services\SiatScreens;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Candado del simulador. Se revisa en cada pedido (página, archivos y datos), como hacía el
 * servidor original con la suscripción: si la membresía vence a mitad de la práctica, el
 * siguiente pedido ya no pasa.
 *
 *   pagina  : sin acceso, vuelve a la página de presentación.
 *   archivo : sin acceso, 403.
 *   datos   : sin acceso o con la marca de la vista equivocada, 401. Con ese estado el
 *             simulador muestra su pantalla de "vuelve a entrar".
 */
class EnsureSiatAccess
{
    public const PAGE = 'pagina';

    public const FILE = 'archivo';

    public const DATA = 'datos';

    public function __construct(private readonly SiatAccess $access, private readonly SiatScreens $screens) {}

    public function handle(Request $request, Closure $next, string $kind = self::PAGE): Response
    {
        abort_unless($this->access->enabled(), 404);

        $user = $request->user();
        $allowed = $user !== null && $this->access->canEnter($user);

        if ($kind === self::DATA) {
            if (! $allowed || ! $this->screens->matchesView($request, $user)) {
                throw SiatRejection::sessionClosed();
            }

            return $next($request);
        }

        if (! $allowed) {
            abort_if($kind === self::FILE, 403);
            // Mientras el estreno es solo para el personal, para los demás el simulador no existe.
            abort_unless($user !== null && $this->access->isVisibleTo($user), 404);

            return redirect()->route('siat.index');
        }

        return $next($request);
    }
}
