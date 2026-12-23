<?php

namespace App\Modules\Dreams\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DreamSupport extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'dream_id',
        'user_id',
        'created_at',
    ];

    protected $casts = [
        'created_at' => 'datetime',
    ];

    public function dream(): BelongsTo
    {
        return $this->belongsTo(Dream::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
