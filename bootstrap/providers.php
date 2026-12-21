<?php

use App\Modules\Calculators\CalculatorsServiceProvider;
use App\Modules\LibraryProtection\LibraryProtectionServiceProvider;
use App\Modules\Regulations\RegulationsServiceProvider;
use App\Modules\SiatAcademico\SiatAcademicoServiceProvider;
use App\Providers\AppServiceProvider;

return [
    AppServiceProvider::class,
    CalculatorsServiceProvider::class,
    LibraryProtectionServiceProvider::class,
    RegulationsServiceProvider::class,
    SiatAcademicoServiceProvider::class,
];
