import { STATUS_META, statusDotClass, statusLabel } from '@/constants/status';
import { cn } from '@/lib/utils';

const FALLBACK_BADGE =
    'bg-slate-100 text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700';

export function StatusBadge({
    status,
    label,
    showDot = false,
    className,
}: {
    status: string;
    label?: string;
    showDot?: boolean;
    className?: string;
}) {
    const meta = STATUS_META[status];

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap capitalize',
                meta?.badge ?? FALLBACK_BADGE,
                className,
            )}
        >
            {showDot && (
                <span
                    aria-hidden="true"
                    className={cn(
                        'size-1.5 shrink-0 rounded-full',
                        statusDotClass(status),
                    )}
                />
            )}
            {label ?? statusLabel(status)}
        </span>
    );
}
