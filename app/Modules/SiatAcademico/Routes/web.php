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
|
| SiatHeaders va primero, antes de 'web': Laravel adelanta el inicio de sesión, el token CSRF
| y el límite de pedidos por su prioridad de middleware, y así sus respuestas (visitante,
| sesión vencida, 419, 429) también llevan las cabeceras de seguridad.
*/

// Presentación dentro de la app: abre el simulador o invita a la membresía.
Route::middleware(['web', 'auth', 'verified'])
    ->get('/siat-academico', [SimulatorController::class, 'index'])
    ->name('siat.index');

// El simulador a pantalla completa.
Route::middleware([SiatHeaders::class, 'web', 'auth', 'verified', EnsureSiatAccess::class.':'.EnsureSiatAccess::PAGE])
    ->get('/siat-academico/abrir', [SimulatorController::class, 'open'])
    ->name('siat.open');

// Datos que el simulador guarda y pide mientras se usa. El candado va antes de `verified` para
// que una cuenta que perdió la verificación reciba el 401 que el simulador entiende (ver EnsureSiatAccess).
Route::middleware([SiatHeaders::class, 'web', 'auth', EnsureSiatAccess::class.':'.EnsureSiatAccess::DATA, 'verified'])
    ->prefix('siat-academico/api')
    ->name('siat.api.')
    ->group(function () {
        // Lecturas: sin límite de pedidos, como las demás páginas de la app. Al abrir, el simulador
        // pide varias a la vez y contarlas eran escrituras simultáneas en la tabla de caché.
        Route::get('/sesion', [SiatDataController::class, 'session'])->name('session');
        Route::get('/ejercicios', [SiatDataController::class, 'exercises'])->name('exercises.index');
        Route::get('/ejercicios/{id}', [SiatDataController::class, 'showExercise'])->name('exercises.show');
        Route::get('/buzon', [SiatDataController::class, 'mailbox'])->name('mailbox.index');

        // Escrituras: con límite. El simulador las manda de a una (espera la respuesta antes de la siguiente).
        Route::middleware('throttle:siat-datos')->group(function () {
            Route::put('/avance', [SiatDataController::class, 'saveProgress'])->name('progress');
            Route::post('/salir', [SiatDataController::class, 'leave'])->name('leave');
            Route::post('/ejercicios', [SiatDataController::class, 'storeExercise'])->name('exercises.store');
            Route::delete('/ejercicios/{id}', [SiatDataController::class, 'destroyExercise'])->name('exercises.destroy');
            Route::post('/buzon', [SiatDataController::class, 'storeMailbox'])->name('mailbox.store');
        });
    });

// Archivos de las pantallas (estilos, programas, imágenes y fuentes): solo los de la lista cerrada.
// Sin límite de pedidos a propósito: abrir el simulador pide unos 35 archivos a la vez y cada
// conteo es una escritura en la tabla de caché; con la caché en base de datos se pisaban entre sí
// y algunos archivos fallaban. Son los mismos archivos para todos y ya exigen sesión y acceso.
Route::middleware([
    SiatHeaders::class.':'.EnsureSiatAccess::FILE, 'web', 'auth', 'verified',
    EnsureSiatAccess::class.':'.EnsureSiatAccess::FILE,
])
    ->get('/siat-academico/{file}', [SimulatorController::class, 'file'])
    ->where('file', '(?:fonts/|recursos/)?[A-Za-z0-9_.-]+')
    ->name('siat.file');
