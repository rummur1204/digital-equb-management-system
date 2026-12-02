import { Link } from '@inertiajs/react';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import AuthLogo from '@/components/auth-logo';
import { LanguageSwitcher } from '@/components/language-switcher';
import { useAppearance } from '@/hooks/use-appearance';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

const MAX_WIDTH_CLASSES = {
    md: 'max-w-md',
    lg: 'max-w-lg',
    '2xl': 'max-w-2xl',
} as const;

export default function AuthSplitLayout({
    children,
    title,
    description,
    maxWidth = 'md',
}: AuthLayoutProps) {
    const { t } = useTranslation();
    const { resolvedAppearance, updateAppearance } = useAppearance();

    const toggleTheme = () => {
        updateAppearance(resolvedAppearance === 'dark' ? 'light' : 'dark');
    };

    return (
        <div className="flex min-h-svh flex-col items-center justify-center bg-surface px-4 py-8 sm:px-6 dark:bg-background">
            <div className={cn('w-full', MAX_WIDTH_CLASSES[maxWidth])}>
                <div className="mb-5 flex items-center justify-between gap-3">
                    <Link
                        href={home()}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                    >
                        <ArrowLeft className="size-3.5" />
                        {t('common.backToHome')}
                    </Link>

                    <div className="flex items-center gap-2">
                        <LanguageSwitcher variant="ghost" size="sm" showLabel />
                        <button
                            type="button"
                            onClick={toggleTheme}
                            aria-label={t('common.toggleTheme')}
                            className="inline-flex h-7 w-12 items-center rounded-full border border-border/70 bg-card p-0.5 transition-colors hover:border-border"
                        >
                            <span
                                className={cn(
                                    'flex size-5.5 items-center justify-center rounded-full bg-muted text-foreground shadow-xs transition-transform',
                                    resolvedAppearance === 'dark'
                                        ? 'translate-x-5'
                                        : 'translate-x-0',
                                )}
                            >
                                {resolvedAppearance === 'dark' ? (
                                    <Moon className="size-3.5" />
                                ) : (
                                    <Sun className="size-3.5" />
                                )}
                            </span>
                        </button>
                    </div>
                </div>

                <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
                    <div className="mb-6 flex flex-col items-center text-center">
                        <Link
                            href={home()}
                            className="mb-4 inline-flex items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            aria-label="Abren Enedeg Equb"
                        >
                            <AuthLogo size="lg" />
                        </Link>
                        {title && (
                            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                                {title}
                            </h1>
                        )}
                        {description && (
                            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                                {description}
                            </p>
                        )}
                    </div>

                    {children}
                </div>

                <p className="mt-6 text-center text-xs text-muted-foreground">
                    © {new Date().getFullYear()} Abren Enedeg Equb ·{' '}
                    {t('common.digitalEqubSystem')}
                </p>
            </div>
        </div>
    );
}
