<?php

namespace App\Modules\Practices\Models;

use App\Services\BookStorageService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Traits\LogsActivity;

class Practice extends Model
{
    use HasFactory, LogsActivity, SoftDeletes;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'code',
        'title',
        'slug',
        'description',
        'practice_vault_path',
        'practice_ext',
        'practice_size_bytes',
        'resolution_vault_path',
        'resolution_ext',
        'resolution_size_bytes',
        'resolution_requires_membership',
        'sort_order',
        'is_published',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'practice_size_bytes' => 'integer',
            'resolution_size_bytes' => 'integer',
            'resolution_requires_membership' => 'boolean',
            'sort_order' => 'integer',
            'is_published' => 'boolean',
            'deleted_at' => 'datetime',
        ];
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(PracticeReview::class);
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_published', true);
    }

    public static function formatKindLabel(?string $ext): string
    {
        return match (strtolower((string) $ext)) {
            'pdf' => 'PDF',
            'doc', 'docx' => 'WORD',
            'xls', 'xlsx' => 'EXCEL',
            default => '',
        };
    }

    /**
     * @param  array{rating_avg: float, rating_count: int, breakdown: array<int, int>}  $reviewSummary
     * @param  array<string, mixed>|null  $myReview
     * @return array<string, mixed>
     */
    public function toStudentArray(array $reviewSummary, ?array $myReview = null): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code ?? '',
            'title' => $this->title,
            'slug' => $this->slug,
            'description' => $this->description ?? '',
            'has_practice_file' => ! empty($this->practice_vault_path),
            'practice_ext' => $this->practice_ext ?? '',
            'practice_kind' => self::formatKindLabel($this->practice_ext),
            'practice_size_bytes' => (int) $this->practice_size_bytes,
            'practice_size_human' => BookStorageService::formatBytes((int) $this->practice_size_bytes),
            'has_resolution_file' => ! empty($this->resolution_vault_path),
            'resolution_ext' => $this->resolution_ext ?? '',
            'resolution_kind' => self::formatKindLabel($this->resolution_ext),
            'resolution_size_bytes' => (int) $this->resolution_size_bytes,
            'resolution_size_human' => BookStorageService::formatBytes((int) $this->resolution_size_bytes),
            'resolution_requires_membership' => (bool) $this->resolution_requires_membership,
            'rating_avg' => $reviewSummary['rating_avg'],
            'rating_count' => $reviewSummary['rating_count'],
            'rating_breakdown' => $reviewSummary['breakdown'],
            'my_review' => $myReview,
            'download_practice_url' => route('practices.download', ['practice' => $this->id, 'target' => 'practica']),
            'download_resolution_url' => route('practices.download', ['practice' => $this->id, 'target' => 'resolucion']),
            'reviews_url' => route('practices.reviews.index', $this->id),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function toAdminArray(): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code ?? '',
            'title' => $this->title,
            'slug' => $this->slug,
            'description' => $this->description ?? '',
            'has_practice_file' => ! empty($this->practice_vault_path),
            'practice_ext' => $this->practice_ext ?? '',
            'practice_kind' => self::formatKindLabel($this->practice_ext),
            'practice_size_bytes' => (int) $this->practice_size_bytes,
            'practice_size_human' => BookStorageService::formatBytes((int) $this->practice_size_bytes),
            'has_resolution_file' => ! empty($this->resolution_vault_path),
            'resolution_ext' => $this->resolution_ext ?? '',
            'resolution_kind' => self::formatKindLabel($this->resolution_ext),
            'resolution_size_bytes' => (int) $this->resolution_size_bytes,
            'resolution_size_human' => BookStorageService::formatBytes((int) $this->resolution_size_bytes),
            'resolution_requires_membership' => (bool) $this->resolution_requires_membership,
            'sort_order' => (int) $this->sort_order,
            'is_published' => (bool) $this->is_published,
            'is_archived' => $this->trashed(),
            'pending_reviews_count' => (int) ($this->pending_reviews_count ?? 0),
            'update_url' => route('admin.practices.update', $this->id),
            'destroy_url' => route('admin.practices.destroy', $this->id),
            'restore_url' => route('admin.practices.restore', $this->id),
            'upload_practice_url' => route('admin.practices.upload-file', ['practice' => $this->id, 'target' => 'practica']),
            'remove_practice_url' => route('admin.practices.remove-file', ['practice' => $this->id, 'target' => 'practica']),
            'upload_resolution_url' => route('admin.practices.upload-file', ['practice' => $this->id, 'target' => 'resolucion']),
            'remove_resolution_url' => route('admin.practices.remove-file', ['practice' => $this->id, 'target' => 'resolucion']),
            'download_practice_url' => route('practices.download', ['practice' => $this->id, 'target' => 'practica']),
            'download_resolution_url' => route('practices.download', ['practice' => $this->id, 'target' => 'resolucion']),
            'reviews_index_url' => route('admin.practices.reviews.index', $this->id),
        ];
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('practices')
            ->logOnly([
                'code',
                'title',
                'slug',
                'description',
                'practice_vault_path',
                'practice_ext',
                'resolution_vault_path',
                'resolution_ext',
                'resolution_requires_membership',
                'sort_order',
                'is_published',
            ])
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs();
    }
}
