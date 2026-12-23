<?php

namespace App\Modules\Dreams;

use Illuminate\Support\ServiceProvider;

class DreamsServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        $this->loadRoutesFrom(__DIR__.'/Routes/web.php');
    }
}
