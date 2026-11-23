import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function SectionHeading({
    eyebrow,
    title,
    description,
    align = 'left',
    action,
    className,
}: {
    eyebrow?: string;
    title: ReactNode;
    description?: ReactNode;
    align?: 'left' | 'center';
    action?: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between',
                align === 'center' &&
                    'sm:flex-col sm:items-center sm:text-center',
                className,
            )}
        >
            <div className={cn('max-w-2xl', align === 'center' && 'mx-auto')}>
                {eyebrow && (
                    <p className="mb-2 text-[11px] font-bold tracking-[0.16em] text-brand-700 uppercase dark:text-brand-400">
                        {eyebrow}
                    </p>
                )}
                <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    {title}
                </h2>
                {description && (
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                        {description}
                    </p>
                )}
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </div>
    );
}
