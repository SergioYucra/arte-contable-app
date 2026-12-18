<?php

namespace App\Modules\SiatAcademico\Console;

use App\Modules\SiatAcademico\Services\SiatIntegrity;
use Illuminate\Console\Command;

/**
 * Revisa que las pantallas del simulador sigan siendo las que entregó Max.
 * Conviene correrlo después de recibir una versión nueva y antes de cada despliegue.
 */
class VerifyScreensCommand extends Command
{
    protected $signature = 'siat:verificar';

    protected $description = 'Comprueba que las pantallas del SIAT Académico coinciden con la entrega de Max y con los parches anotados';

    public function handle(SiatIntegrity $integrity): int
    {
        $problems = $integrity->problems();

        if ($problems === []) {
            $this->info('Las pantallas del SIAT Académico coinciden con la entrega de Max y con los parches anotados.');

            return self::SUCCESS;
        }

        $this->error('Las pantallas del SIAT Académico no coinciden:');

        foreach ($problems as $problem) {
            $this->line('  - '.$problem);
        }

        return self::FAILURE;
    }
}
