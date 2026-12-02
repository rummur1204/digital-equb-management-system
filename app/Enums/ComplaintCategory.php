<?php

namespace App\Enums;

enum ComplaintCategory: string
{
    case Payment = 'payment';
    case Payout = 'payout';
    case Penalty = 'penalty';
    case Membership = 'membership';
    case Other = 'other';

    public function label(): string
    {
        return match ($this) {
            self::Payment => 'Payment',
            self::Payout => 'Payout',
            self::Penalty => 'Penalty',
            self::Membership => 'Membership',
            self::Other => 'Other',
        };
    }
}
