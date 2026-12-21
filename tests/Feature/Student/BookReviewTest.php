<?php

namespace Tests\Feature\Student;

use App\Models\Book;
use App\Models\BookEdition;
use App\Models\BookReview;
use App\Models\ReadingState;
use App\Models\User;
use Database\Seeders\CoreSecuritySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BookReviewTest extends TestCase
{
    use RefreshDatabase;

    private User $student;

    private User $otherStudent;

    private User $admin;

    private Book $book;

    private BookEdition $edition;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CoreSecuritySeeder::class);

        $this->admin = User::factory()->create([
            'name' => 'Administrador Editorial',
            'email_verified_at' => now(),
        ]);
        $this->admin->assignRole('Admin');

        $this->student = User::factory()->create([
            'name' => 'María González',
            'email_verified_at' => now(),
        ]);
        $this->student->assignRole('User');

        $this->otherStudent = User::factory()->create([
            'name' => 'Carlos Quispe',
            'email_verified_at' => now(),
        ]);
        $this->otherStudent->assignRole('User');

        $this->book = Book::create([
            'author_name' => 'Max Apaza Luna',
            'title' => 'El Arte de la Contabilidad',
            'slug' => 'el-arte-de-la-contabilidad',
            'is_published' => true,
        ]);

        $this->edition = BookEdition::create([
            'book_id' => $this->book->id,
            'edition_name' => 'Edición 2026',
            'total_pages' => 100,
            'sample_pages_count' => 10,
            'status' => BookEdition::STATUS_READY,
            'is_current' => true,
        ]);
    }

    private function markBookOpened(User $user): void
    {
        ReadingState::create([
            'user_id' => $user->id,
            'book_edition_id' => $this->edition->id,
            'last_page' => 1,
        ]);
    }

    public function test_student_who_has_not_opened_book_cannot_review(): void
    {
        $this->actingAs($this->student)
            ->putJson(route('library.books.reviews.upsert', $this->book->id), [
                'rating' => 5,
                'comment' => 'Excelente libro.',
            ])
            ->assertForbidden();

        $this->assertDatabaseCount('book_reviews', 0);
    }

    public function test_student_can_create_update_and_delete_their_review_without_duplicating(): void
    {
        $this->markBookOpened($this->student);

        $create = $this->actingAs($this->student)
            ->putJson(route('library.books.reviews.upsert', $this->book->id), [
                'rating' => 4,
                'comment' => 'Muy claro para estudiar.',
            ])
            ->assertOk()
            ->assertJsonPath('summary.rating_avg', 4)
            ->assertJsonPath('summary.rating_count', 1)
            ->assertJsonPath('my_review.rating', 4)
            ->assertJsonPath('my_review.author_name', 'María G.');

        $this->assertDatabaseCount('book_reviews', 1);

        // Actualizar la misma reseña no duplica fila y marca edited_at
        $this->actingAs($this->student)
            ->putJson(route('library.books.reviews.upsert', $this->book->id), [
                'rating' => 5,
                'comment' => 'Excelente, muy completo.',
            ])
            ->assertOk()
            ->assertJsonPath('summary.rating_avg', 5)
            ->assertJsonPath('summary.rating_count', 1)
            ->assertJsonPath('my_review.rating', 5);

        $this->assertDatabaseCount('book_reviews', 1);
        $this->assertNotNull(BookReview::first()->edited_at);

        // Eliminar reseña propia
        $this->actingAs($this->student)
            ->deleteJson(route('library.books.reviews.destroy', $this->book->id))
            ->assertOk()
            ->assertJsonPath('summary.rating_count', 0)
            ->assertJsonPath('my_review', null);

        $this->assertDatabaseCount('book_reviews', 0);
    }

    public function test_rating_must_be_between_one_and_five(): void
    {
        $this->markBookOpened($this->student);

        foreach ([0, 6, -1] as $invalid) {
            $this->actingAs($this->student)
                ->putJson(route('library.books.reviews.upsert', $this->book->id), [
                    'rating' => $invalid,
                ])
                ->assertStatus(422);
        }
    }

    public function test_student_cannot_delete_another_users_review_directly_and_summary_computes_correctly(): void
    {
        $this->markBookOpened($this->student);
        $this->markBookOpened($this->otherStudent);

        BookReview::create([
            'book_id' => $this->book->id,
            'user_id' => $this->otherStudent->id,
            'rating' => 5,
            'comment' => 'Recomendado.',
        ]);

        // Sin reseña propia, DELETE devuelve 404 y no borra la ajena
        $this->actingAs($this->student)
            ->deleteJson(route('library.books.reviews.destroy', $this->book->id))
            ->assertNotFound();

        $this->assertDatabaseCount('book_reviews', 1);

        $this->actingAs($this->student)
            ->putJson(route('library.books.reviews.upsert', $this->book->id), [
                'rating' => 4,
            ])
            ->assertOk()
            ->assertJsonPath('summary.rating_avg', 4.5)
            ->assertJsonPath('summary.rating_count', 2)
            ->assertJsonPath('summary.breakdown.5', 1)
            ->assertJsonPath('summary.breakdown.4', 1);
    }

    public function test_admin_can_reply_edit_reply_hide_and_student_cannot_access_admin_routes(): void
    {
        $review = BookReview::create([
            'book_id' => $this->book->id,
            'user_id' => $this->student->id,
            'rating' => 5,
            'comment' => 'Excelente material de estudio.',
        ]);

        // Estudiante no puede usar endpoints admin
        $this->actingAs($this->student)
            ->getJson(route('admin.books.reviews.index', $this->book->id))
            ->assertForbidden();

        $this->actingAs($this->student)
            ->putJson(route('admin.books.reviews.reply', $review->id), ['reply' => 'Gracias'])
            ->assertForbidden();

        // Admin lista pendientes
        $this->actingAs($this->admin)
            ->getJson(route('admin.books.reviews.index', ['book' => $this->book->id, 'status' => 'pending']))
            ->assertOk()
            ->assertJsonPath('counts.pending', 1)
            ->assertJsonPath('reviews.0.id', $review->id);

        // Admin responde
        $this->actingAs($this->admin)
            ->putJson(route('admin.books.reviews.reply', $review->id), [
                'reply' => '¡Muchas gracias por tu comentario!',
            ])
            ->assertOk()
            ->assertJsonPath('review.admin_reply', '¡Muchas gracias por tu comentario!')
            ->assertJsonPath('pending_reviews_count', 0);

        // Estudiante ve la respuesta en el listado
        $this->actingAs($this->student)
            ->getJson(route('library.books.reviews.index', $this->book->id))
            ->assertOk()
            ->assertJsonPath('reviews.0.admin_reply', '¡Muchas gracias por tu comentario!');

        // Si el estudiante edita su reseña tras la respuesta, se marca replied_before_edit
        $this->markBookOpened($this->student);
        $review->update(['replied_at' => now()->subMinute()]);

        $this->actingAs($this->student)
            ->putJson(route('library.books.reviews.upsert', $this->book->id), [
                'rating' => 4,
                'comment' => 'Editado después de la respuesta.',
            ])
            ->assertOk()
            ->assertJsonPath('my_review.replied_before_edit', true);

        // Admin oculta la reseña: deja de salir al estudiante y no suma en el resumen
        $this->actingAs($this->admin)
            ->patchJson(route('admin.books.reviews.visibility', $review->id), ['hidden' => true])
            ->assertOk()
            ->assertJsonPath('review.is_hidden', true)
            ->assertJsonPath('summary.rating_count', 0);

        $this->actingAs($this->student)
            ->getJson(route('library.books.reviews.index', $this->book->id))
            ->assertOk()
            ->assertJsonPath('summary.rating_count', 0)
            ->assertJsonCount(0, 'reviews');

        // Admin quita respuesta
        $this->actingAs($this->admin)
            ->deleteJson(route('admin.books.reviews.reply.destroy', $review->id))
            ->assertOk()
            ->assertJsonPath('review.admin_reply', null);
    }

    public function test_html_in_author_name_is_kept_as_plain_text(): void
    {
        $xssUser = User::factory()->create([
            'name' => '<script>alert(1)</script> Pérez',
            'email_verified_at' => now(),
        ]);
        $xssUser->assignRole('User');

        BookReview::create([
            'book_id' => $this->book->id,
            'user_id' => $xssUser->id,
            'rating' => 5,
            'comment' => '<b>Texto</b> normal',
        ]);

        $res = $this->actingAs($this->student)
            ->getJson(route('library.books.reviews.index', $this->book->id))
            ->assertOk();

        $this->assertSame('<script>alert(1)<… P.', $res->json('reviews.0.author_name'));
        $this->assertSame('<b>Texto</b> normal', $res->json('reviews.0.comment'));
    }
}
