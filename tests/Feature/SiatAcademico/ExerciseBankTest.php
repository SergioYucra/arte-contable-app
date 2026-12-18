<?php

namespace Tests\Feature\SiatAcademico;

use Illuminate\Support\Facades\DB;
use Spatie\Activitylog\Models\Activity;

/**
 * Banco de ejercicios: los de cada estudiante son privados y solo el docente publica.
 * Traducción de las pruebas de integración del paquete de Max (tests/integracion.test.mjs).
 */
class ExerciseBankTest extends SiatTestCase
{
    public function test_accounts_with_the_same_taxpayer_keep_their_exercises_apart(): void
    {
        $ana = $this->student();
        $beto = $this->student();

        $this->open($ana);
        $saved = $this->saveExercise($this->exercise())->assertOk()->json();

        $this->assertMatchesRegularExpression('/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/', $saved['id']);
        $this->assertSame(1, $saved['version']);
        $this->assertTrue($saved['own']);
        $this->assertFalse($saved['shared']);
        $this->assertSame('Caso de Ana', $saved['exercise']['title']);

        $mine = $this->api('GET', 'ejercicios')->assertOk()->json();
        $this->assertSame(
            ['teacher' => false, 'propios' => 1, 'limite' => 50, 'pagina' => 1, 'paginas' => 1, 'total' => 1],
            array_diff_key($mine, ['items' => 1]),
        );
        $this->assertSame(
            ['nit' => '1', 'month' => '11', 'title' => 'Caso de Ana', 'count' => 2],
            $mine['items'][0]['exercise'],
        );
        $this->api('GET', 'ejercicios/'.$saved['id'])->assertOk()->assertJsonPath('exercise.rows.0.num', '328');

        // Beto, con el mismo contribuyente de práctica, no lo ve ni puede abrirlo, cambiarlo o borrarlo.
        $this->open($beto);
        $this->api('GET', 'ejercicios')->assertOk()->assertJsonPath('total', 0)->assertJsonPath('propios', 0);
        $this->api('GET', 'ejercicios?lista=docente')->assertOk()->assertJsonPath('total', 0);
        $this->api('GET', 'ejercicios/'.$saved['id'])->assertNotFound()->assertExactJson(['error' => 'Registro no disponible.']);
        $this->saveExercise($this->exercise(['title' => 'De Beto']), over: ['id' => $saved['id'], 'version' => 1])->assertNotFound();
        $this->api('DELETE', 'ejercicios/'.$saved['id'], ['version' => 1])->assertNotFound();

        $this->open($ana);
        $this->api('GET', 'ejercicios/'.$saved['id'])->assertOk()->assertJsonPath('exercise.title', 'Caso de Ana');
    }

    public function test_only_the_teacher_publishes_and_students_work_on_their_own_copy(): void
    {
        $teacher = $this->teacher();
        $ana = $this->student();

        // Un estudiante no puede publicar.
        $this->open($ana);
        $this->saveExercise($this->exercise(), shared: true)
            ->assertForbidden()
            ->assertExactJson(['error' => 'Solo el docente puede publicar o modificar el buzón.']);

        // El docente guarda un borrador: ningún estudiante lo ve.
        $this->open($teacher);
        $draft = $this->saveExercise($this->exercise(['title' => 'Caso del docente']))->assertOk()->json();
        $this->api('GET', 'ejercicios')->assertOk()->assertJsonPath('teacher', true)->assertJsonPath('limite', 200);

        $this->open($ana);
        $this->api('GET', 'ejercicios?lista=docente')->assertOk()->assertJsonPath('total', 0);
        $this->api('GET', 'ejercicios/'.$draft['id'])->assertNotFound();

        // Lo publica: ahora aparece en "Del docente".
        $this->open($teacher);
        $published = $this->saveExercise(
            $this->exercise(['title' => 'Caso del docente']), shared: true, over: ['id' => $draft['id'], 'version' => 1],
        )->assertOk()->json();
        $this->assertSame(2, $published['version']);

        $this->open($ana);
        $list = $this->api('GET', 'ejercicios?lista=docente')->assertOk()->json();
        $this->assertSame(1, $list['total']);
        $this->assertTrue($list['items'][0]['shared']);
        $this->assertFalse($list['items'][0]['own']);
        $this->api('GET', 'ejercicios')->assertJsonPath('total', 0);

        // El estudiante lo abre y lo duplica: la copia es suya y privada.
        $original = $this->api('GET', 'ejercicios/'.$draft['id'])->assertOk()->json();
        $copy = $this->saveExercise(['title' => 'Mi copia'] + $original['exercise'])->assertOk()->json();
        $this->assertNotSame($draft['id'], $copy['id']);

        // No puede cambiar ni borrar el original.
        $this->saveExercise($this->exercise(), over: ['id' => $draft['id'], 'version' => 2])->assertNotFound();
        $this->api('DELETE', 'ejercicios/'.$draft['id'], ['version' => 2])->assertNotFound();

        // El docente cambia el original; la copia del estudiante queda como estaba.
        $this->open($teacher);
        $this->saveExercise(
            $this->exercise(['title' => 'Caso del docente (corregido)']), shared: true, over: ['id' => $draft['id'], 'version' => 2],
        )->assertOk();

        $this->open($ana);
        $this->api('GET', 'ejercicios/'.$copy['id'])->assertOk()->assertJsonPath('exercise.title', 'Mi copia');
        $this->api('GET', 'ejercicios/'.$draft['id'])->assertOk()->assertJsonPath('exercise.title', 'Caso del docente (corregido)');
    }

