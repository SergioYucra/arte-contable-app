<?php

namespace App\Modules\Dreams\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Dreams\Models\Dream;
use App\Modules\Dreams\Models\DreamSupport;
use App\Modules\Dreams\Services\DreamBoardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\View\View;

class StudentDreamController extends Controller
{
    public function index(Request $request, DreamBoardService $boardService): View|JsonResponse
    {
        $user = $request->user();
        $search = trim((string) $request->query('search', ''));
        $sort = (string) $request->query('sort', 'recent');

        $query = Dream::query()
            ->visible()
            ->with('user:id,name');

        if ($search !== '') {
            $numeric = ltrim(preg_replace('/\D+/', '', $search) ?? '', '0');
            $query->where(function ($q) use ($search, $numeric) {
                $q->where('commitment', 'like', "%{$search}%")
                    ->orWhere('dream', 'like', "%{$search}%")
                    ->orWhereHas('user', fn ($uq) => $uq->where('name', 'like', "%{$search}%"));

                if ($numeric !== '') {
                    $q->orWhere('entry_number', (int) $numeric);
                }
            });
        }

        if ($sort === 'top') {
            $query->orderByDesc('supports_count')->orderByDesc('id');
        } else {
            $query->orderByDesc('id');
        }

        $paginator = $query->paginate(12)->withQueryString();
        $dreamIds = $paginator->getCollection()->pluck('id')->all();

        $supportedIds = ! empty($dreamIds)
            ? DreamSupport::query()
                ->where('user_id', $user->id)
                ->whereIn('dream_id', $dreamIds)
                ->pluck('dream_id')
                ->all()
            : [];

        $dreams = $paginator->getCollection()
            ->map(fn (Dream $dream) => $dream->toCardArray($user->id, $supportedIds))
            ->values()
            ->all();

        $pagination = [
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'total' => $paginator->total(),
        ];

        $myDreamModel = Dream::query()
            ->with('user:id,name')
            ->where('user_id', $user->id)
            ->first();

        $myDream = $myDreamModel ? $myDreamModel->toCardArray($user->id) : null;

        if ($request->expectsJson()) {
            return response()->json([
                'dreams' => $dreams,
                'pagination' => $pagination,
                'my_dream' => $myDream,
            ]);
        }

        return view('dreams.index', [
            'dailyBoard' => $boardService->getDailyBoard($user->id),
            'myDream' => $myDream,
            'initialDreams' => $dreams,
            'initialPagination' => $pagination,
            'upsertUrl' => route('dreams.upsert'),
            'indexUrl' => route('dreams.index'),
        ]);
    }

    public function upsert(Request $request, DreamBoardService $boardService): JsonResponse
    {
        $validated = $request->validate([
            'commitment' => ['required', 'string', 'min:5', 'max:200'],
            'dream' => ['required', 'string', 'min:5', 'max:200'],
        ], [
            'commitment.required' => 'Escribe tu compromiso en el DEBE.',
            'commitment.min' => 'El compromiso debe tener al menos 5 caracteres.',
            'commitment.max' => 'El compromiso no debe superar los 200 caracteres.',
            'dream.required' => 'Escribe tu sueño en el HABER.',
            'dream.min' => 'El sueño debe tener al menos 5 caracteres.',
            'dream.max' => 'El sueño no debe superar los 200 caracteres.',
        ]);

        $cleanCommitment = trim((string) preg_replace('/\s+/', ' ', strip_tags($validated['commitment'])));
        $cleanDream = trim((string) preg_replace('/\s+/', ' ', strip_tags($validated['dream'])));

        $user = $request->user();

        $dreamModel = DB::transaction(function () use ($user, $cleanCommitment, $cleanDream) {
            $existing = Dream::query()->where('user_id', $user->id)->lockForUpdate()->first();

            if ($existing) {
                $existing->update([
                    'commitment' => $cleanCommitment,
                    'dream' => $cleanDream,
                ]);

                return $existing->fresh('user:id,name');
            }

            $maxNumber = (int) Dream::query()->lockForUpdate()->max('entry_number');

            return Dream::create([
                'user_id' => $user->id,
                'entry_number' => $maxNumber + 1,
                'commitment' => $cleanCommitment,
                'dream' => $cleanDream,
                'supports_count' => 0,
                'is_visible' => true,
            ])->fresh('user:id,name');
        });

        $boardService->clearCache();

        return response()->json([
            'success' => true,
            'message' => 'Tu asiento en el Libro Diario de Sueños fue guardado.',
            'dream' => $dreamModel->toCardArray($user->id),
        ]);
    }

    public function toggleSupport(Request $request, Dream $dream): JsonResponse
    {
        abort_unless($dream->is_visible, 404);

        $user = $request->user();

        $result = DB::transaction(function () use ($dream, $user) {
            $lockedDream = Dream::query()->whereKey($dream->id)->lockForUpdate()->firstOrFail();

            $existing = DreamSupport::query()
                ->where('dream_id', $lockedDream->id)
                ->where('user_id', $user->id)
                ->first();

            if ($existing) {
                $existing->delete();
                $newCount = max(0, (int) $lockedDream->supports_count - 1);
                $lockedDream->update(['supports_count' => $newCount]);

                return [
                    'supported' => false,
                    'supports_count' => $newCount,
                ];
            }

            DreamSupport::create([
                'dream_id' => $lockedDream->id,
                'user_id' => $user->id,
                'created_at' => now(),
            ]);

            $newCount = (int) $lockedDream->supports_count + 1;
            $lockedDream->update(['supports_count' => $newCount]);

            return [
                'supported' => true,
                'supports_count' => $newCount,
            ];
        });

        return response()->json([
            'success' => true,
            'supported' => $result['supported'],
            'supports_count' => $result['supports_count'],
        ]);
    }
}
