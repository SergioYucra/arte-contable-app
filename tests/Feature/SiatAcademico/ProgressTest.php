<?php

namespace Tests\Feature\SiatAcademico;

use App\Modules\SiatAcademico\Services\SiatRules;

/**
 * El avance de cada estudiante: se guarda en su cuenta, lo recupera al volver y otra pestaña
 * con una versión vieja no pisa lo más nuevo.
 */
class ProgressTest extends SiatTestCase
{
    public function test_progress_is_saved_and_comes_back_when_the_student_returns(): void
    {
        $ana = $this->student();
        $this->open($ana);

        $this->api('PUT', 'avance', ['version' => 0, 'state' => $this->progress('1', ['nota' => 'Compra 328 registrada'])])
            ->assertOk()
            ->assertExactJson(['version' => 1]);

        // Otro día, desde otro navegador.
        $state = $this->open($ana);

        $this->assertSame(1, $state['version']);
        $this->assertSame('1', $state['state']->active);
        $this->assertSame('Compra 328 registrada', $state['state']->profiles->{'1'}->nota);
    }

    public function test_two_students_with_the_same_taxpayer_do_not_see_each_other(): void
    {
        $ana = $this->student();
        $beto = $this->student();

        $this->open($ana);
        $this->api('PUT', 'avance', ['version' => 0, 'state' => $this->progress('1', ['nota' => 'de Ana'])])->assertOk();

        $state = $this->open($beto);
        $this->assertSame(0, $state['version']);
        $this->assertEquals(new \stdClass, $state['state']->profiles);

        $this->api('PUT', 'avance', ['version' => 0, 'state' => $this->progress('1', ['nota' => 'de Beto'])])->assertOk();

        $this->assertSame('de Ana', $this->open($ana)['state']->profiles->{'1'}->nota);
        $this->assertSame('de Beto', $this->open($beto)['state']->profiles->{'1'}->nota);
    }

    public function test_an_outdated_tab_does_not_overwrite_newer_work(): void
    {
        $this->open($this->student());
        $conflict = 'La versión ha cambiado. Vuelve a cargar la lista para evitar sobrescribir cambios.';

        $this->api('PUT', 'avance', ['version' => 0, 'state' => $this->progress('1', ['nota' => 'uno'])])->assertOk();
        $this->api('PUT', 'avance', ['version' => 1, 'state' => $this->progress('1', ['nota' => 'dos'])])
            ->assertOk()->assertExactJson(['version' => 2]);

        // La otra pestaña todavía cree que va por la versión 1 (o que nunca guardó).
        $this->api('PUT', 'avance', ['version' => 1, 'state' => $this->progress('1', ['nota' => 'vieja'])])
            ->assertStatus(409)->assertExactJson(['error' => $conflict]);
        $this->api('PUT', 'avance', ['version' => 0, 'state' => $this->progress('1', ['nota' => 'vieja'])])
            ->assertStatus(409);
        $this->api('PUT', 'avance', ['version' => 7, 'state' => $this->progress('1', ['nota' => 'vieja'])])
            ->assertStatus(409);

        $this->assertSame('dos', $this->reopen(auth()->user())['state']->profiles->{'1'}->nota);
    }

