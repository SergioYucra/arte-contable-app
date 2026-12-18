<?php

use App\Modules\SiatAcademico\Controllers\SiatDataController;
use App\Modules\SiatAcademico\Controllers\SimulatorController;
use App\Modules\SiatAcademico\Middleware\EnsureSiatAccess;
use App\Modules\SiatAcademico\Middleware\SiatHeaders;
use Illuminate\Support\Facades\Route;

/*
| Rutas del simulador SIAT Académico. Las carga SiatAcademicoServiceProvider (así no se
| toca bootstrap/app.php ni routes/web.php, que modifica la rama fix/revision-3).
|
| El orden importa: la página y los datos van antes que la ruta de archivos, que atrapa
| cualquier nombre suelto.
*/

// Presentación dentro de la app: abre el simulador o invita a la membresía.
Route::middleware(['web', 'auth', 'verified'])
    ->get('/siat-academico', [SimulatorController::class, 'index'])
    ->name('siat.index');

// El simulador a pantalla completa.
Route::middleware(['web', SiatHeaders::class, 'auth', 'verified', EnsureSiatAccess::class.':'.EnsureSiatAccess::PAGE])
    ->get('/siat-academico/abrir', [SimulatorController::class, 'open'])
    ->name('siat.open');

// Datos que el simulador guarda y pide mientras se usa.
Route::middleware([
    'web', SiatHeaders::class, 'auth', 'verified', EnsureSiatAccess::class.':'.EnsureSiatAccess::DATA, 'throttle:siat-datos',
])
    ->prefix('siat-academico/api')
    ->name('siat.api.')
    ->group(function () {
        Route::get('/sesion', [SiatDataController::class, 'session'])->name('session');
        Route::put('/avance', [SiatDataController::class, 'saveProgress'])->name('progress');
        Route::post('/salir', [SiatDataController::class, 'leave'])->name('leave');

        Route::get('/ejercicios', [SiatDataController::class, 'exercises'])->name('exercises.index');
        Route::post('/ejercicios', [SiatDataController::class, 'storeExercise'])->name('exercises.store');
        Route::get('/ejercicios/{id}', [SiatDataController::class, 'showExercise'])->name('exercises.show');
        Route::delete('/ejercicios/{id}', [SiatDataController::class, 'destroyExercise'])->name('exercises.destroy');

        Route::get('/buzon', [SiatDataController::class, 'mailbox'])->name('mailbox.index');
        Route::post('/buzon', [SiatDataController::class, 'storeMailbox'])->name('mailbox.store');
    });

// Archivos de las pantallas (estilos, programas, imágenes y fuentes): solo los de la lista cerrada.
Route::middleware([
    'web', SiatHeaders::class.':'.EnsureSiatAccess::FILE, 'auth', 'verified',
    EnsureSiatAccess::class.':'.EnsureSiatAccess::FILE, 'throttle:siat-archivos',
])
    ->get('/siat-academico/{file}', [SimulatorController::class, 'file'])
    ->where('file', '(?:fonts/|recursos/)?[A-Za-z0-9_.-]+')
    ->name('siat.file');
