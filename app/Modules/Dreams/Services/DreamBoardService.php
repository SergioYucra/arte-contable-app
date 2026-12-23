<?php

namespace App\Modules\Dreams\Services;

use App\Modules\Dreams\Models\Dream;
use App\Modules\Dreams\Models\DreamSupport;
use Illuminate\Support\Facades\Cache;

class DreamBoardService
{
    /**
     * Obtiene el asiento destacado del día y hasta 3 asientos de la comunidad.
     */
    public function getDailyBoard(?int $viewerUserId = null): array
    {
        $today = now()->toDateString();
        $cacheKey = 'dreams:daily_board:'.$today;

        $selection = Cache::remember($cacheKey, now()->endOfDay(), function () use ($today) {
            $ids = Dream::query()
                ->visible()
                ->orderBy('id')
                ->pluck('id')
                ->values()
                ->all();

            $count = count($ids);
            if ($count === 0) {
                return [
                    'featured_id' => null,
                    'community_ids' => [],
                ];
            }

            $seed = (int) sprintf('%u', crc32($today));
            $featuredIndex = $seed % $count;
            $featuredId = $ids[$featuredIndex];

            $remaining = array_values(array_filter($ids, fn (int $id) => $id !== $featuredId));
            $communityIds = [];
            $remCount = count($remaining);

            if ($remCount > 0) {
                $take = min(3, $remCount);
                $offset = $seed % $remCount;
                for ($i = 0; $i < $take; $i++) {
                    $communityIds[] = $remaining[($offset + $i) % $remCount];
                }
            }

            return [
                'featured_id' => $featuredId,
                'community_ids' => $communityIds,
            ];
        });

        $allIds = array_values(array_filter(array_merge(
            [$selection['featured_id']],
            $selection['community_ids']
        )));

        $totalCount = Dream::query()->visible()->count();

        if (empty($allIds)) {
            return [
                'featured' => null,
                'community' => [],
                'total_count' => $totalCount,
            ];
        }

        $dreamsById = Dream::query()
            ->visible()
            ->with('user:id,name')
            ->whereIn('id', $allIds)
            ->get()
            ->keyBy('id');

        $supportedIds = $viewerUserId !== null
            ? DreamSupport::query()
                ->where('user_id', $viewerUserId)
                ->whereIn('dream_id', $allIds)
                ->pluck('dream_id')
                ->all()
            : [];

        $featuredModel = $selection['featured_id'] ? ($dreamsById->get($selection['featured_id']) ?? null) : null;
        $community = [];
        foreach ($selection['community_ids'] as $cid) {
            $model = $dreamsById->get($cid);
            if ($model) {
                $community[] = $model->toCardArray($viewerUserId, $supportedIds);
            }
        }

        return [
            'featured' => $featuredModel ? $featuredModel->toCardArray($viewerUserId, $supportedIds) : null,
            'community' => $community,
            'total_count' => $totalCount,
        ];
    }

    public function clearCache(): void
    {
        Cache::forget('dreams:daily_board:'.now()->toDateString());
    }
}
