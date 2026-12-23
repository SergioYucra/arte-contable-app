<?php

namespace Tests\Feature\Dreams;

use App\Models\User;
use App\Modules\Dreams\Models\Dream;
use App\Modules\Dreams\Services\DreamBoardService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class DreamModuleTest extends TestCase
{
    use RefreshDatabase;

    private User $studentA;
    private User $studentB;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(['name' => 'User']);

        $this->studentA = User::factory()->create(['name' => 'Max Apaza Luna']);
        $this->studentA->assignRole('User');

        $this->studentB = User::factory()->create(['name' => 'Ana Quispe']);
        $this->studentB->assignRole('User');
    }

    public function test_verified_student_can_create_and_update_one_dream_with_sequential_entry_number(): void
    {
        $this->actingAs($this->studentA)
            ->putJson(route('dreams.upsert'), [
                'commitment' => 'Seguir capacitándome y ganar experiencia profesional.',
                'dream' => 'Tener mi propia oficina contable.',
            ])
            ->assertOk()
            ->assertJsonPath('dream.entry_number', 1)
            ->assertJsonPath('dream.entry_code', 'Asiento N.º 0001');

        $this->actingAs($this->studentB)
            ->putJson(route('dreams.upsert'), [
                'commitment' => 'Practicar casos reales cada semana.',
                'dream' => 'Ayudar a crecer el negocio de mi familia.',
            ])
            ->assertOk()
            ->assertJsonPath('dream.entry_number', 2)
            ->assertJsonPath('dream.entry_code', 'Asiento N.º 0002');

        // Editar el propio asiento conserva el mismo número correlativo
        $this->actingAs($this->studentA)
            ->putJson(route('dreams.upsert'), [
                'commitment' => 'Estudiar normas contables todos los días.',
                'dream' => 'Abrir mi firma contable.',
            ])
            ->assertOk()
            ->assertJsonPath('dream.entry_number', 1)
            ->assertJsonPath('dream.commitment', 'Estudiar normas contables todos los días.');

        $this->assertDatabaseCount('dreams', 2);
    }

    public function test_student_can_toggle_support_and_counter_updates(): void
    {
        $dream = Dream::create([
            'user_id' => $this->studentA->id,
            'entry_number' => 1,
            'commitment' => 'Repasar asientos diarios.',
            'dream' => 'Ser docente de contabilidad.',
            'supports_count' => 0,
            'is_visible' => true,
        ]);

        // Apoyar
        $this->actingAs($this->studentB)
            ->postJson(route('dreams.toggle-support', $dream))
            ->assertOk()
            ->assertJsonPath('supported', true)
            ->assertJsonPath('supports_count', 1);

        $this->assertDatabaseHas('dreams', ['id' => $dream->id, 'supports_count' => 1]);

        // Quitar apoyo
        $this->actingAs($this->studentB)
            ->postJson(route('dreams.toggle-support', $dream))
            ->assertOk()
            ->assertJsonPath('supported', false)
            ->assertJsonPath('supports_count', 0);

        $this->assertDatabaseHas('dreams', ['id' => $dream->id, 'supports_count' => 0]);
    }

    public function test_daily_board_renders_on_welcome_and_student_dreams_index(): void
    {
        $d1 = Dream::create([
            'user_id' => $this->studentA->id,
            'entry_number' => 1,
            'commitment' => 'Estudiar todos los días.',
            'dream' => 'Tener mi propia oficina contable.',
            'supports_count' => 5,
            'is_visible' => true,
        ]);

        $d2 = Dream::create([
            'user_id' => $this->studentB->id,
            'entry_number' => 2,
            'commitment' => 'Aprender NIIF.',
            'dream' => 'Ser docente universitario.',
            'supports_count' => 3,
            'is_visible' => true,
        ]);

        app(DreamBoardService::class)->clearCache();

        $this->get('/')
            ->assertOk()
            ->assertSee('Libro Diario de Sueños')
            ->assertSee('Asiento N.º 000');

        $this->actingAs($this->studentA)
            ->get(route('dreams.index'))
            ->assertOk()
            ->assertSee('data-vue-island="StudentDreamsJournal"', false);

        $this->assertNotNull($d1->id);
        $this->assertNotNull($d2->id);
    }
}
