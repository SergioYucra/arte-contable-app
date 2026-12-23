<?php

namespace Tests\Feature\SiatAcademico;

use Illuminate\Testing\TestResponse;

/**
 * Buzón tributario: los casos los crea y publica el docente; los estudiantes solo los leen.
 */
class MailboxTest extends SiatTestCase
{
    /** @param array<string, mixed> $item */
    private function saveNotice(array $item, bool $shared = false, array $over = []): TestResponse
    {
        return $this->api('POST', 'buzon', $over + ['shared' => $shared, 'version' => 0, 'item' => $item]);
    }

    /**
     * Un acto con plazo (vista de cargo), a diferencia del aviso simple.
     *
     * @param  array<string, mixed>  $over
     * @return array<string, mixed>
     */
    private function act(array $over = []): array
    {
        return $over + $this->notice([
            'type' => 'VC', 'subject' => 'Vista de cargo', 'form' => '200', 'period' => 'Noviembre 2026', 'amount' => 1500,
            'act' => '2026-11-05T08:30', 'expires' => '2026-11-30T23:59', 'state' => 'Notificado',
            'decision' => 'Se determina un adeudo.', 'prompt' => '¿Qué plazo tiene para responder?',
        ]);
    }

    public function test_editing_and_publishing_the_mailbox_is_reserved_for_the_teacher(): void
    {
        $teacher = $this->teacher();
        $ana = $this->student();

        // Un estudiante no puede crear casos, ni siquiera en privado.
        $this->open($ana);
        $this->saveNotice($this->notice())
            ->assertForbidden()
            ->assertExactJson(['error' => 'Solo el docente puede publicar o modificar el buzón.']);
        $this->api('GET', 'buzon')->assertOk()->assertExactJson(['teacher' => false, 'items' => []]);

        // El docente guarda un borrador: solo lo ve él.
        $this->open($teacher);
        $draft = $this->saveNotice($this->notice())->assertOk()->json();
        $this->assertSame(['id', 'version', 'updated', 'own', 'shared', 'item'], array_keys($draft));
        $this->assertSame('', $draft['item']['act'], 'Los textos vacíos se guardan vacíos, no como nulos.');
        $this->assertNull($draft['item']['amount']);
        $this->api('GET', 'buzon')->assertOk()->assertJsonPath('teacher', true)->assertJsonCount(1, 'items');

        $this->open($ana);
        $this->api('GET', 'buzon')->assertOk()->assertJsonCount(0, 'items');

        // Lo publica: los estudiantes lo reciben, pero no es suyo.
        $this->open($teacher);
        $this->saveNotice($this->notice(), shared: true, over: ['id' => $draft['id'], 'version' => 1])
            ->assertOk()->assertJsonPath('version', 2);

        $this->open($ana);
        $inbox = $this->api('GET', 'buzon')->assertOk()->json();
        $this->assertCount(1, $inbox['items']);
        $this->assertFalse($inbox['items'][0]['own']);
        $this->assertTrue($inbox['items'][0]['shared']);
        $this->assertSame('Recordatorio de vencimiento', $inbox['items'][0]['item']['subject']);

        // Y no puede cambiarlo.
        $this->saveNotice($this->notice(['subject' => 'Cambiado']), shared: true, over: ['id' => $draft['id'], 'version' => 2])
            ->assertForbidden();
    }

    public function test_a_teacher_cannot_change_the_cases_of_another_teacher(): void
    {
        $this->open($this->teacher());
        $case = $this->saveNotice($this->notice(), shared: true)->assertOk()->json();

        $this->open($this->teacher('SuperAdmin'));
        $this->saveNotice($this->notice(['subject' => 'Ajeno']), shared: true, over: ['id' => $case['id'], 'version' => 1])
            ->assertNotFound();
        $this->api('GET', 'buzon')->assertOk()->assertJsonPath('items.0.own', false);
    }

    public function test_a_notice_and_an_act_follow_different_rules(): void
    {
        $this->open($this->teacher());

        // Aviso: sin fecha de acto ni vencimiento, y solo "No leído" o "Leído".
        $this->saveNotice($this->notice(['state' => 'Leído']))->assertOk();
        $this->saveNotice($this->notice(['act' => '2026-11-01T08:00']))->assertStatus(422);
        $this->saveNotice($this->notice(['expires' => '2026-12-01T08:00']))->assertStatus(422);
        $this->saveNotice($this->notice(['state' => 'Vencido']))->assertStatus(422);

        // Acto: con fecha de acto no posterior al envío; "Vencido" exige vencimiento.
        $this->saveNotice($this->act())->assertOk()->assertJsonPath('item.amount', 1500);
        $this->saveNotice($this->act(['act' => '']))->assertStatus(422);
        $this->saveNotice($this->act(['act' => '2026-11-11T08:00']))->assertStatus(422);
        $this->saveNotice($this->act(['expires' => '2026-11-09T08:00']))->assertStatus(422);
        $this->saveNotice($this->act(['state' => 'Vencido', 'expires' => '']))->assertStatus(422);
        $this->saveNotice($this->act(['state' => 'Vencido']))->assertOk();
    }

    public function test_it_rejects_unknown_types_states_and_dates_that_do_not_exist(): void
    {
        $this->open($this->teacher());
        $review = ['error' => 'Revisa los campos y las fechas.'];

        // El simulador pinta el tipo y el estado sin escapar: solo valen los de la lista.
        $this->saveNotice($this->notice(['type' => '<b>AVISO</b>']))->assertStatus(422)->assertExactJson($review);
        $this->saveNotice($this->notice(['state' => '<i>Leído</i>']))->assertStatus(422);
        $this->saveNotice($this->notice(['state' => 'no leído']))->assertStatus(422);

        $this->saveNotice($this->notice(['sent' => '2026-02-30T10:00']))->assertStatus(422);
        $this->saveNotice($this->notice(['sent' => '2026-11-10 09:00']))->assertStatus(422);
        $this->saveNotice($this->notice(['sent' => "2026-11-10T09:00\n"]))->assertStatus(422);
        $this->saveNotice($this->notice(['subject' => str_repeat('a', 131)]))->assertStatus(422);
        $this->saveNotice($this->notice(['nit' => '7']))->assertStatus(422);

        $this->api('GET', 'buzon')->assertJsonCount(0, 'items');
    }

    public function test_an_annex_is_a_small_table_with_matching_rows(): void
    {
        $this->open($this->teacher());
        $annex = ['title' => 'Detalle del adeudo', 'head' => ['Período', 'Importe'], 'rows' => [['Noviembre', '1.500'], ['Octubre', '']]];

        $this->saveNotice($this->act(['annex' => $annex]))->assertOk()->assertJsonPath('item.annex', $annex);

        $this->saveNotice($this->act(['annex' => ['rows' => [['Noviembre']]] + $annex]))->assertStatus(422);
        $this->saveNotice($this->act(['annex' => ['head' => ['Solo una']] + $annex]))->assertStatus(422);
        $this->saveNotice($this->act(['annex' => ['rows' => []] + $annex]))->assertStatus(422);
        $this->saveNotice($this->act(['annex' => ['rows' => [[str_repeat('c', 19), 'x']]] + $annex]))->assertStatus(422);
    }

    public function test_a_case_too_big_is_rejected_before_reading_it(): void
    {
        $this->open($this->teacher());

        $this->saveNotice($this->notice(['text' => str_repeat('x', 21_000)]))
            ->assertStatus(413)->assertExactJson(['error' => 'Reduce el tamaño del envío.']);
    }
}
