<?php

namespace Tests\Feature\SiatAcademico;

use App\Models\Subscription;
use App\Models\User;
use App\Modules\SiatAcademico\Services\SiatAccess;
use Database\Seeders\CoreSecuritySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use stdClass;
use Tests\TestCase;

/**
 * Base de las pruebas del simulador SIAT Académico.
 *
 * Cada prueba abre el simulador como lo hace el navegador: pide la página, lee el estado
 * inicial que viene dentro y manda la marca de la vista en los pedidos de datos.
 */
abstract class SiatTestCase extends TestCase
{
    use RefreshDatabase;

    /** Marca de la vista abierta por la última llamada a open(). */
    protected string $view = '';

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CoreSecuritySeeder::class);
        config()->set('siat.acceso', SiatAccess::MEMBERS);
    }

    /** Estudiante con membresía vigente (o sin ella). */
    protected function student(bool $member = true): User
    {
        $user = User::factory()->create(['email_verified_at' => now()]);
        $user->assignRole('User');

        if ($member) {
            $this->subscribe($user);
        }

        return $user;
    }

    /** El administrador: en el simulador es el docente. */
    protected function teacher(string $role = 'Admin'): User
    {
        $user = User::factory()->create(['email_verified_at' => now()]);
        $user->assignRole($role);

        return $user;
    }

    protected function subscribe(User $user, int $days = 90): Subscription
    {
        return Subscription::create([
            'user_id' => $user->id,
            'book_edition_id' => null,
            'status' => Subscription::STATUS_ACTIVE,
            'starts_at' => now()->subDays(max(1, -$days) + 1),
            'expires_at' => now()->addDays($days),
        ]);
    }

    /**
     * Abre el simulador como $user, en una sesión nueva del navegador, y devuelve el estado
     * inicial que lee cuenta.js.
     *
     * @return array{vista: string, docente: bool, csrf: string, base: string, volver: string, version: int, state: stdClass}
     */
    protected function open(User $user): array
    {
        $this->flushSession();

        return $this->reopen($user);
    }

    /**
     * Vuelve a pedir la página en la misma sesión (como recargar o abrir otra pestaña).
     *
     * @return array<string, mixed>
     */
    protected function reopen(User $user): array
    {
        $response = $this->actingAs($user)->get('/siat-academico/abrir')->assertOk();
        $state = $this->initialState($response);
        $this->view = $state['vista'];

        return $state;
    }

    /** @return array<string, mixed> */
    protected function initialState(TestResponse $response): array
    {
        // Sin expresiones regulares: el avance puede pesar varios MB.
        $html = (string) $response->getContent();
        $open = '<script type="application/json" id="estado-inicial">';
        $start = strpos($html, $open);
        $this->assertNotFalse($start, 'La página no trae el estado inicial.');
        $start += strlen($open);
        $end = strpos($html, '</script>', $start);
        $this->assertNotFalse($end, 'El bloque del estado inicial no se cierra.');

        return (array) json_decode(substr($html, $start, $end - $start), false, 512, JSON_THROW_ON_ERROR);
    }

    /**
     * Un pedido de datos como los que manda cuenta.js: JSON, con la marca de la vista.
     *
     * @param  mixed  $body  Se convierte a JSON; un texto se manda tal cual.
     * @param  array<string, string>  $server  Cabeceras que reemplazan a las de siempre.
     */
    protected function api(string $method, string $path, mixed $body = null, array $server = []): TestResponse
    {
        $content = match (true) {
            $body === null => null,
            is_string($body) => $body,
            default => json_encode($body, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
        };

        return $this->call($method, '/siat-academico/api/'.$path, [], [], [], $server + [
            'HTTP_ACCEPT' => 'application/json',
            'HTTP_X_SIAT_VISTA' => $this->view,
            'CONTENT_TYPE' => 'application/json',
        ], $content);
    }

    /**
     * Un ejercicio válido del banco.
     *
     * @param  array<string, mixed>  $over
     * @return array<string, mixed>
     */
    protected function exercise(array $over = []): array
    {
        return $over + [
            'nit' => '1',
            'month' => '11',
            'title' => 'Caso de Ana',
            'summary' => 'Compras y ventas de noviembre.',
            'prior' => 0,
            'rows' => [
                $this->invoice('buy', 5, '1023456021', '328', 20470),
                $this->invoice('sell', 12, '4567890', '1', 14590),
            ],
        ];
    }

    /** @return array<string, mixed> */
    protected function invoice(string $side, int $day, string $doc, string $num, int $amount = 1000): array
    {
        return [
            'side' => $side, 'day' => $day, 'doc' => $doc, 'num' => $num,
            'name' => 'Proveedor Uno', 'desc' => 'Material de escritorio', 'amount' => $amount, 'base' => $amount,
        ];
    }

    /**
     * Un aviso válido del buzón.
     *
     * @param  array<string, mixed>  $over
     * @return array<string, mixed>
     */
    protected function notice(array $over = []): array
    {
        return $over + [
            'nit' => '1', 'type' => 'AVISO', 'subject' => 'Recordatorio de vencimiento',
            'source' => 'Gerencia Distrital La Paz', 'form' => '', 'period' => '', 'amount' => null,
            'act' => '', 'sent' => '2026-11-10T09:00', 'expires' => '', 'state' => 'No leído',
            'text' => 'Texto del aviso.', 'decision' => '', 'prompt' => '',
        ];
    }

    /**
     * Un avance válido con un contribuyente de práctica.
     *
     * @param  array<string, mixed>  $extra  Contenido libre que se agrega al perfil.
     */
    protected function progress(string $nit = '1', array $extra = []): stdClass
    {
        $period = fn (string $month): array => [
            'buy' => [],
            'sell' => [],
            'forms' => ['200' => new stdClass, '400' => new stdClass],
            'practice' => ['exercise' => ['nit' => $nit, 'month' => $month]],
        ];

        $state = new stdClass;
        $state->active = $nit;
        $state->profiles = new stdClass;
        $state->profiles->{$nit} = $extra + [
            'version' => 1,
            'month' => '11',
            'favs' => [],
            'periods' => ['10' => $period('10'), '11' => $period('11'), '12' => $period('12')],
        ];

        return $state;
    }

    /** Guarda un ejercicio y devuelve la respuesta ya decodificada. */
    protected function saveExercise(array $exercise, bool $shared = false, array $over = []): TestResponse
    {
        return $this->api('POST', 'ejercicios', $over + ['shared' => $shared, 'version' => 0, 'exercise' => $exercise]);
    }
}
