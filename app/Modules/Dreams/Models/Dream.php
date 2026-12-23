<?php

namespace App\Modules\Dreams\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Traits\LogsActivity;

class Dream extends Model
{
    use LogsActivity;

    protected $fillable = [
        'user_id',
        'entry_number',
        'commitment',
        'dream',
        'supports_count',
        'is_visible',
    ];

    protected $casts = [
        'entry_number' => 'integer',
        'supports_count' => 'integer',
        'is_visible' => 'boolean',
    ];

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('dreams')
            ->logOnly(['commitment', 'dream', 'is_visible'])
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function supports(): HasMany
    {
        return $this->hasMany(DreamSupport::class);
    }

    public function scopeVisible(Builder $query): Builder
    {
        return $query->where('is_visible', true);
    }

    public function formattedEntryNumber(): string
    {
        return str_pad((string) $this->entry_number, 4, '0', STR_PAD_LEFT);
    }

    /**
     * @param  array<int, int>|null  $supportedIds
     */
    public function toCardArray(?int $viewerUserId = null, ?array $supportedIds = null): array
    {
        $fullName = trim((string) ($this->user?->name ?? 'Estudiante'));
        if ($fullName === '') {
            $fullName = 'Estudiante';
        }

        $firstName = (string) Str::of($fullName)->explode(' ')->first();
        $initial = mb_strtoupper(mb_substr($fullName, 0, 1));

        $isSupported = false;
        if ($viewerUserId !== null) {
            if ($supportedIds !== null) {
                $isSupported = in_array($this->id, $supportedIds, true);
            } else {
                $isSupported = $this->supports()->where('user_id', $viewerUserId)->exists();
            }
        }

        return [
            'id' => $this->id,
            'entry_number' => $this->entry_number,
            'entry_code' => 'Asiento N.º '.$this->formattedEntryNumber(),
            'author_name' => $fullName,
            'author_first_name' => $firstName ?: $fullName,
            'author_initial' => $initial ?: 'E',
            'commitment' => $this->commitment,
            'dream' => $this->dream,
            'supports_count' => (int) $this->supports_count,
            'is_supported' => $isSupported,
            'is_mine' => $viewerUserId !== null && (int) $this->user_id === $viewerUserId,
            'created_date_label' => $this->created_at?->copy()->locale('es')->translatedFormat('j \d\e F \d\e Y') ?? '',
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
