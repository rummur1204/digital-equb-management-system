import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type Tone = 'brand' | 'neutral' | 'warning' | 'danger';

const TONES: Record<Tone, { icon: string; tile: string }> = {
    brand: {
        icon: 'text-brand-700 dark:text-brand-300',
        tile: 'bg-brand-50 text-brand-700 ring-brand-100 dark:bg-brand-500/10 dark:text-brand-300 dark:ring-brand-500/20',
    },
    neutral: {
        icon: 'text-foreground',
        tile: 'bg-foreground/5 text-foreground ring-foreground/10',
    },
    warning: {
        icon: 'text-amber-800 dark:text-amber-400',
        tile: 'bg-amber-50 text-amber-800 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/20',
    },
    danger: {
        icon: 'text-red-700 dark:text-red-400',
        tile: 'bg-red-50 text-red-700 ring-red-100 dark:bg-red-500/10 dark:text-red-400 dark:ring-red-500/20',
    },
};

export function SummaryCard({
    label,
    value,
    hint,
    icon: Icon,
    tone = 'neutral',
    className,
}: {
    label: string;
    value: string | number;
    hint?: string;
    icon?: LucideIcon;
    tone?: Tone;
    className?: string;
}) {
    const colors = TONES[tone];

    return (
        <div
            className={cn(
                'group relative flex items-start justify-between gap-4 rounded-2xl border border-border/60 bg-card p-5 text-card-foreground shadow-none transition-colors hover:border-border',
                className,
            )}
        >
            <div className="min-w-0 flex-1 space-y-1.5">
                <p className="truncate text-xs font-medium tracking-wider text-muted-foreground uppercase">
                    {label}
                </p>
                <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-3xl">
                    {value}
                </p>
                {hint && (
                    <p className="line-clamp-1 text-xs text-muted-foreground/90">
                        {hint}
                    </p>
                )}
            </div>
            {Icon && (
                <div
                    className={cn(
                        'flex size-11 shrink-0 items-center justify-center rounded-xl ring-1',
                        colors.tile,
                    )}
                >
                    <Icon className={cn('size-5', colors.icon)} />
                </div>
            )}
        </div>
    );
}
