<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $equb_group_id
 * @property string $title
 * @property int $version
 * @property string $terms
 * @property bool $is_active
 * @property int|null $published_by_user_id
 * @property Carbon|null $published_at
 */
class GroupAgreement extends Model
{
    use HasFactory;

    protected $table = 'equb_group_agreements';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'version' => 'integer',
            'is_active' => 'boolean',
            'published_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<EqubGroup, $this>
     */
    public function group(): BelongsTo
    {
        return $this->belongsTo(EqubGroup::class, 'equb_group_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function publisher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'published_by_user_id');
    }

    /**
     * @return HasMany<AgreementAcceptance, $this>
     */
    public function acceptances(): HasMany
    {
        return $this->hasMany(AgreementAcceptance::class, 'equb_group_agreement_id');
    }
}
