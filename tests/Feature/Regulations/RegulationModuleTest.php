<?php

namespace Tests\Feature\Regulations;

use App\Core\Storage\PrivateVault;
use App\Models\Subscription;
use App\Models\User;
use App\Modules\Regulations\Models\Regulation;
use Database\Seeders\CoreSecuritySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class RegulationModuleTest extends TestCase
{
    use RefreshDatabase;

    private User $student;

    private User $admin;

    private string $tempVault;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CoreSecuritySeeder::class);

        $this->tempVault = sys_get_temp_dir().'/arte-contable-regulations-test-'.Str::uuid();
        File::ensureDirectoryExists($this->tempVault);
        config()->set('filesystems.disks.'.PrivateVault::DISK.'.root', $this->tempVault);
        Storage::forgetDisk(PrivateVault::DISK);

        $this->admin = User::factory()->create(['email_verified_at' => now()]);
        $this->admin->assignRole('Admin');

        $this->student = User::factory()->create(['email_verified_at' => now()]);
        $this->student->assignRole('User');
    }

    protected function tearDown(): void
    {
        if (isset($this->tempVault) && File::isDirectory($this->tempVault)) {
            File::deleteDirectory($this->tempVault);
        }

        parent::tearDown();
    }

    private function validWebpBytes(): string
    {
        return base64_decode('UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==', true) ?: '';
    }

    private function validPdfBytes(): string
    {
        return "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n";
    }

    private function seedPublishedRegulationWithFiles(): Regulation
    {
        $reg = Regulation::create([
            'code' => 'NC 3',
            'title' => 'Estados Financieros a Moneda Constante',
            'slug' => 'nc-3-estados-financieros-a-moneda-constante',
            'description' => 'Ajuste por inflación y tenencia de bienes.',
            'pdf_vault_path' => 'regulations/1/norma/doc.pdf',
            'pdf_size_bytes' => strlen($this->validPdfBytes()),
            'total_pages' => 2,
            'summary_pdf_vault_path' => 'regulations/1/resumen/resumen.pdf',
            'summary_pdf_size_bytes' => strlen($this->validPdfBytes()),
            'summary_total_pages' => 1,
            'is_published' => true,
        ]);

        // Ajustar rutas reales al ID asignado
        $normaPdf = "regulations/{$reg->id}/norma/doc.pdf";
        $summaryPdf = "regulations/{$reg->id}/resumen/resumen.pdf";
        $reg->update([
            'pdf_vault_path' => $normaPdf,
            'summary_pdf_vault_path' => $summaryPdf,
        ]);

        $disk = Storage::disk(PrivateVault::DISK);
        $disk->put($normaPdf, $this->validPdfBytes());
        $disk->put("regulations/{$reg->id}/norma-pages/page-1.webp", $this->validWebpBytes());
        $disk->put("regulations/{$reg->id}/norma-pages/page-2.webp", $this->validWebpBytes());

        $disk->put($summaryPdf, $this->validPdfBytes());
        $disk->put("regulations/{$reg->id}/resumen-pages/page-1.webp", $this->validWebpBytes());

        return $reg->fresh();
    }

    public function test_free_student_can_browse_and_read_pages_but_cannot_download_pdfs(): void
    {
        $reg = $this->seedPublishedRegulationWithFiles();

        Regulation::create([
            'code' => 'NC 99',
            'title' => 'Borrador oculto',
            'slug' => 'nc-99-borrador',
            'is_published' => false,
        ]);

        $catalog = $this->actingAs($this->student)->get(route('regulations.index'));
        $catalog->assertOk();
        $catalog->assertSee('data-vue-island="StudentRegulationsCatalog"', false);
        $catalog->assertSee('Normativas');
        $catalog->assertViewHas('canDownload', false);
        $catalog->assertViewHas('initialRegulations', fn (array $items): bool => count($items) === 1 && $items[0]['code'] === 'NC 3');

        // Lectura gratuita de páginas WebP (norma y resumen)
        $this->actingAs($this->student)
            ->get(route('regulations.page', ['regulation' => $reg->id, 'target' => 'norma', 'page' => 1]))
            ->assertOk()
            ->assertHeader('Content-Type', 'image/webp');

        $this->actingAs($this->student)
            ->get(route('regulations.page', ['regulation' => $reg->id, 'target' => 'resumen', 'page' => 1]))
            ->assertOk()
            ->assertHeader('Content-Type', 'image/webp');

        // Descarga del PDF bloqueada sin membresía activa
        $this->actingAs($this->student)
            ->getJson(route('regulations.download', ['regulation' => $reg->id, 'target' => 'norma']))
            ->assertForbidden()
            ->assertJsonPath('code', 'membership_required');

        $this->actingAs($this->student)
            ->getJson(route('regulations.download', ['regulation' => $reg->id, 'target' => 'resumen']))
            ->assertForbidden()
            ->assertJsonPath('code', 'membership_required');
    }

    public function test_subscribed_student_can_download_both_norma_and_summary_pdfs(): void
    {
        $reg = $this->seedPublishedRegulationWithFiles();

        Subscription::create([
            'user_id' => $this->student->id,
            'status' => Subscription::STATUS_ACTIVE,
            'starts_at' => now()->subMinute(),
            'expires_at' => now()->addDays(90),
        ]);

        $normaDownload = $this->actingAs($this->student->fresh())
            ->get(route('regulations.download', ['regulation' => $reg->id, 'target' => 'norma']));

        $normaDownload->assertOk();
        $this->assertStringContainsString('attachment;', (string) $normaDownload->headers->get('Content-Disposition'));
        $this->assertStringContainsString('nc-3-estados-financieros-a-moneda-constante.pdf', (string) $normaDownload->headers->get('Content-Disposition'));

        $summaryDownload = $this->actingAs($this->student->fresh())
            ->get(route('regulations.download', ['regulation' => $reg->id, 'target' => 'resumen']));

        $summaryDownload->assertOk();
        $this->assertStringContainsString('-resumen.pdf', (string) $summaryDownload->headers->get('Content-Disposition'));
    }

    public function test_unpublished_regulation_is_hidden_from_students_even_with_subscription(): void
    {
        $reg = $this->seedPublishedRegulationWithFiles();
        $reg->update(['is_published' => false]);

        Subscription::create([
            'user_id' => $this->student->id,
            'status' => Subscription::STATUS_ACTIVE,
            'starts_at' => now()->subMinute(),
            'expires_at' => now()->addDays(90),
        ]);

        $this->actingAs($this->student)
            ->get(route('regulations.page', ['regulation' => $reg->id, 'target' => 'norma', 'page' => 1]))
            ->assertNotFound();

        $this->actingAs($this->student)
            ->get(route('regulations.download', ['regulation' => $reg->id, 'target' => 'norma']))
            ->assertNotFound();
    }

    public function test_admin_can_manage_regulations_upload_pdfs_and_spoofed_files_are_rejected(): void
    {
        // Estudiante no puede entrar al panel admin
        $this->actingAs($this->student)
            ->get(route('admin.regulations.index'))
            ->assertForbidden();

        // Admin ve el panel y el enlace en el menú lateral
        $this->actingAs($this->admin)
            ->get(route('admin.regulations.index'))
            ->assertOk()
            ->assertSee('data-vue-island="RegulationAdminManager"', false);

        // Crear normativa
        $created = $this->actingAs($this->admin)
            ->postJson(route('admin.regulations.store'), [
                'code' => 'NC 6',
                'title' => 'Tratamiento Contable de las Diferencias de Cambio',
                'description' => 'Norma sobre moneda extranjera.',
                'sort_order' => 2,
                'is_published' => false,
            ])
            ->assertCreated()
            ->json('regulation');

        $regId = (int) $created['id'];

        // Rechaza archivo falso disfrazado de .pdf
        $spoofedPdf = UploadedFile::fake()->createWithContent('falso.pdf', 'NO_ES_PDF');
        $this->actingAs($this->admin)
            ->postJson(route('admin.regulations.upload-pdf', ['regulation' => $regId, 'target' => 'norma']), [
                'pdf' => $spoofedPdf,
            ])
            ->assertStatus(422);

        // Acepta PDF real para norma y resumen + lotes WebP
        $realPdf = UploadedFile::fake()->createWithContent('nc6.pdf', $this->validPdfBytes());
        $this->actingAs($this->admin)
            ->postJson(route('admin.regulations.upload-pdf', ['regulation' => $regId, 'target' => 'norma']), [
                'pdf' => $realPdf,
            ])
            ->assertOk()
            ->assertJsonPath('regulation.has_pdf', true);

        $summaryPdf = UploadedFile::fake()->createWithContent('nc6-resumen.pdf', $this->validPdfBytes());
        $this->actingAs($this->admin)
            ->postJson(route('admin.regulations.upload-pdf', ['regulation' => $regId, 'target' => 'resumen']), [
                'pdf' => $summaryPdf,
            ])
            ->assertOk()
            ->assertJsonPath('regulation.has_summary_pdf', true);

        $webpPage = UploadedFile::fake()->createWithContent('page-1.webp', $this->validWebpBytes());
        $this->actingAs($this->admin)
            ->postJson(route('admin.regulations.upload-pages', ['regulation' => $regId, 'target' => 'norma']), [
                'total_pages' => 1,
                'is_first_batch' => true,
                'is_final_batch' => true,
                'pages' => [
                    ['number' => 1, 'file' => $webpPage],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('regulation.total_pages', 1);

        // Archivar y restaurar
        $this->actingAs($this->admin)
            ->deleteJson(route('admin.regulations.destroy', $regId))
            ->assertOk()
            ->assertJsonPath('regulation.is_archived', true);

        $this->actingAs($this->admin)
            ->postJson(route('admin.regulations.restore', $regId))
            ->assertOk()
            ->assertJsonPath('regulation.is_archived', false);
    }
}
