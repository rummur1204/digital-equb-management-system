import { cn } from '@/lib/utils';

type BrandWordmarkSize = 'sm' | 'md' | 'lg';

interface BrandWordmarkProps {
    size?: BrandWordmarkSize;
    className?: string;
}

const SIZE_CLASSES: Record<BrandWordmarkSize, string> = {
    sm: 'text-base',
    md: 'text-lg sm:text-xl',
    lg: 'text-xl sm:text-2xl',
};

export default function BrandWordmark({
    size = 'md',
    className,
}: BrandWordmarkProps) {
    return (
        <span
            className={cn(
                'inline-flex items-baseline gap-1.5 bg-transparent font-sans leading-none font-bold tracking-tight whitespace-nowrap select-none',
                SIZE_CLASSES[size],
                className,
            )}
        >
            <span className="text-charcoal dark:text-foreground">
                Abren Enedeg
            </span>
            <span className="text-brand-600 dark:text-brand-400">Equb</span>
        </span>
    );
}
