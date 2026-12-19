<?php

namespace Tests\Feature\SiatAcademico;

use App\Models\Subscription;
use App\Models\User;
use App\Modules\SiatAcademico\Services\SiatAccess;
use PHPUnit\Framework\Attributes\DataProvider;

/**
 * Matriz completa de acceso: cada posición del interruptor, cada tipo de cuenta y cada
 * puerta del simulador (presentación, página, archivos, lecturas y escrituras).
 *
 * Así una regla nueva que abra una puerta de más se nota aquí, aunque las pruebas de cada
 * caso sigan pasando.
 */
class AccessMatrixTest extends SiatTestCase
{
    /** Puertas del simulador, en el orden de cada fila de la matriz. */
    private const DOORS = ['presentación', 'página', 'archivo', 'lectura', 'escritura'];

    /** @return array<string, array{string, string, list<string|int>}> */
    public static function matrix(): array
    {
        $enters = ['entra', 200, 200, 200, 200];
        $toLogin = ['login', 'login', 'login', 401, 401];
        $toVerify = ['verificar', 'verificar', 'verificar', 401, 401];
        $invited = ['invitación', 'vuelve', 403, 401, 401];
        $hidden = [404, 404, 403, 401, 401];
        $off = [404, 404, 404, 404, 404];

        return [
            'miembros · visitante' => [SiatAccess::MEMBERS, 'visitante', $toLogin],
            'miembros · sin verificar' => [SiatAccess::MEMBERS, 'sin verificar', $toVerify],
            'miembros · sin membresía' => [SiatAccess::MEMBERS, 'sin membresía', $invited],
            'miembros · membresía vencida' => [SiatAccess::MEMBERS, 'vencida', $invited],
            'miembros · miembro' => [SiatAccess::MEMBERS, 'miembro', $enters],
            'miembros · Admin' => [SiatAccess::MEMBERS, 'Admin', $enters],
            'miembros · SuperAdmin' => [SiatAccess::MEMBERS, 'SuperAdmin', $enters],

            'personal · visitante' => [SiatAccess::STAFF, 'visitante', $toLogin],
            'personal · sin verificar' => [SiatAccess::STAFF, 'sin verificar', $toVerify],
            'personal · sin membresía' => [SiatAccess::STAFF, 'sin membresía', $hidden],
            'personal · membresía vencida' => [SiatAccess::STAFF, 'vencida', $hidden],
            'personal · miembro' => [SiatAccess::STAFF, 'miembro', $hidden],
            'personal · Admin' => [SiatAccess::STAFF, 'Admin', $enters],
            'personal · SuperAdmin' => [SiatAccess::STAFF, 'SuperAdmin', $enters],

            'nadie · visitante' => [SiatAccess::OFF, 'visitante', $toLogin],
            'nadie · sin verificar' => [SiatAccess::OFF, 'sin verificar', ['verificar', 'verificar', 'verificar', 404, 404]],
            'nadie · sin membresía' => [SiatAccess::OFF, 'sin membresía', $off],
            'nadie · membresía vencida' => [SiatAccess::OFF, 'vencida', $off],
            'nadie · miembro' => [SiatAccess::OFF, 'miembro', $off],
            'nadie · Admin' => [SiatAccess::OFF, 'Admin', $off],
            'nadie · SuperAdmin' => [SiatAccess::OFF, 'SuperAdmin', $off],
        ];
    }

    /** @param  list<string|int>  $expected */
    #[DataProvider('matrix')]
    public function test_each_account_gets_exactly_what_the_switch_allows(string $mode, string $account, array $expected): void
    {
        // La marca de la vista se toma con el interruptor abierto, para que las lecturas y
        // escrituras se rechacen por el acceso y no por falta de marca. La cuenta sin verificar
        // ya abrió el simulador antes de perder la verificación (ver unverified()).
        $this->view = str_repeat('0', 64);
        $user = $this->account($account);

        if ($user !== null && $user->hasVerifiedEmail()) {
            $page = $this->actingAs($user)->get('/siat-academico/abrir');

            if ($page->isOk()) {
                $this->view = $this->initialState($page)['vista'];
            }
        }

        config()->set('siat.acceso', $mode);

        if ($user !== null) {
            $this->actingAs($user);
        }

        $responses = [
            $this->get('/siat-academico'),
            $this->get('/siat-academico/abrir'),
            $this->get('/siat-academico/app.js'),
            $this->api('GET', 'sesion'),
            $this->api('PUT', 'avance', ['version' => 0, 'state' => $this->progress()]),
        ];

        foreach ($responses as $i => $response) {
            $door = self::DOORS[$i];
            $message = "{$mode} · {$account} · {$door}";

            match ($expected[$i]) {
                'login' => $response->assertRedirect(route('login')),
                'verificar' => $response->assertRedirect(route('verification.notice')),
                'vuelve' => $response->assertRedirect(route('siat.index')),
                'entra' => $response->assertOk()->assertSee('Abrir el simulador'),
                'invitación' => $response->assertOk()->assertSee('El simulador viene con la membresía.')->assertDontSee('Abrir el simulador'),
                default => $this->assertSame($expected[$i], $response->getStatusCode(), $message),
            };

            // Las puertas de datos siempre contestan en JSON, que es lo que entiende el simulador.
            if ($i >= 3 && $response->getStatusCode() >= 400) {
                $this->assertIsString($response->json('error') ?? $response->json('message'), $message);
            }
        }

        if ($expected[4] !== 200) {
            $this->assertDatabaseCount('siat_progress', 0);
        }
    }

    /** Una cuenta del tipo pedido, o null para el visitante. */
    private function account(string $kind): ?User
    {
        return match ($kind) {
            'visitante' => null,
            'sin verificar' => $this->unverified(),
            'sin membresía' => $this->student(member: false),
            'vencida' => $this->expired(),
            'miembro' => $this->student(),
            default => $this->teacher($kind),
        };
    }

    /**
     * Miembro que perdió la verificación del correo: pasa cuando cambia su correo en el perfil
     * (ProfileController), por ejemplo con el simulador abierto en otra pestaña.
     */
    private function unverified(): User
    {
        $user = $this->student();
        $this->open($user);
        $user->forceFill(['email_verified_at' => null])->save();

        return $user;
    }

    private function expired(): User
    {
        $user = $this->student(member: false);
        Subscription::create([
            'user_id' => $user->id,
            'status' => Subscription::STATUS_ACTIVE,
            'starts_at' => now()->subDays(40),
            'expires_at' => now()->subDay(),
        ]);

        return $user;
    }
}
