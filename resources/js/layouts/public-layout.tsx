import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useState } from 'react';
import AppLogo from '@/components/app-logo';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import { dashboard, home, login, register } from '@/routes';
import { index as groupsIndex } from '@/routes/groups';

export default function PublicLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [menuOpen, setMenuOpen] = useState(false);
    const { auth } = usePage().props;
    const { t } = useTranslation();
    const user = auth?.user;

    return (
        <div className="flex min-h-svh flex-col bg-surface text-foreground dark:bg-background">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-charcoal focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
            >
                {t('common.skipToContent')}
            </a>

            <header className="sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85 dark:bg-card/95 dark:supports-[backdrop-filter]:bg-card/85">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                    <Link
                        href={home()}
                        className="flex min-w-0 items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        aria-label="Abren Enedeg Equb"
                    >
                        <AppLogo />
                    </Link>

                    <div className="flex items-center gap-2 sm:gap-3">
                        <nav
                            aria-label="Public navigation"
                            className="hidden items-center gap-2 md:flex"
                        >
                            <Button
                                asChild
                                variant="ghost"
                                className="rounded-xl text-sm font-medium text-foreground hover:bg-muted"
                            >
                                <Link href={groupsIndex()}>
                                    {t('auth.browseGroups')}
                                </Link>
                            </Button>
                        </nav>

                        <LanguageSwitcher variant="ghost" size="sm" showLabel />

                        {user ? (
                            <Button
                                asChild
                                className="hidden rounded-xl bg-brand-600 text-white hover:bg-brand-700 sm:inline-flex"
                            >
                                <Link href={dashboard()}>
                                    {t('auth.goToDashboard')}
                                    <ArrowRight className="size-4" />
                                </Link>
                            </Button>
                        ) : (
                            <Button
                                asChild
                                variant="outline"
                                className="hidden rounded-xl border-brand-600/30 bg-white text-brand-700 hover:bg-brand-50 hover:text-brand-800 sm:inline-flex dark:border-brand-500/40 dark:bg-transparent dark:text-brand-300 dark:hover:bg-brand-500/10"
                            >
                                <Link href={login()}>{t('auth.signIn')}</Link>
                            </Button>
                        )}

                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-9 rounded-xl md:hidden"
                            aria-label={
                                menuOpen ? t('common.close') : 'Open navigation'
                            }
                            aria-expanded={menuOpen}
                            aria-controls="public-mobile-navigation"
                            onClick={() => setMenuOpen((open) => !open)}
                        >
                            {menuOpen ? (
                                <X className="size-5" />
                            ) : (
                                <Menu className="size-5" />
                            )}
                        </Button>
                    </div>
                </div>

                <div
                    id="public-mobile-navigation"
                    className={cn(
                        'border-t border-border bg-white px-4 pb-4 md:hidden dark:bg-card',
                        menuOpen ? 'block' : 'hidden',
                    )}
                >
                    <nav
                        aria-label="Mobile public navigation"
                        className="flex flex-col py-2"
                    >
                        <Link
                            href={groupsIndex()}
                            onClick={() => setMenuOpen(false)}
                            className="rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                        >
                            {t('auth.browseGroups')}
                        </Link>
                        <div className="mt-2 grid gap-2 border-t border-border pt-4">
                            {user ? (
                                <Button
                                    asChild
                                    className="rounded-xl bg-brand-600 text-white hover:bg-brand-700"
                                >
                                    <Link
                                        href={dashboard()}
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        {t('auth.goToDashboard')}
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        asChild
                                        variant="outline"
                                        className="rounded-xl border-brand-600/30 text-brand-700 dark:text-brand-300"
                                    >
                                        <Link
                                            href={login()}
                                            onClick={() => setMenuOpen(false)}
                                        >
                                            {t('auth.signIn')}
                                        </Link>
                                    </Button>
                                    <Button
                                        asChild
                                        className="rounded-xl bg-brand-600 text-white hover:bg-brand-700"
                                    >
                                        <Link
                                            href={register()}
                                            onClick={() => setMenuOpen(false)}
                                        >
                                            {t('auth.registerAction')}
                                        </Link>
                                    </Button>
                                </>
                            )}
                        </div>
                    </nav>
                </div>
            </header>

            <main id="main-content" className="flex-1">
                {children}
            </main>

            <footer className="border-t border-border bg-white dark:bg-card">
                <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
                    <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                        <div className="max-w-md space-y-2">
                            <Link
                                href={home()}
                                className="inline-flex items-center"
                                aria-label="Abren Enedeg Equb"
                            >
                                <AppLogo />
                            </Link>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                {t('auth.footerTagline')}
                            </p>
                        </div>

                        <nav
                            aria-label="Footer navigation"
                            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-muted-foreground"
                        >
                            <Link
                                href={groupsIndex()}
                                className="transition-colors hover:text-foreground"
                            >
                                {t('auth.browseGroups')}
                            </Link>
                            {user ? (
                                <Link
                                    href={dashboard()}
                                    className="transition-colors hover:text-foreground"
                                >
                                    {t('auth.goToDashboard')}
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={login()}
                                        className="transition-colors hover:text-foreground"
                                    >
                                        {t('auth.signIn')}
                                    </Link>
                                    <Link
                                        href={register()}
                                        className="transition-colors hover:text-foreground"
                                    >
                                        {t('auth.registerAction')}
                                    </Link>
                                </>
                            )}
                        </nav>
                    </div>

                    <div className="border-t border-border pt-5 text-xs text-muted-foreground">
                        <p>
                            © {new Date().getFullYear()} Abren Enedeg Equb.{' '}
                            {t('common.digitalEqubSystem')}
                        </p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
