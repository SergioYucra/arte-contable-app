<?php

namespace App\Modules\SiatAcademico\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\SiatAcademico\Services\SiatAccess;
use App\Modules\SiatAcademico\Services\SiatScreens;
use Illuminate\Http\Request;
use Illuminate\View\View;
use Symfony\Component\HttpFoundation\Response;

/**
 * Las páginas del simulador: la presentación dentro de la app, el simulador a pantalla
 * completa y sus archivos.
 */
class SimulatorController extends Controller
{
    public function __construct(private readonly SiatAccess $access, private readonly SiatScreens $screens) {}

    /** Página de presentación: abre el simulador o invita a la membresía. */
    public function index(Request $request): View
    {
        $user = $request->user();
        abort_unless($this->access->isVisibleTo($user), 404);

        return view('siat-academico.index', [
            'canEnter' => $this->access->canEnter($user),
            'isTeacher' => $this->access->isTeacher($user),
            'onlyStaff' => $this->access->mode() === SiatAccess::STAFF,
        ]);
    }

    /** El simulador a pantalla completa, con el avance guardado del estudiante. */
    public function open(Request $request): Response
    {
        return response($this->screens->page($request, $request->user()), 200, [
            'Content-Type' => 'text/html; charset=utf-8',
        ]);
    }

    /** Un archivo de las pantallas (hoja de estilos, programa, imagen o fuente). */
    public function file(Request $request, string $file): Response
    {
        $found = $this->screens->file($file);
        abort_if($found === null, 404);

        $response = response()->file($found['path'], ['Content-Type' => $found['type']]);
        $response->setEtag(hash_file('sha256', $found['path']));
        $response->isNotModified($request);

        return $response;
    }
}
