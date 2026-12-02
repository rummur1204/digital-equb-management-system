<?php

namespace App\Enums;

enum ComplaintStatus: string
{
    case Open = 'open';
    case InReview = 'in_review';
    case Resolved = 'resolved';
    case Rejected = 'rejected';

    public function label(): string
    {
        return match ($this) {
            self::Open => 'Open',
            self::InReview => 'In review',
            self::Resolved => 'Resolved',
            self::Rejected => 'Rejected',
        };
    }
}
