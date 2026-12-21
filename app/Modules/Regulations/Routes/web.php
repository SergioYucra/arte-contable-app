<?php

use App\Modules\Regulations\Controllers\AdminRegulationController;
use App\Modules\Regulations\Controllers\StudentRegulationController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'verified'])->group(function (): void {
    Route::get('/normativas', [StudentRegulationController::class, 'index'])
        ->name('regulations.index');

    Route::get('/normativas/{regulation}/archivos/{target}/paginas/{page}', [StudentRegulationController::class, 'streamPage'])
        ->whereNumber(['regulation', 'page'])
        ->whereIn('target', ['norma', 'resumen'])
        ->middleware('throttle:120,1,regulation-pages')
        ->name('regulations.page');

    Route::get('/normativas/{regulation}/descargar/{target}', [StudentRegulationController::class, 'downloadPdf'])
        ->whereNumber('regulation')
        ->whereIn('target', ['norma', 'resumen'])
        ->middleware('throttle:20,1,regulation-downloads')
        ->name('regulations.download');
});

Route::middleware(['web', 'auth', 'verified', 'permission:manage-users'])
    ->prefix('admin/normativas')
    ->name('admin.regulations.')
    ->group(function (): void {
        Route::get('/', [AdminRegulationController::class, 'index'])
            ->name('index');

        Route::post('/', [AdminRegulationController::class, 'store'])
            ->middleware('throttle:30,1,admin-regulations-write')
            ->name('store');

        Route::post('/{id}', [AdminRegulationController::class, 'update'])
            ->whereNumber('id')
            ->middleware('throttle:30,1,admin-regulations-write')
            ->name('update');

        Route::delete('/{regulation}', [AdminRegulationController::class, 'destroy'])
            ->whereNumber('regulation')
            ->middleware('throttle:30,1,admin-regulations-write')
            ->name('destroy');

        Route::post('/{id}/restaurar', [AdminRegulationController::class, 'restore'])
            ->whereNumber('id')
            ->middleware('throttle:30,1,admin-regulations-write')
            ->name('restore');

        Route::post('/{regulation}/archivos/{target}/pdf', [AdminRegulationController::class, 'uploadPdf'])
            ->whereNumber('regulation')
            ->whereIn('target', ['norma', 'resumen'])
            ->middleware('throttle:30,1,admin-regulations-pdf')
            ->name('upload-pdf');

        Route::post('/{regulation}/archivos/{target}/paginas', [AdminRegulationController::class, 'uploadPages'])
            ->whereNumber('regulation')
            ->whereIn('target', ['norma', 'resumen'])
            ->middleware('throttle:120,1,admin-regulations-pages')
            ->name('upload-pages');

        Route::delete('/{regulation}/archivos/{target}', [AdminRegulationController::class, 'removePdf'])
            ->whereNumber('regulation')
            ->whereIn('target', ['norma', 'resumen'])
            ->middleware('throttle:30,1,admin-regulations-pdf')
            ->name('remove-pdf');

        Route::get('/{regulation}/archivos/{target}/paginas/{page}', [AdminRegulationController::class, 'previewPage'])
            ->whereNumber(['regulation', 'page'])
            ->whereIn('target', ['norma', 'resumen'])
            ->middleware('throttle:120,1,admin-regulations-pages')
            ->name('preview-page');
    });
