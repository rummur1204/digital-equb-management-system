import type { LucideIcon } from 'lucide-react';
import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';

export function EmptyState({
    title,
    description,
    action,
    icon: Icon = Inbox,
}: {
    title: string;
    description?: string;
    action?: ReactNode;
    icon?: LucideIcon;
}) {
    return (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border/70 bg-muted/20 px-6 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-background text-muted-foreground ring-1 ring-border/60">
                <Icon className="size-5" />
            </div>
            <div className="space-y-1">
                <h3 className="text-sm font-semibold text-foreground">
                    {title}
                </h3>
                {description && (
                    <p className="max-w-md text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {action && <div className="mt-2">{action}</div>}
        </div>
    );
}
