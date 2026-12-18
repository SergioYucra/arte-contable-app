<?php

namespace App\Modules\SiatAcademico\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Cabeceras de seguridad del simulador, las mismas del servidor original
 * (servidor/http.mjs:56 y :66).
 *
 * La política de contenido solo deja cargar lo que sirve la propia app: nada de otros
 * sitios, ni código escrito dentro de la página. Dos diferencias con el original, a propósito:
 *   - `frame-ancestors 'none'`: el simulador se abre a pantalla completa, no dentro de un marco.
 *   - Los archivos (no la página ni los datos) se pueden revalidar con su ETag en lugar de
 *     bajarse enteros cada vez; siguen siendo privados.
 */
class SiatHeaders
{
    public const CONTENT_POLICY = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
        ."img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; object-src 'none'; worker-src 'none'; "
        ."form-action 'none'; base-uri 'none'; frame-ancestors 'none'";

    public function handle(Request $request, Closure $next, string $kind = EnsureSiatAccess::PAGE): Response
    {
        $response = $next($request);

        $response->headers->add([
            'Content-Security-Policy' => self::CONTENT_POLICY,
            'X-Content-Type-Options' => 'nosniff',
            'Referrer-Policy' => 'same-origin',
            'Cross-Origin-Resource-Policy' => 'same-origin',
            'Permissions-Policy' => 'camera=(), microphone=(), geolocation=(), payment=()',
            'Vary' => 'Cookie',
        ]);

        $revalidates = $kind === EnsureSiatAccess::FILE && $response->headers->has('ETag');
        $response->headers->set('Cache-Control', $revalidates ? 'private, no-cache' : 'private, no-store, max-age=0');

        return $response;
    }
}
