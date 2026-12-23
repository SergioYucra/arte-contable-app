<?php

namespace App\Modules\Practices\Controllers;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modules\Practices\Models\Practice;
use App\Modules\Practices\Models\PracticeReview;
use App\Modules\Practices\Services\PracticeStorageService;
use Illuminate\Http\Request;
use Illuminate\View\View;
use Symfony\Component\HttpFoundation\Response;

class StudentPracticeController extends Controller
{
    public function __construct(
        private readonly PracticeStorageService $storage
    ) {}

    public function index(Request $request): View
    {
        /** @var User $user */
        $user = $request->user();
        $user->loadMissing('subscriptions');

        $hasActiveMembership = $user->hasAnyRole('SuperAdmin', 'Admin')
            || $user->hasActiveSubscription();

        $collection = Practice::query()
            ->published()
            ->orderBy('sort_order')
            ->orderBy('code')
            ->orderBy('title')
            ->get();

        $ids = $collection->pluck('id')->all();
        $summaries = PracticeReview::summariesForPractices($ids);
        $myReviews = empty($ids)
            ? collect()
            : PracticeReview::with(['user:id,name', 'replier:id,name'])
                ->where('user_id', $user->id)
                ->whereIn('practice_id', $ids)
                ->visible()
                ->get()
                ->keyBy('practice_id');

        $emptySummary = [
            'rating_avg' => 0.0,
            'rating_count' => 0,
            'breakdown' => [5 => 0, 4 => 0, 3 => 0, 2 => 0, 1 => 0],
        ];

        $practices = $collection->map(function (Practice $practice) use ($user, $summaries, $myReviews, $emptySummary): array {
            $summary = $summaries[$practice->id] ?? $emptySummary;
            $mine = $myReviews->get($practice->id)?->toStudentArray($user->id);

            return $practice->toStudentArray($summary, $mine);
        })->values()->all();

        return view('practices.index', [
            'initialPractices' => $practices,
            'hasActiveMembership' => $hasActiveMembership,
            'membershipUrl' => route('membership.index'),
        ]);
    }

    public function download(Request $request, Practice $practice, string $target): Response
    {
        /** @var User $user */
        $user = $request->user();
        $isStaff = $user->hasAnyRole('SuperAdmin', 'Admin');

        if (! $practice->is_published && ! $isStaff) {
            abort(404);
        }

        $safeTarget = PracticeStorageService::assertValidTarget($target);

        if (
            $safeTarget === PracticeStorageService::TARGET_RESOLUCION
            && $practice->resolution_requires_membership
            && ! $isStaff
            && ! $user->hasActiveSubscription()
        ) {
            return response()->json([
                'code' => 'membership_required',
                'message' => 'La descarga de esta resolución está disponible exclusivamente para miembros con suscripción activa.',
                'membership_url' => route('membership.index'),
            ], 403);
        }

        return $this->storage->downloadDocument($practice, $safeTarget);
    }
}
