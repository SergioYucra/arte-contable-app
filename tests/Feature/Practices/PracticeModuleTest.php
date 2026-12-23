<?php

namespace Tests\Feature\Practices;

use App\Core\Storage\PrivateVault;
use App\Models\Subscription;
use App\Models\User;
use App\Modules\Practices\Models\Practice;
use App\Modules\Practices\Models\PracticeReview;
use Database\Seeders\CoreSecuritySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;
use ZipArchive;

class PracticeModuleTest extends TestCase
{
    use RefreshDatabase;

    private User $student;

    private User $admin;

    private string $tempVault;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CoreSecuritySeeder::class);

        $this->tempVault = sys_get_temp_dir().'/arte-contable-practices-test-'.Str::uuid();
        File::ensureDirectoryExists($this->tempVault);
        config()->set('filesystems.disks.'.PrivateVault::DISK.'.root', $this->tempVault);
        Storage::forgetDisk(PrivateVault::DISK);

        $this->admin = User::factory()->create(['name' => 'Admin Contable', 'email_verified_at' => now()]);
        $this->admin->assignRole('Admin');

        $this->student = User::factory()->create(['name' => 'Laura Mamani', 'email_verified_at' => now()]);
        $this->student->assignRole('User');
    }

    protected function tearDown(): void
    {
        if (isset($this->tempVault) && File::isDirectory($this->tempVault)) {
            File::deleteDirectory($this->tempVault);
        }

        parent::tearDown();
    }

    private function validPdfBytes(): string
    {
        return "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n";
    }

    private function makeOfficeZipFile(string $filename, string $requiredEntry, bool $withMacro = false): UploadedFile
    {
        $tmpPath = sys_get_temp_dir().'/'.Str::uuid().'-'.$filename;
        $zip = new ZipArchive;
        $zip->open($tmpPath, ZipArchive::CREATE | ZipArchive::OVERWRITE);
        $zip->addFromString($requiredEntry, '<xml/>');
        if ($withMacro) {
            $zip->addFromString('xl/vbaProject.bin', 'macro-bytes');
        }
        $zip->close();

        $content = (string) file_get_contents($tmpPath);
        @unlink($tmpPath);

        return UploadedFile::fake()->createWithContent($filename, $content);
    }

    public function test_free_student_can_download_practice_pdf_word_excel_and_respects_resolution_lock(): void
    {
        $practice = Practice::create([
            'code' => 'PRAC-01',
            'title' => 'Asientos de Ajuste y Cierre',
            'slug' => 'prac-01-asientos-de-ajuste',
            'description' => 'Ejercicio práctico en Excel.',
            'practice_vault_path' => 'practices/1/practica/ejercicio.xlsx',
            'practice_ext' => 'xlsx',
            'practice_size_bytes' => 1024,
            'resolution_vault_path' => 'practices/1/resolucion/solucion.pdf',
            'resolution_ext' => 'pdf',
            'resolution_size_bytes' => 2048,
            'resolution_requires_membership' => true,
            'is_published' => true,
        ]);

        Storage::disk(PrivateVault::DISK)->put($practice->practice_vault_path, 'PK-xlsx-bytes');
        Storage::disk(PrivateVault::DISK)->put($practice->resolution_vault_path, $this->validPdfBytes());

        $this->actingAs($this->student)
            ->get(route('practices.index'))
            ->assertOk()
            ->assertSee('data-vue-island="StudentPracticesCatalog"', false);

        // La práctica siempre es descargable gratis para todos
        $resPractice = $this->actingAs($this->student)
            ->get(route('practices.download', ['practice' => $practice->id, 'target' => 'practica']));
        $resPractice->assertOk();
        $this->assertStringContainsString('prac-01-asientos-de-ajuste-y-cierre.xlsx', (string) $resPractice->headers->get('Content-Disposition'));

        // La resolución con switch activo exige membresía
        $this->actingAs($this->student)
            ->getJson(route('practices.download', ['practice' => $practice->id, 'target' => 'resolucion']))
            ->assertForbidden()
            ->assertJsonPath('code', 'membership_required');

        // Con suscripción activa sí descarga la resolución
        Subscription::create([
            'user_id' => $this->student->id,
            'status' => Subscription::STATUS_ACTIVE,
            'starts_at' => now()->subMinute(),
            'expires_at' => now()->addDays(30),
        ]);

        $resSolution = $this->actingAs($this->student->fresh())
            ->get(route('practices.download', ['practice' => $practice->id, 'target' => 'resolucion']));
        $resSolution->assertOk();
        $this->assertStringContainsString('-resolucion.pdf', (string) $resSolution->headers->get('Content-Disposition'));
    }

    public function test_admin_can_upload_pdf_word_excel_and_rejects_macros_or_invalid_files(): void
    {
        $this->actingAs($this->student)->get(route('admin.practices.index'))->assertForbidden();
        $this->actingAs($this->admin)->get(route('admin.practices.index'))->assertOk();

        $created = $this->actingAs($this->admin)
            ->postJson(route('admin.practices.store'), [
                'code' => 'PRAC-02',
                'title' => 'Conciliación Bancaria',
                'description' => 'Práctica en Word y solución en Excel.',
                'resolution_requires_membership' => false,
                'sort_order' => 1,
                'is_published' => true,
            ])
            ->assertCreated()
            ->json('practice');

        $id = (int) $created['id'];

        // Rechaza ejecutable o archivo con macros
        $this->actingAs($this->admin)
            ->postJson(route('admin.practices.upload-file', ['practice' => $id, 'target' => 'practica']), [
                'file' => UploadedFile::fake()->createWithContent('virus.exe', 'MZ'),
            ])
            ->assertStatus(422);

        $macroXlsx = $this->makeOfficeZipFile('con-macro.xlsx', 'xl/workbook.xml', true);
        $this->actingAs($this->admin)
            ->postJson(route('admin.practices.upload-file', ['practice' => $id, 'target' => 'practica']), [
                'file' => $macroXlsx,
            ])
            ->assertStatus(422);

        // Acepta Word (.docx) para práctica y Excel (.xlsx) para resolución
        $validDocx = $this->makeOfficeZipFile('enunciado.docx', 'word/document.xml');
        $this->actingAs($this->admin)
            ->postJson(route('admin.practices.upload-file', ['practice' => $id, 'target' => 'practica']), [
                'file' => $validDocx,
            ])
            ->assertOk()
            ->assertJsonPath('practice.practice_kind', 'WORD');

        $validXlsx = $this->makeOfficeZipFile('resolucion.xlsx', 'xl/workbook.xml');
        $this->actingAs($this->admin)
            ->postJson(route('admin.practices.upload-file', ['practice' => $id, 'target' => 'resolucion']), [
                'file' => $validXlsx,
            ])
            ->assertOk()
            ->assertJsonPath('practice.resolution_kind', 'EXCEL');
    }

    public function test_students_can_rate_and_comment_practices_and_admin_can_reply_and_hide(): void
    {
        $practice = Practice::create([
            'code' => 'PRAC-03',
            'title' => 'Estado de Flujo de Efectivo',
            'slug' => 'prac-03-flujo-efectivo',
            'is_published' => true,
        ]);

        // Crear calificación 5 estrellas + comentario
        $this->actingAs($this->student)
            ->putJson(route('practices.reviews.upsert', $practice->id), [
                'rating' => 5,
                'comment' => 'Excelente ejercicio práctico.',
            ])
            ->assertOk()
            ->assertJsonPath('summary.rating_avg', 5)
            ->assertJsonPath('summary.rating_count', 1)
            ->assertJsonPath('my_review.author_name', 'Laura M.');

        $review = PracticeReview::firstOrFail();

        // Admin responde
        $this->actingAs($this->admin)
            ->putJson(route('admin.practices.reviews.reply', $review->id), [
                'reply' => 'Gracias por practicar con nosotros.',
            ])
            ->assertOk()
            ->assertJsonPath('review.admin_reply', 'Gracias por practicar con nosotros.')
            ->assertJsonPath('pending_reviews_count', 0);

        // Admin oculta reseña
        $this->actingAs($this->admin)
            ->patchJson(route('admin.practices.reviews.visibility', $review->id), ['hidden' => true])
            ->assertOk()
            ->assertJsonPath('summary.rating_count', 0);

        // Estudiante puede borrar su reseña
        $this->actingAs($this->student)
            ->deleteJson(route('practices.reviews.destroy', $practice->id))
            ->assertOk();

        $this->assertDatabaseCount('practice_reviews', 0);
    }
}
