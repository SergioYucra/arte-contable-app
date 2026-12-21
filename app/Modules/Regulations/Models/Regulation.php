<?php

namespace App\Modules\Regulations\Models;

use App\Services\BookStorageService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Traits\LogsActivity;

class Regulation extends Model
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
        'pdf_vault_path',
        'pdf_size_bytes',
        'total_pages',
        'summary_pdf_vault_path',
        'summary_pdf_size_bytes',
        'summary_total_pages',
        'sort_order',
        'is_published',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'pdf_size_bytes' => 'integer',
            'total_pages' => 'integer',
            'summary_pdf_size_bytes' => 'integer',
            'summary_total_pages' => 'integer',
            'sort_order' => 'integer',
            'is_published' => 'boolean',
            'deleted_at' => 'datetime',
        ];
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_published', true);
    }

    public function hasReadableNorma(): bool
    {
        return $this->total_pages > 0;
    }

    public function hasSummary(): bool
    {
        return $this->summary_total_pages > 0;
    }

    /**
     * @return array<string, mixed>
     */
    public function toStudentArray(): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code ?? '',
            'title' => $this->title,
            'slug' => $this->slug,
            'description' => $this->description ?? '',
            'has_pdf' => ! empty($this->pdf_vault_path),
            'pdf_size_bytes' => (int) $this->pdf_size_bytes,
            'pdf_size_human' => BookStorageService::formatBytes((int) $this->pdf_size_bytes),
            'total_pages' => (int) $this->total_pages,
            'has_summary_pdf' => ! empty($this->summary_pdf_vault_path),
            'summary_pdf_size_bytes' => (int) $this->summary_pdf_size_bytes,
            'summary_pdf_size_human' => BookStorageService::formatBytes((int) $this->summary_pdf_size_bytes),
            'summary_total_pages' => (int) $this->summary_total_pages,
            'has_summary' => $this->hasSummary(),
            'page_url_template' => route('regulations.page', [
                'regulation' => $this->id,
                'target' => 'norma',
                'page' => '__PAGE__',
            ]),
            'summary_page_url_template' => route('regulations.page', [
                'regulation' => $this->id,
                'target' => 'resumen',
                'page' => '__PAGE__',
            ]),
            'download_url' => route('regulations.download', [
                'regulation' => $this->id,
                'target' => 'norma',
            ]),
            'download_summary_url' => route('regulations.download', [
                'regulation' => $this->id,
                'target' => 'resumen',
            ]),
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
            'has_pdf' => ! empty($this->pdf_vault_path),
            'pdf_size_bytes' => (int) $this->pdf_size_bytes,
            'pdf_size_human' => BookStorageService::formatBytes((int) $this->pdf_size_bytes),
            'total_pages' => (int) $this->total_pages,
            'has_summary_pdf' => ! empty($this->summary_pdf_vault_path),
            'summary_pdf_size_bytes' => (int) $this->summary_pdf_size_bytes,
            'summary_pdf_size_human' => BookStorageService::formatBytes((int) $this->summary_pdf_size_bytes),
            'summary_total_pages' => (int) $this->summary_total_pages,
            'sort_order' => (int) $this->sort_order,
            'is_published' => (bool) $this->is_published,
            'is_archived' => $this->trashed(),
            'update_url' => route('admin.regulations.update', $this->id),
            'destroy_url' => route('admin.regulations.destroy', $this->id),
            'restore_url' => route('admin.regulations.restore', $this->id),
            'upload_norma_pdf_url' => route('admin.regulations.upload-pdf', ['regulation' => $this->id, 'target' => 'norma']),
            'upload_norma_pages_url' => route('admin.regulations.upload-pages', ['regulation' => $this->id, 'target' => 'norma']),
            'remove_norma_pdf_url' => route('admin.regulations.remove-pdf', ['regulation' => $this->id, 'target' => 'norma']),
            'upload_summary_pdf_url' => route('admin.regulations.upload-pdf', ['regulation' => $this->id, 'target' => 'resumen']),
            'upload_summary_pages_url' => route('admin.regulations.upload-pages', ['regulation' => $this->id, 'target' => 'resumen']),
            'remove_summary_pdf_url' => route('admin.regulations.remove-pdf', ['regulation' => $this->id, 'target' => 'resumen']),
            'preview_norma_page_url_template' => route('admin.regulations.preview-page', [
                'regulation' => $this->id,
                'target' => 'norma',
                'page' => '__PAGE__',
            ]),
            'preview_summary_page_url_template' => route('admin.regulations.preview-page', [
                'regulation' => $this->id,
                'target' => 'resumen',
                'page' => '__PAGE__',
            ]),
            'download_norma_url' => route('regulations.download', ['regulation' => $this->id, 'target' => 'norma']),
            'download_summary_url' => route('regulations.download', ['regulation' => $this->id, 'target' => 'resumen']),
        ];
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('regulations')
            ->logOnly([
                'code',
                'title',
                'slug',
                'description',
                'pdf_vault_path',
                'total_pages',
                'summary_pdf_vault_path',
                'summary_total_pages',
                'sort_order',
                'is_published',
            ])
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs();
    }
}
