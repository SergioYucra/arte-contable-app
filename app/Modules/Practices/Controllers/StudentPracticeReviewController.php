<?php

namespace App\Modules\Practices\Controllers;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modules\Practices\Models\Practice;
use App\Modules\Practices\Models\PracticeReview;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StudentPracticeReviewController extends Controller
{
    public function index(Request $request, Practice $practice): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        if (! $practice->is_published && ! $user->hasAnyRole('SuperAdmin', 'Admin')) {
            abort(404);
        }

        $ratingFilter = (int) $request->query('rating', 0);
        $sort = (string) $request->query('sort', 'recent');

        $query = PracticeReview::query()
            ->with(['user:id,name', 'replier:id,name'])
            ->where('practice_id', $practice->id)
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

        $myReview = PracticeReview::query()
            ->with(['user:id,name', 'replier:id,name'])
            ->where('practice_id', $practice->id)
            ->where('user_id', $user->id)
            ->visible()
            ->first();

        return response()->json([
            'summary' => PracticeReview::summaryForPractice($practice->id),
            'can_review' => true,
            'my_review' => $myReview?->toStudentArray($user->id),
            'reviews' => $paginated->getCollection()
                ->map(fn (PracticeReview $review): array => $review->toStudentArray($user->id))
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

    public function upsert(Request $request, Practice $practice): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        if (! $practice->is_published && ! $user->hasAnyRole('SuperAdmin', 'Admin')) {
            abort(404);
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

        $review = PracticeReview::query()
            ->where('practice_id', $practice->id)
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
            $review = PracticeReview::create([
                'practice_id' => $practice->id,
                'user_id' => $user->id,
                'rating' => (int) $validated['rating'],
                'comment' => $cleanComment,
            ]);
        }

        $review->load(['user:id,name', 'replier:id,name']);

        return response()->json([
            'success' => true,
            'message' => 'Tu calificación fue guardada.',
            'summary' => PracticeReview::summaryForPractice($practice->id),
            'my_review' => $review->toStudentArray($user->id),
        ]);
    }

    public function destroy(Request $request, Practice $practice): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $review = PracticeReview::query()
            ->where('practice_id', $practice->id)
            ->where('user_id', $user->id)
            ->first();

        if (! $review) {
            return response()->json([
                'success' => false,
                'message' => 'No tienes una reseña publicada en esta práctica.',
            ], 404);
        }

        $review->delete();

        return response()->json([
            'success' => true,
            'message' => 'Tu reseña fue eliminada.',
            'summary' => PracticeReview::summaryForPractice($practice->id),
            'my_review' => null,
        ]);
    }
}
