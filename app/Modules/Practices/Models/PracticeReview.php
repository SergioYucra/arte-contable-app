<?php

namespace App\Modules\Practices\Models;

use App\Models\BookReview;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Traits\LogsActivity;

class PracticeReview extends Model
{
    use HasFactory, LogsActivity;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'practice_id',
        'user_id',
        'rating',
        'comment',
        'admin_reply',
        'replied_by',
        'replied_at',
        'edited_at',
        'hidden_at',
        'hidden_by',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'rating' => 'integer',
            'replied_at' => 'datetime',
            'edited_at' => 'datetime',
            'hidden_at' => 'datetime',
        ];
    }

    public function practice(): BelongsTo
    {
        return $this->belongsTo(Practice::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function replier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'replied_by');
    }

    public function scopeVisible(Builder $query): Builder
    {
        return $query->whereNull('hidden_at');
    }

    /**
     * @param  array<int, int>  $practiceIds
     * @return array<int, array{rating_avg: float, rating_count: int, breakdown: array<int, int>}>
     */
    public static function summariesForPractices(array $practiceIds): array
    {
        $ids = array_values(array_unique(array_filter(array_map('intval', $practiceIds))));
        $empty = [
            'rating_avg' => 0.0,
            'rating_count' => 0,
            'breakdown' => [5 => 0, 4 => 0, 3 => 0, 2 => 0, 1 => 0],
        ];

        $result = [];
        foreach ($ids as $id) {
            $result[$id] = $empty;
        }

        if ($ids === []) {
            return $result;
        }

        $rows = self::query()
            ->selectRaw('practice_id, rating, COUNT(*) as total')
            ->whereIn('practice_id', $ids)
            ->whereNull('hidden_at')
            ->groupBy('practice_id', 'rating')
            ->get();

        $weightedSum = [];
        foreach ($rows as $row) {
            $pid = (int) $row->practice_id;
            $rating = (int) $row->rating;
            $count = (int) $row->total;
            if (! isset($result[$pid]) || $rating < 1 || $rating > 5) {
                continue;
            }

            $result[$pid]['breakdown'][$rating] = $count;
            $result[$pid]['rating_count'] += $count;
            $weightedSum[$pid] = ($weightedSum[$pid] ?? 0) + ($rating * $count);
        }

        foreach ($ids as $id) {
            $total = $result[$id]['rating_count'];
            if ($total > 0) {
                $result[$id]['rating_avg'] = round(($weightedSum[$id] ?? 0) / $total, 1);
            }
        }

        return $result;
    }

    /**
     * @return array{rating_avg: float, rating_count: int, breakdown: array<int, int>}
     */
    public static function summaryForPractice(int $practiceId): array
    {
        return self::summariesForPractices([$practiceId])[$practiceId];
    }

    /**
     * @return array<string, mixed>
     */
    public function toStudentArray(int $viewerUserId): array
    {
        $rawName = $this->user?->name;

        return [
            'id' => $this->id,
            'rating' => (int) $this->rating,
            'comment' => $this->comment,
            'author_name' => BookReview::shortAuthorName($rawName),
            'author_initials' => BookReview::authorInitials($rawName),
            'is_mine' => (int) $this->user_id === $viewerUserId,
            'edited_at' => $this->edited_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'created_at_human' => $this->created_at?->diffForHumans() ?? 'Reciente',
            'admin_reply' => $this->admin_reply,
            'replier_name' => $this->replier?->name ?: 'Equipo editorial',
            'replied_at' => $this->replied_at?->toIso8601String(),
            'replied_at_human' => $this->replied_at?->diffForHumans(),
            'replied_before_edit' => $this->replied_at !== null && $this->edited_at !== null && $this->edited_at->gt($this->replied_at),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function toAdminArray(): array
    {
        return [
            'id' => $this->id,
            'practice_id' => $this->practice_id,
            'rating' => (int) $this->rating,
            'comment' => $this->comment,
            'user_name' => $this->user?->name ?: 'Usuario eliminado',
            'user_email' => $this->user?->email ?: '',
            'author_initials' => BookReview::authorInitials($this->user?->name),
            'edited_at' => $this->edited_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'created_at_human' => $this->created_at?->diffForHumans() ?? 'Reciente',
            'admin_reply' => $this->admin_reply,
            'replier_name' => $this->replier?->name ?: 'Administrador',
            'replied_at' => $this->replied_at?->toIso8601String(),
            'replied_at_human' => $this->replied_at?->diffForHumans(),
            'replied_before_edit' => $this->replied_at !== null && $this->edited_at !== null && $this->edited_at->gt($this->replied_at),
            'is_hidden' => $this->hidden_at !== null,
            'hidden_at' => $this->hidden_at?->toIso8601String(),
        ];
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('practice_reviews')
            ->logOnly([
                'rating',
                'comment',
                'admin_reply',
                'replied_by',
                'replied_at',
                'edited_at',
                'hidden_at',
                'hidden_by',
            ])
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs();
    }
}
