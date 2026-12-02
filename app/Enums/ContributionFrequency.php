<?php

namespace App\Enums;

enum ContributionFrequency: string
{
    case Daily = 'daily';
    case Weekly = 'weekly';
    case FifteenDays = 'fifteen_days';
    case Biweekly = 'biweekly';
    case Monthly = 'monthly';

    public function label(): string
    {
        return match ($this) {
            self::Daily => 'Daily (በየቀኑ)',
            self::Weekly => 'Weekly (በየሳምንቱ)',
            self::FifteenDays => 'Every 15 days (በየ15 ቀኑ)',
            self::Biweekly => 'Bi-Weekly (በየሁለት ሳምንቱ)',
            self::Monthly => 'Monthly (በየወሩ)',
        };
    }

    public function intervalDays(): int
    {
        return match ($this) {
            self::Daily => 1,
            self::Weekly => 7,
            self::FifteenDays => 15,
            self::Biweekly => 14,
            self::Monthly => 30,
        };
    }
}
