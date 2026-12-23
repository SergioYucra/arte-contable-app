<?php

use App\Modules\Calculators\CalculatorsServiceProvider;
use App\Modules\Dreams\DreamsServiceProvider;
use App\Modules\LibraryProtection\LibraryProtectionServiceProvider;
use App\Modules\Practices\PracticesServiceProvider;
use App\Modules\Regulations\RegulationsServiceProvider;
use App\Modules\SiatAcademico\SiatAcademicoServiceProvider;
use App\Providers\AppServiceProvider;

return [
    AppServiceProvider::class,
    CalculatorsServiceProvider::class,
    DreamsServiceProvider::class,
    LibraryProtectionServiceProvider::class,
    PracticesServiceProvider::class,
    RegulationsServiceProvider::class,
    SiatAcademicoServiceProvider::class,
];
