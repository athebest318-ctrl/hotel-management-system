<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Guest extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'user_id',
        'first_name',
        'last_name',
        'email',
        'phone',
        'document_type',
        'document_number',
        'preferences',
        'notes',
    ];

    protected $hidden = [
        'document_type',
        'document_number',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'document_type' => 'encrypted',
            'document_number' => 'encrypted',
            'notes' => 'encrypted',
            'deleted_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}