    public function test_the_personal_limit_is_fifty_and_does_not_touch_other_students(): void
    {
        $ana = $this->student();
        $this->open($ana);

        for ($i = 1; $i <= 50; $i++) {
            $this->saveExercise($this->exercise(['title' => "Plantilla {$i}"]))->assertOk();
        }

        $this->saveExercise($this->exercise(['title' => 'Plantilla 51']))
            ->assertStatus(409)
            ->assertExactJson(['error' => 'Alcanzaste el límite de 50 registros. Edita uno existente para continuar.']);
        $this->api('GET', 'ejercicios')->assertJsonPath('propios', 50)->assertJsonPath('paginas', 5);

        $this->open($this->student());
        $this->saveExercise($this->exercise())->assertOk();
    }

    public function test_the_list_is_paged_and_searched_by_title(): void
    {
        $this->open($this->student());

        foreach (range(1, 12) as $i) {
            $this->saveExercise($this->exercise(['title' => ($i <= 3 ? 'Ferretería' : 'Panadería')." {$i}"]))->assertOk();
        }

        $first = $this->api('GET', 'ejercicios')->assertOk()->json();
        $this->assertSame([12, 2, 1, 10], [$first['total'], $first['paginas'], $first['pagina'], count($first['items'])]);
        $this->assertSame('Panadería 12', $first['items'][0]['exercise']['title'], 'Lo más nuevo va primero.');

        $second = $this->api('GET', 'ejercicios?pagina=2')->assertOk()->json();
        $this->assertSame([2, 2], [$second['pagina'], count($second['items'])]);

        // Una página que no existe muestra la última.
        $this->api('GET', 'ejercicios?pagina=99')->assertOk()->assertJsonPath('pagina', 2);

        $found = $this->api('GET', 'ejercicios?buscar=FERRETER')->assertOk()->json();
        $this->assertSame([3, 1, 12], [$found['total'], $found['paginas'], $found['propios']]);
        $this->api('GET', 'ejercicios?buscar='.rawurlencode('%'))->assertOk()->assertJsonPath('total', 0);
        $this->api('GET', 'ejercicios?buscar=nada')->assertOk()->assertJsonPath('total', 0)->assertJsonPath('paginas', 1);

        $this->api('GET', 'ejercicios?pagina=abc')->assertStatus(422);
        $this->api('GET', 'ejercicios?pagina=0')->assertStatus(422);
        $this->api('GET', 'ejercicios?buscar='.str_repeat('a', 81))->assertStatus(422);
    }

    public function test_it_rejects_invalid_days_and_repeated_invoices(): void
    {
        $this->open($this->student());
        $review = ['error' => 'Revisa los campos y las fechas.'];

        $this->saveExercise($this->exercise(['rows' => [$this->invoice('buy', 31, '111', '1')]]))
            ->assertStatus(422)->assertExactJson($review);
        $this->saveExercise($this->exercise(['month' => '12', 'rows' => [$this->invoice('buy', 31, '111', '1')]]))->assertOk();

        $this->saveExercise($this->exercise(['rows' => [
            $this->invoice('buy', 1, 'abc', '7'), $this->invoice('buy', 2, 'ABC', '007'),
        ]]))->assertStatus(422)->assertExactJson(['error' => 'Se repite una factura en el ejercicio.']);

        $this->saveExercise($this->exercise(['rows' => [$this->invoice('buy', 1, '111', '12<b>')]]))->assertStatus(422);
        $this->saveExercise($this->exercise(['rows' => [$this->invoice('buy', 1, '111', '1', 0)]]))->assertStatus(422);
        $this->saveExercise($this->exercise(['title' => '']))->assertStatus(422);
        $this->saveExercise($this->exercise(['nit' => '6']))->assertStatus(422);

        $this->api('GET', 'ejercicios')->assertJsonPath('total', 1);
    }

