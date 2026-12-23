<?php

use App\Modules\Dreams\Controllers\StudentDreamController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'verified'])->prefix('suenos')->name('dreams.')->group(function () {
    Route::get('/', [StudentDreamController::class, 'index'])->name('index');
    Route::put('/mi-asiento', [StudentDreamController::class, 'upsert'])->name('upsert');
    Route::post('/{dream}/apoyar', [StudentDreamController::class, 'toggleSupport'])->name('toggle-support');
});
