<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Book;
use App\Models\BookReview;
use App\Models\ReadingState;
use App\Models\User;
use App\Modules\LibraryProtection\Models\BookPageView;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BookReviewController extends Controller
{
    public function index(Request $request, Book $book): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        if (! $book->is_published && ! $user->hasAnyRole('SuperAdmin', 'Admin')) {
            abort(404);
        }

        $ratingFilter = (int) $request->query('rating', 0);
        $sort = (string) $request->query('sort', 'recent');

        $query = BookReview::query()
            ->with(['user:id,name', 'replier:id,name'])
            ->where('book_id', $book->id)
            ->visible();

        if ($ratingFilter >= 1 && $ratingFilter <= 5) {
            $query->where('rating', $ratingFilter);
        }

        if ($sort === 'highest') {
            $query->orderByDesc('rating')->orderByDesc('created_at');
        } elseif ($sort === 'replied') {
            $query->orderByRaw('CASE WHEN admin_reply IS NOT NULL THEN 0 ELSE 1 END')
                ->orderByDesc('created_at');
        } else {
            $query->orderByDesc('created_at');
        }

        $paginated = $query->paginate(10);

        $myReview = BookReview::query()
            ->with(['user:id,name', 'replier:id,name'])
            ->where('book_id', $book->id)
            ->where('user_id', $user->id)
            ->visible()
            ->first();

        return response()->json([
            'summary' => BookReview::summaryForBook($book->id),
            'can_review' => $this->hasOpenedBook($user, $book),
            'my_review' => $myReview?->toStudentArray($user->id),
            'reviews' => $paginated->getCollection()
                ->map(fn (BookReview $review): array => $review->toStudentArray($user->id))
                ->values()
                ->all(),
            'pagination' => [
                'current_page' => $paginated->currentPage(),
                'last_page' => $paginated->lastPage(),
                'total' => $paginated->total(),
                'has_more' => $paginated->hasMorePages(),
            ],
        ]);
    }

    public function upsert(Request $request, Book $book): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        if (! $book->is_published && ! $user->hasAnyRole('SuperAdmin', 'Admin')) {
            abort(404);
        }

        if (! $this->hasOpenedBook($user, $book)) {
            return response()->json([
                'success' => false,
                'message' => 'Abre el libro para poder calificarlo.',
            ], 403);
        }

        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['nullable', 'string', 'max:1500'],
        ], [
            'rating.required' => 'Elige una calificación de 1 a 5 estrellas.',
            'rating.min' => 'La calificación mínima es 1 estrella.',
            'rating.max' => 'La calificación máxima es 5 estrellas.',
            'comment.max' => 'El comentario no puede superar los 1.500 caracteres.',
        ]);

        $comment = isset($validated['comment']) ? trim((string) $validated['comment']) : '';
        $cleanComment = $comment === '' ? null : $comment;

        $review = BookReview::query()
            ->where('book_id', $book->id)
            ->where('user_id', $user->id)
            ->first();

        if ($review && $review->hidden_at !== null) {
            return response()->json([
                'success' => false,
                'message' => 'Tu reseña fue ocultada por moderación y no se puede editar.',
            ], 403);
        }

        if ($review) {
            $review->update([
                'rating' => (int) $validated['rating'],
                'comment' => $cleanComment,
                'edited_at' => now(),
            ]);
        } else {
            $review = BookReview::create([
                'book_id' => $book->id,
                'user_id' => $user->id,
                'rating' => (int) $validated['rating'],
                'comment' => $cleanComment,
            ]);
        }

        $review->load(['user:id,name', 'replier:id,name']);

        return response()->json([
            'success' => true,
            'message' => 'Tu reseña se guardó correctamente.',
            'summary' => BookReview::summaryForBook($book->id),
            'my_review' => $review->toStudentArray($user->id),
        ]);
    }

    public function destroy(Request $request, Book $book): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $review = BookReview::query()
            ->where('book_id', $book->id)
            ->where('user_id', $user->id)
            ->first();

        if (! $review) {
            return response()->json([
                'success' => false,
                'message' => 'No tienes una reseña publicada en este libro.',
            ], 404);
        }

        $review->delete();

        return response()->json([
            'success' => true,
            'message' => 'Tu reseña fue eliminada.',
            'summary' => BookReview::summaryForBook($book->id),
            'my_review' => null,
        ]);
    }

    private function hasOpenedBook(User $user, Book $book): bool
    {
        if ($user->hasAnyRole('SuperAdmin', 'Admin')) {
            return true;
        }

        $editionIds = $book->editions()->pluck('id');
        if ($editionIds->isEmpty()) {
            return false;
        }

        if (ReadingState::where('user_id', $user->id)->whereIn('book_edition_id', $editionIds)->exists()) {
            return true;
        }

        return BookPageView::where('user_id', $user->id)->whereIn('book_edition_id', $editionIds)->exists();
    }
}
