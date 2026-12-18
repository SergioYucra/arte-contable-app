<?php

namespace App\Modules\SiatAcademico\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\SiatAcademico\Requests\DeleteExerciseRequest;
use App\Modules\SiatAcademico\Requests\SaveExerciseRequest;
use App\Modules\SiatAcademico\Requests\SaveMailboxRequest;
use App\Modules\SiatAcademico\Requests\SaveProgressRequest;
use App\Modules\SiatAcademico\Services\SiatAccess;
use App\Modules\SiatAcademico\Services\SiatRules;
use App\Modules\SiatAcademico\Services\SiatScreens;
use App\Modules\SiatAcademico\Services\SiatStore;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Los datos que pide el simulador mientras se usa. Son las rutas `/api/…` del servidor
 * original (servidor/http.mjs:119-133), con las mismas respuestas.
 *
 * El acceso y la marca de la vista ya los revisó EnsureSiatAccess.
 */
class SiatDataController extends Controller
{
    public function __construct(
        private readonly SiatStore $store,
        private readonly SiatAccess $access,
        private readonly SiatScreens $screens,
    ) {}

    /** El simulador pregunta cada minuto si la cuenta sigue teniendo acceso y el mismo papel. */
    public function session(Request $request): JsonResponse
    {
        return response()->json(['activo' => true, 'teacher' => $this->access->isTeacher($request->user())]);
    }

    public function saveProgress(SaveProgressRequest $request): JsonResponse
    {
        return response()->json($this->store->saveProgress($request->user(), $request->payload()));
    }

    /** Cierra la vista del simulador. La sesión de la app sigue abierta. */
    public function leave(Request $request): JsonResponse
    {
        $this->screens->closeView($request);

        return response()->json(['ok' => true]);
    }

    public function exercises(Request $request): JsonResponse
    {
        // Parámetros crudos de la dirección: los de Laravel ya vienen recortados.
        parse_str((string) $request->server->get('QUERY_STRING'), $params);

        return response()->json(
            $this->store->listExercises($request->user(), $this->access->isTeacher($request->user()), $params)
        );
    }

    public function storeExercise(SaveExerciseRequest $request): JsonResponse
    {
        return response()->json($this->store->save(
            $request->user(),
            $this->access->isTeacher($request->user()),
            SiatStore::EXERCISE,
            $request->payload(),
        ));
    }

    public function showExercise(Request $request, string $id): JsonResponse
    {
        return response()->json($this->store->showExercise($request->user(), $id));
    }

    public function destroyExercise(DeleteExerciseRequest $request, string $id): JsonResponse
    {
        return response()->json($this->store->deleteExercise(
            $request->user(),
            $this->access->isTeacher($request->user()),
            $id,
            SiatRules::prop($request->payload(), 'version'),
        ));
    }

    public function mailbox(Request $request): JsonResponse
    {
        return response()->json(
            $this->store->listMailbox($request->user(), $this->access->isTeacher($request->user()))
        );
    }

    public function storeMailbox(SaveMailboxRequest $request): JsonResponse
    {
        return response()->json($this->store->save(
            $request->user(),
            $this->access->isTeacher($request->user()),
            SiatStore::MAILBOX,
            $request->payload(),
        ));
    }
}
