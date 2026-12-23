<?php

namespace App\Modules\Practices\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Practices\Models\Practice;
use App\Modules\Practices\Models\PracticeReview;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminPracticeReviewController extends Controller
{
    public function index(Request $request, Practice $practice): JsonResponse
    {
        $status = (string) $request->query('status', 'all');
        $rating = (int) $request->query('rating', 0);

        $baseQuery = PracticeReview::query()->where('practice_id', $practice->id);

        $counts = [
            'all' => (clone $baseQuery)->count(),
            'pending' => (clone $baseQuery)->whereNull('hidden_at')->whereNull('admin_reply')->count(),
            'replied' => (clone $baseQuery)->whereNull('hidden_at')->whereNotNull('admin_reply')->count(),
            'hidden' => (clone $baseQuery)->whereNotNull('hidden_at')->count(),
        ];

        $query = PracticeReview::query()
            ->with(['user:id,name,email', 'replier:id,name'])
            ->where('practice_id', $practice->id);

        if ($status === 'pending') {
            $query->whereNull('hidden_at')->whereNull('admin_reply');
        } elseif ($status === 'replied') {
            $query->whereNull('hidden_at')->whereNotNull('admin_reply');
        } elseif ($status === 'hidden') {
            $query->whereNotNull('hidden_at');
        }

        if ($rating >= 1 && $rating <= 5) {
            $query->where('rating', $rating);
        }

        $paginated = $query->orderByDesc('created_at')->paginate(15);

        return response()->json([
            'summary' => PracticeReview::summaryForPractice($practice->id),
            'counts' => $counts,
            'reviews' => $paginated->getCollection()
                ->map(fn (PracticeReview $review): array => $review->toAdminArray())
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

    public function reply(Request $request, PracticeReview $review): JsonResponse
    {
        $validated = $request->validate([
            'reply' => ['required', 'string', 'min:1', 'max:1500'],
        ], [
            'reply.required' => 'Escribe una respuesta antes de publicar.',
            'reply.max' => 'La respuesta no puede superar los 1.500 caracteres.',
        ]);

        $replyText = trim((string) $validated['reply']);
        if ($replyText === '') {
            return response()->json([
                'success' => false,
                'message' => 'Escribe una respuesta antes de publicar.',
            ], 422);
        }

        $review->update([
            'admin_reply' => $replyText,
            'replied_by' => $request->user()->id,
            'replied_at' => now(),
        ]);

        $review->load(['user:id,name,email', 'replier:id,name']);

        return response()->json([
            'success' => true,
            'message' => 'Respuesta publicada correctamente.',
            'review' => $review->toAdminArray(),
            'pending_reviews_count' => $this->pendingCount($review->practice_id),
        ]);
    }

    public function destroyReply(PracticeReview $review): JsonResponse
    {
        $review->update([
            'admin_reply' => null,
            'replied_by' => null,
            'replied_at' => null,
        ]);

        $review->load(['user:id,name,email', 'replier:id,name']);

        return response()->json([
            'success' => true,
            'message' => 'Respuesta eliminada.',
            'review' => $review->toAdminArray(),
            'pending_reviews_count' => $this->pendingCount($review->practice_id),
        ]);
    }

    public function toggleVisibility(Request $request, PracticeReview $review): JsonResponse
    {
        $shouldHide = $request->has('hidden')
            ? $request->boolean('hidden')
            : $review->hidden_at === null;

        $review->update([
            'hidden_at' => $shouldHide ? now() : null,
            'hidden_by' => $shouldHide ? $request->user()->id : null,
        ]);

        $review->load(['user:id,name,email', 'replier:id,name']);

        return response()->json([
            'success' => true,
            'message' => $shouldHide ? 'Reseña ocultada del catálogo.' : 'Reseña visible nuevamente.',
            'review' => $review->toAdminArray(),
            'summary' => PracticeReview::summaryForPractice($review->practice_id),
            'pending_reviews_count' => $this->pendingCount($review->practice_id),
        ]);
    }

    private function pendingCount(int $practiceId): int
    {
        return PracticeReview::query()
            ->where('practice_id', $practiceId)
            ->whereNull('hidden_at')
            ->whereNull('admin_reply')
            ->count();
    }
}
