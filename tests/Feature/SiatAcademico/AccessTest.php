<?php

namespace Tests\Feature\SiatAcademico;

use App\Models\Subscription;
use App\Modules\SiatAcademico\Services\SiatAccess;

/**
 * Quién entra al simulador: estudiante con membresía vigente y personal administrativo.
 * El candado vale para la página, los archivos y los datos.
 */
class AccessTest extends SiatTestCase
{
    public function test_a_visitor_is_sent_to_login_and_gets_no_data(): void
    {
        $this->get('/siat-academico')->assertRedirect(route('login'));
        $this->get('/siat-academico/abrir')->assertRedirect(route('login'));
        $this->get('/siat-academico/app.js')->assertRedirect(route('login'));
        $this->api('GET', 'sesion')->assertUnauthorized();
        $this->api('PUT', 'avance', ['version' => 0, 'state' => $this->progress()])->assertUnauthorized();
    }

    public function test_an_unverified_account_is_asked_to_verify_its_email(): void
    {
        $user = $this->student();
        $user->forceFill(['email_verified_at' => null])->save();

        $this->actingAs($user)->get('/siat-academico')->assertRedirect(route('verification.notice'));
        $this->actingAs($user)->get('/siat-academico/abrir')->assertRedirect(route('verification.notice'));
    }

    public function test_a_free_account_sees_the_invitation_and_cannot_open_the_simulator(): void
    {
        $free = $this->student(member: false);

        $this->actingAs($free)->get('/siat-academico')
            ->assertOk()
            ->assertSee('El simulador viene con la membresía.')
            ->assertSee(route('membership.index'))
            ->assertDontSee('Abrir el simulador');

        $this->actingAs($free)->get('/siat-academico/abrir')->assertRedirect(route('siat.index'));
        $this->actingAs($free)->get('/siat-academico/app.js')->assertForbidden();
        $this->actingAs($free)->get('/siat-academico/recursos/sin.png')->assertForbidden();
        $this->api('GET', 'sesion')->assertUnauthorized()->assertJsonStructure(['error']);
        $this->api('GET', 'ejercicios')->assertUnauthorized();
        $this->api('PUT', 'avance', ['version' => 0, 'state' => $this->progress()])->assertUnauthorized();

        $this->assertDatabaseCount('siat_progress', 0);
    }

    public function test_an_expired_membership_is_treated_like_a_free_account(): void
    {
        $user = $this->student(member: false);
        Subscription::create([
            'user_id' => $user->id,
            'status' => Subscription::STATUS_ACTIVE,
            'starts_at' => now()->subDays(40),
            'expires_at' => now()->subDay(),
        ]);

        $this->actingAs($user)->get('/siat-academico')->assertOk()->assertDontSee('Abrir el simulador');
        $this->actingAs($user)->get('/siat-academico/abrir')->assertRedirect(route('siat.index'));
    }

    public function test_a_member_opens_the_simulator_as_a_student(): void
    {
        $member = $this->student();

        $this->actingAs($member)->get('/siat-academico')
            ->assertOk()
            ->assertSee('Abrir el simulador')
            ->assertSee(route('siat.open'))
            ->assertDontSee('Entras como docente');

        $state = $this->open($member);

        $this->assertFalse($state['docente']);
        $this->api('GET', 'sesion')->assertOk()->assertExactJson(['activo' => true, 'teacher' => false]);
        $this->actingAs($member)->get('/siat-academico/app.js')->assertOk();
    }

    public function test_the_administrator_enters_as_the_teacher_without_a_membership(): void
    {
        foreach (['Admin', 'SuperAdmin'] as $role) {
            $teacher = $this->teacher($role);

            $this->actingAs($teacher)->get('/siat-academico')->assertOk()->assertSee('Entras como docente');
            $this->assertTrue($this->open($teacher)['docente'], $role);
            $this->api('GET', 'sesion')->assertOk()->assertExactJson(['activo' => true, 'teacher' => true]);
        }
    }

    public function test_access_is_checked_again_on_every_request(): void
    {
        $member = $this->student();
        $this->open($member);
        $this->api('GET', 'sesion')->assertOk();

        // La membresía vence con el simulador abierto: el siguiente pedido ya no pasa.
        Subscription::where('user_id', $member->id)->update(['expires_at' => now()->subMinute()]);

        $this->api('GET', 'sesion')->assertUnauthorized();
        $this->api('PUT', 'avance', ['version' => 0, 'state' => $this->progress()])->assertUnauthorized();
        $this->actingAs($member)->get('/siat-academico/app.js')->assertForbidden();
    }

    public function test_while_only_staff_can_enter_students_do_not_see_it(): void
    {
        config()->set('siat.acceso', SiatAccess::STAFF);
        $member = $this->student();
        $teacher = $this->teacher();

        $this->actingAs($member)->get('/dashboard')->assertOk()->assertDontSee(route('siat.index'));
        $this->actingAs($member)->get('/siat-academico')->assertNotFound();
        $this->actingAs($member)->get('/siat-academico/abrir')->assertNotFound();
        $this->actingAs($member)->get('/siat-academico/app.js')->assertForbidden();

        $this->actingAs($teacher)->get('/dashboard')->assertOk()->assertSee(route('siat.index'));
        $this->actingAs($teacher)->get('/siat-academico')->assertOk()
            ->assertSee('Por ahora el simulador solo lo ve el equipo administrativo');
        $this->open($teacher);
        $this->api('GET', 'sesion')->assertOk();
    }

    public function test_switched_off_it_does_not_exist_for_anyone(): void
    {
        config()->set('siat.acceso', SiatAccess::OFF);
        $teacher = $this->teacher();

        $this->actingAs($teacher)->get('/dashboard')->assertOk()->assertDontSee(route('siat.index'));
        $this->actingAs($teacher)->get('/siat-academico')->assertNotFound();
        $this->actingAs($teacher)->get('/siat-academico/abrir')->assertNotFound();
        $this->actingAs($teacher)->get('/siat-academico/app.js')->assertNotFound();
        $this->api('GET', 'sesion')->assertNotFound();
    }

    public function test_an_unknown_switch_value_falls_back_to_staff_only(): void
    {
        config()->set('siat.acceso', 'todos');

        $this->assertSame(SiatAccess::STAFF, app(SiatAccess::class)->mode());
        $this->actingAs($this->student())->get('/siat-academico')->assertNotFound();
    }

    public function test_the_menu_shows_the_simulator_to_members_and_free_accounts(): void
    {
        $this->actingAs($this->student())->get('/dashboard')->assertOk()
            ->assertSee(route('siat.index'))
            ->assertSee('SIAT Académico');
        $this->actingAs($this->student(member: false))->get('/dashboard')->assertOk()->assertSee(route('siat.index'));
    }
}