    public function test_editing_needs_the_version_that_was_read(): void
    {
        $this->open($this->student());
        $saved = $this->saveExercise($this->exercise())->assertOk()->json();

        $this->saveExercise($this->exercise(['title' => 'Segunda']), over: ['id' => $saved['id'], 'version' => 1])
            ->assertOk()->assertJsonPath('version', 2);

        // Otra pestaña que se quedó en la versión 1.
        $this->saveExercise($this->exercise(['title' => 'Vieja']), over: ['id' => $saved['id'], 'version' => 1])
            ->assertStatus(409);
        $this->api('DELETE', 'ejercicios/'.$saved['id'], ['version' => 1])->assertStatus(409);

        // Identificador y versión tienen que venir juntos.
        $this->saveExercise($this->exercise(), over: ['id' => $saved['id'], 'version' => 0])->assertStatus(422);
        $this->saveExercise($this->exercise(), over: ['version' => 3])->assertStatus(422);

        $this->api('GET', 'ejercicios/'.$saved['id'])->assertJsonPath('exercise.title', 'Segunda')->assertJsonPath('version', 2);
    }

    public function test_a_student_deletes_only_their_own_exercises(): void
    {
        $this->open($this->student());
        $saved = $this->saveExercise($this->exercise())->assertOk()->json();

        $this->api('DELETE', 'ejercicios/'.$saved['id'], 'null')->assertStatus(422);
        $this->api('DELETE', 'ejercicios/no-es-un-id', ['version' => 1])->assertStatus(422);
        $this->api('DELETE', 'ejercicios/'.$saved['id'], ['version' => 1])->assertOk()->assertExactJson(['ok' => true]);

        $this->api('GET', 'ejercicios/'.$saved['id'])->assertNotFound();
        $this->api('GET', 'ejercicios')->assertJsonPath('total', 0);
    }

    public function test_what_the_teacher_publishes_is_written_to_the_activity_log(): void
    {
        $this->open($this->student());
        $this->saveExercise($this->exercise())->assertOk();
        $this->assertSame(0, Activity::where('log_name', 'siat')->count(), 'Lo privado de un estudiante no se anota.');

        $teacher = $this->teacher();
        $this->open($teacher);
        $draft = $this->saveExercise($this->exercise(['title' => 'Caso del docente']))->assertOk()->json();
        $this->assertSame(0, Activity::where('log_name', 'siat')->count(), 'Un borrador tampoco.');

        $body = ['id' => $draft['id']];
        $this->saveExercise($this->exercise(['title' => 'Caso del docente']), shared: true, over: $body + ['version' => 1])->assertOk();
        $this->saveExercise($this->exercise(['title' => 'Caso corregido']), shared: true, over: $body + ['version' => 2])->assertOk();
        $this->saveExercise($this->exercise(['title' => 'Caso corregido']), shared: false, over: $body + ['version' => 3])->assertOk();

        $log = Activity::where('log_name', 'siat')->orderBy('id')->get();

        $this->assertSame([
            "SIAT Académico: ejercicio 'Caso del docente' publicado",
            "SIAT Académico: ejercicio 'Caso corregido' actualizado",
            "SIAT Académico: ejercicio 'Caso corregido' retirado",
        ], $log->pluck('description')->all());
        $this->assertTrue($log->every(fn (Activity $entry): bool => (int) $entry->causer_id === $teacher->id));
    }

    /**
     * Otra pestaña guarda justo entre la lectura y el borrado: no se borra nada, así que la
     * respuesta tiene que ser el 409 de siempre y la bitácora no puede decir "borrado".
     */
    public function test_a_delete_that_loses_against_another_tab_is_a_conflict(): void
    {
        $this->open($this->teacher());
        $saved = $this->saveExercise($this->exercise(['title' => 'Caso publicado']), shared: true)->assertOk()->json();
        $logged = Activity::where('log_name', 'siat')->count();

        $otherTab = false;
        DB::connection()->beforeExecuting(function (string $query) use (&$otherTab, $saved): void {
            if (! $otherTab && preg_match('/^delete from [`"]?siat_contents\b/i', $query) === 1) {
                $otherTab = true;
                DB::table('siat_contents')->where('id', $saved['id'])->update(['version' => 2]);
            }
        });

        $this->api('DELETE', 'ejercicios/'.$saved['id'], ['version' => 1])->assertStatus(409);

        $this->assertTrue($otherTab);
        $this->assertDatabaseHas('siat_contents', ['id' => $saved['id'], 'shared' => true]);
        $this->assertSame($logged, Activity::where('log_name', 'siat')->count(), 'No se anota un borrado que no pasó.');
    }

    /** Si la bitácora no se puede escribir, el cambio tampoco queda: así reintentar funciona. */
    public function test_what_is_published_and_its_log_entry_are_saved_together(): void
    {
        $this->open($this->teacher());
        // Sin borrar la tabla: en MySQL eso cerraría por su cuenta la transacción de la prueba.
        config()->set('activitylog.table_name', 'bitacora_que_no_existe');

        $this->saveExercise($this->exercise(['title' => 'Caso sin bitácora']), shared: true)->assertServerError();

        $this->assertDatabaseCount('siat_contents', 0);
    }
}
