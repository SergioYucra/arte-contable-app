<?php

use App\Modules\Practices\Controllers\AdminPracticeController;
use App\Modules\Practices\Controllers\AdminPracticeReviewController;
use App\Modules\Practices\Controllers\StudentPracticeController;
use App\Modules\Practices\Controllers\StudentPracticeReviewController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'verified'])->group(function (): void {
    Route::get('/practicas', [StudentPracticeController::class, 'index'])
        ->name('practices.index');

    Route::get('/practicas/{practice}/descargar/{target}', [StudentPracticeController::class, 'download'])
        ->whereNumber('practice')
        ->whereIn('target', ['practica', 'resolucion'])
        ->middleware('throttle:30,1,practice-downloads')
        ->name('practices.download');

    Route::get('/practicas/{practice}/resenas', [StudentPracticeReviewController::class, 'index'])
        ->whereNumber('practice')
        ->middleware('throttle:60,1,practice-reviews-read')
        ->name('practices.reviews.index');

    Route::put('/practicas/{practice}/resenas', [StudentPracticeReviewController::class, 'upsert'])
        ->whereNumber('practice')
        ->middleware('throttle:20,1,practice-reviews-write')
        ->name('practices.reviews.upsert');

    Route::delete('/practicas/{practice}/resenas', [StudentPracticeReviewController::class, 'destroy'])
        ->whereNumber('practice')
        ->middleware('throttle:20,1,practice-reviews-delete')
        ->name('practices.reviews.destroy');
});

Route::middleware(['web', 'auth', 'verified', 'permission:manage-users'])
    ->prefix('admin/practicas')
    ->name('admin.practices.')
    ->group(function (): void {
        Route::get('/', [AdminPracticeController::class, 'index'])
            ->name('index');

        Route::post('/', [AdminPracticeController::class, 'store'])
            ->middleware('throttle:30,1,admin-practices-write')
            ->name('store');

        Route::post('/{id}', [AdminPracticeController::class, 'update'])
            ->whereNumber('id')
            ->middleware('throttle:30,1,admin-practices-write')
            ->name('update');

        Route::delete('/{practice}', [AdminPracticeController::class, 'destroy'])
            ->whereNumber('practice')
            ->middleware('throttle:30,1,admin-practices-write')
            ->name('destroy');

        Route::post('/{id}/restaurar', [AdminPracticeController::class, 'restore'])
            ->whereNumber('id')
            ->middleware('throttle:30,1,admin-practices-write')
            ->name('restore');

        Route::post('/{practice}/archivos/{target}', [AdminPracticeController::class, 'uploadFile'])
            ->whereNumber('practice')
            ->whereIn('target', ['practica', 'resolucion'])
            ->middleware('throttle:30,1,admin-practices-files')
            ->name('upload-file');

        Route::delete('/{practice}/archivos/{target}', [AdminPracticeController::class, 'removeFile'])
            ->whereNumber('practice')
            ->whereIn('target', ['practica', 'resolucion'])
            ->middleware('throttle:30,1,admin-practices-files')
            ->name('remove-file');

        Route::get('/{practice}/resenas', [AdminPracticeReviewController::class, 'index'])
            ->whereNumber('practice')
            ->middleware('throttle:60,1,admin-practice-reviews-read')
            ->name('reviews.index');

        Route::put('/resenas/{review}/respuesta', [AdminPracticeReviewController::class, 'reply'])
            ->whereNumber('review')
            ->middleware('throttle:30,1,admin-practice-reviews-write')
            ->name('reviews.reply');

        Route::delete('/resenas/{review}/respuesta', [AdminPracticeReviewController::class, 'destroyReply'])
            ->whereNumber('review')
            ->middleware('throttle:30,1,admin-practice-reviews-write')
            ->name('reviews.reply.destroy');

        Route::patch('/resenas/{review}/visibilidad', [AdminPracticeReviewController::class, 'toggleVisibility'])
            ->whereNumber('review')
            ->middleware('throttle:30,1,admin-practice-reviews-write')
            ->name('reviews.visibility');
    });