    public function test_progress_is_kept_exactly_as_the_simulator_sent_it(): void
    {
        $member = $this->student();
        $this->open($member);

        // Lo que Laravel recortaría o cambiaría si se leyera con input(): espacios, textos vacíos,
        // objetos vacíos y listas vacías.
        $body = '{"version":0,"state":{"active":"1","profiles":{"1":{"version":1,"month":"11","favs":[],'
            .'"espacios":"  hola  ","vacio":"","nada":null,"objeto":{},"lista":[],"decimal":0.1,'
            .'"periods":{"10":{"buy":[],"sell":[],"forms":{"200":{},"400":{}},"practice":{"exercise":{"nit":"1","month":"10"}}},'
            .'"11":{"buy":[{"id":1,"tipo":""}],"sell":[],"forms":{"200":{"c13":100},"400":{}},"practice":{"exercise":{"nit":"1","month":"11"}}},'
            .'"12":{"buy":[],"sell":[],"forms":{"200":{},"400":{}},"practice":{"exercise":{"nit":"1","month":"12"}}}}}}}}';

        $this->api('PUT', 'avance', $body)->assertOk();

        $page = $this->actingAs($member)->get('/siat-academico/abrir')->assertOk();
        $expected = json_decode($body)->state;

        $this->assertEquals($expected, $this->initialState($page)['state']);
        $page->assertSee('"espacios":"  hola  ","vacio":"","nada":null,"objeto":{},"lista":[],"decimal":0.1', escape: false);
        $page->assertSee('"forms":{"200":{},"400":{}}', escape: false);
        $page->assertSee('"buy":[{"id":1,"tipo":""}]', escape: false);
    }

    public function test_it_rejects_progress_with_the_wrong_shape(): void
    {
        $this->open($this->student());
        $message = ['error' => 'Revisa los campos y las fechas.'];

        $bad = [
            'contribuyente activo que no existe' => fn ($s) => $s->active = '9',
            'perfil de un contribuyente que no existe' => fn ($s) => $s->profiles->{'6'} = $s->profiles->{'1'},
            'falta un mes' => function ($s) {
                unset($s->profiles->{'1'}['periods']['12']);
            },
            'formularios incompletos' => function ($s) {
                unset($s->profiles->{'1'}['periods']['11']['forms']['400']);
            },
            'ejercicio de otro contribuyente' => function ($s) {
                $s->profiles->{'1'}['periods']['11']['practice']['exercise']['nit'] = '2';
            },
        ];

        foreach ($bad as $name => $change) {
            $state = $this->progress();
            $change($state);
            $this->api('PUT', 'avance', ['version' => 0, 'state' => $state])->assertStatus(422)->assertExactJson($message);
        }

        $this->api('PUT', 'avance', ['version' => 0, 'state' => []])->assertStatus(422);
        $this->api('PUT', 'avance', 'null')->assertStatus(422);
        $this->assertDatabaseCount('siat_progress', 0);
    }

    public function test_it_rejects_what_is_not_json_or_is_too_big(): void
    {
        $this->open($this->student());
        $valid = json_encode(['version' => 0, 'state' => $this->progress()]);

        $this->api('PUT', 'avance', $valid, ['CONTENT_TYPE' => 'text/plain'])
            ->assertStatus(415)->assertExactJson(['error' => 'Formato no admitido.']);
        $this->api('PUT', 'avance', $valid, ['CONTENT_TYPE' => 'application/x-www-form-urlencoded'])->assertStatus(415);
        $this->api('PUT', 'avance', '{"version":0,')->assertStatus(400)->assertExactJson(['error' => 'Datos incompletos.']);
        $this->api('PUT', 'avance', '')->assertStatus(400);

        $big = json_encode(['version' => 0, 'state' => $this->progress('1', ['relleno' => str_repeat('a', SiatRules::PROGRESS_BYTES)])]);
        $this->api('PUT', 'avance', $big)
            ->assertStatus(413)
            ->assertExactJson(['error' => 'Tu avance llegó a 4 MiB. Revisa las copias archivadas.']);

        $this->assertDatabaseCount('siat_progress', 0);
    }

    public function test_a_large_but_allowed_progress_is_saved(): void
    {
        $member = $this->student();
        $this->open($member);
        $filler = str_repeat('á', 1_500_000); // 3 MB en UTF-8

        $this->api('PUT', 'avance', ['version' => 0, 'state' => $this->progress('1', ['relleno' => $filler])])->assertOk();

        $this->assertSame($filler, $this->open($member)['state']->profiles->{'1'}->relleno);
    }
}
