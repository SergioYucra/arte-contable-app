<?php

namespace App\Modules\SiatAcademico;

use App\Modules\SiatAcademico\Console\VerifyScreensCommand;
use App\Modules\SiatAcademico\Exceptions\SiatRejection;
use App\Modules\SiatAcademico\Services\SiatScreens;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

/**
 * Módulo "SIAT Académico": el simulador de la Oficina Virtual que entregó Max.
 *
 * Las pantallas son las suyas, sin cambios (resources/siat-academico). Este módulo pone lo
 * que antes hacía su servidor en Node: quién entra, y guardar el avance, el banco de
 * ejercicios y el buzón en la base de la app.
 *
 * Va en bootstrap/providers.php para no tocar bootstrap/app.php ni routes/web.php, que
 * modifica la rama fix/revision-3.
 *
 * Análisis y lista de funciones: docs/siat-academico/
 */
class SiatAcademicoServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // Una sola instancia por pedido: la lista de archivos se arma una vez.
        $this->app->scoped(SiatScreens::class);
    }

    public function boot(): void
    {
        // Límites con nombre propio: no comparten contador con el resto de la app.
        // Al escribir, el simulador guarda como mucho unas dos veces por segundo.
        RateLimiter::for('siat-datos', fn (Request $request): Limit => Limit::perMinute(240)
            ->by('siat-datos:'.($request->user()?->id ?? $request->ip()))
            ->response(fn () => (new SiatRejection(429, 'Hay demasiados pedidos seguidos. Espera unos segundos.'))->render()));

        // Abrir el simulador pide unos 35 archivos de una vez.
        RateLimiter::for('siat-archivos', fn (Request $request): Limit => Limit::perMinute(900)
            ->by('siat-archivos:'.($request->user()?->id ?? $request->ip())));

        $this->loadRoutesFrom(__DIR__.'/Routes/web.php');

        if ($this->app->runningInConsole()) {
            $this->commands([VerifyScreensCommand::class]);
        }
    }
}
