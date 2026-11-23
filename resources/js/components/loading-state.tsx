import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/**
 * Reusable content placeholder for pages whose Inertia props are still being
 * resolved. Uses the same geometry as cards/rows so loading does not shift.
 */
export function LoadingState({
    rows = 3,
    label = 'Loading content',
    className,
}: {
    rows?: number;
    label?: string;
    className?: string;
}) {
    return (
        <div
            role="status"
            aria-live="polite"
            aria-label={label}
            className={cn('space-y-3', className)}
        >
            <span className="sr-only">{label}</span>
            {Array.from({ length: rows }, (_, index) => (
                <div
                    key={index}
                    className="flex items-center gap-4 rounded-xl border border-border/60 bg-card p-4"
                >
                    <Skeleton className="size-10 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1 space-y-2">
                        <Skeleton className="h-3.5 w-2/5 rounded" />
                        <Skeleton className="h-3 w-3/5 rounded" />
                    </div>
                    <Skeleton className="hidden h-7 w-16 rounded-md sm:block" />
                </div>
            ))}
        </div>
    );
}

export function LoadingPanel({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            role="status"
            aria-live="polite"
            className={cn(
                'animate-pulse rounded-2xl border border-border/60 bg-card p-6',
                className,
            )}
        >
            {children}
        </div>
    );
}
