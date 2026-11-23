<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GroupDecisionVote extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    // Immutable vote records: creation time is stored in `voted_at`; there is
    // no updated_at column and votes are never edited.
    public $timestamps = false;

    protected function casts(): array
    {
        return [
            'voted_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<GroupDecision, $this>
     */
    public function decision(): BelongsTo
    {
        return $this->belongsTo(GroupDecision::class, 'group_decision_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
