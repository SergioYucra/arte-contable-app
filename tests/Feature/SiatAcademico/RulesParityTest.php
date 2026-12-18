<?php

namespace Tests\Feature\SiatAcademico;

use App\Modules\SiatAcademico\Exceptions\SiatRejection;
use App\Modules\SiatAcademico\Services\SiatStore;
use PHPUnit\Framework\Attributes\DataProvider;

/**
 * Las validaciones en PHP responden igual que el servidor original de Max.
 *
 * `validaciones.json` guarda lo que respondió el original (servidor/datos.mjs, en Node 24) a
 * más de 200 datos válidos e inválidos. Aquí se mandan los mismos textos a la copia en PHP y
 * se compara: mismo rechazo con el mismo mensaje, o mismo dato guardado.
 *
 * Importa porque las pantallas pintan algunos campos sin escapar y confían en estas reglas.
 * Para regenerar los casos: docs/siat-academico/capturar-validaciones.mjs
 */
class RulesParityTest extends SiatTestCase
{
    private const FIXTURE = __DIR__.'/../../Fixtures/siat-academico/validaciones.json';

    /** @return iterable<string, array{0: object}> */
    public static function cases(): iterable
    {
        foreach (json_decode((string) file_get_contents(self::FIXTURE), false, 512, JSON_THROW_ON_ERROR) as $case) {
            yield $case->nombre => [$case];
        }
    }

    #[DataProvider('cases')]
    public function test_php_answers_like_the_original_server(object $case): void
    {
        $store = app(SiatStore::class);
        $user = $case->docente ? $this->teacher() : $this->student();
        $input = json_decode($case->texto);
        $this->assertSame(JSON_ERROR_NONE, json_last_error(), 'El caso no es JSON válido.');

        try {
            if ($case->clase === 'avance') {
                $saved = $store->saveProgress($user, $input);
                $actual = ['version' => $saved['version'], 'datos' => json_decode($store->readProgress($user)['state'])];
            } else {
                $saved = $store->save($user, $case->docente, $case->clase, $input);
                $actual = [
                    'version' => $saved['version'],
                    'shared' => $saved['shared'],
                    'datos' => $saved[$case->clase === SiatStore::EXERCISE ? 'exercise' : 'item'],
                ];
            }
        } catch (SiatRejection $rejection) {
            $actual = ['status' => $rejection->status, 'error' => $rejection->getMessage()];
        }

        // Se comparan como texto JSON: así cuentan también el orden de los campos y `{}` frente a `[]`.
        $this->assertSame(
            json_encode($case->esperado, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT),
            json_encode(json_decode((string) json_encode($actual)), JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT),
        );
    }

    public function test_the_fixture_covers_every_kind_of_data(): void
    {
        $kinds = [];

        foreach (self::cases() as [$case]) {
            $kinds[$case->clase][isset($case->esperado->status) ? 'rechazados' : 'aceptados'] ??= 0;
            $kinds[$case->clase][isset($case->esperado->status) ? 'rechazados' : 'aceptados']++;
        }

        foreach (['ej', 'bz', 'avance'] as $kind) {
            $this->assertGreaterThan(5, $kinds[$kind]['aceptados'] ?? 0, "Faltan casos aceptados de {$kind}.");
            $this->assertGreaterThan(20, $kinds[$kind]['rechazados'] ?? 0, "Faltan casos rechazados de {$kind}.");
        }
    }
}
