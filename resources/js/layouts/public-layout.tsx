import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, Menu, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import AppLogo from '@/components/app-logo';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Button } from '@/components/ui/button';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import {
    about,
    home,
    howToStart,
    joinEqub,
    services,
} from '@/routes';
import { index as groupsIndex } from '@/routes/groups';
import { setup as joinEqubSetup } from '@/routes/join-equb';

export default function PublicLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [menuOpen, setMenuOpen] = useState(false);
    const { auth } = usePage().props;
    const { t } = useTranslation();
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();
    const user = auth?.user;

    const navLinks = [
        {
            label: t('website.navHome'),
            href: home(),
            active: isCurrentUrl(home()),
        },
        {
            label: t('website.navAbout'),
            href: about(),
            active: isCurrentUrl(about()),
        },
        {
            label: t('website.navServices'),
            href: services(),
            active: isCurrentUrl(services()),
        },
        {
            label: t('website.navHowToStart'),
            href: howToStart(),
            active: isCurrentUrl(howToStart()),
        },
        {
            label: t('website.navGroups'),
            href: groupsIndex(),
            active: isCurrentOrParentUrl(groupsIndex()),
        },
    ];

    return (
        <div className="flex min-h-svh flex-col bg-white text-foreground dark:bg-background">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-charcoal focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
            >
                {t('common.skipToContent')}
            </a>

            <header className="sticky top-0 z-40 border-b border-border/70 bg-white/90 shadow-2xs backdrop-blur-md dark:bg-card/90">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                    <Link
                        href={home()}
                        className="flex min-w-0 items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        aria-label="Abren Enedeg Equb"
                    >
                        <AppLogo />
                    </Link>

                    <nav
                        aria-label="Public navigation"
                        className="hidden items-center gap-1 lg:flex"
                    >
                        {navLinks.map((link) => (
                            <Link
                                key={link.label}
                                href={link.href}
                                className={cn(
                                    'rounded-full px-3.5 py-1.5 text-sm font-medium transition-all',
                                    link.active
                                        ? 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                                        : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                                )}
                            >
                                {link.label}
                            </Link>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2 sm:gap-2.5">
                        <LanguageSwitcher variant="ghost" size="sm" showLabel />

                        {user ? (
                            <div className="hidden items-center gap-2 sm:flex">
                                <Button
                                    asChild
                                    variant="outline"
                                    className="rounded-full border-brand-600/30 bg-white text-brand-700 hover:bg-brand-50 dark:border-brand-500/40 dark:bg-transparent dark:text-brand-300"
                                >
                                    <Link href={joinEqubSetup()}>
                                        {t('website.joinEqubSetupAction')}
                                    </Link>
                                </Button>
                                <Button
                                    asChild
                                    className="rounded-full bg-brand-600 px-5 text-white shadow-sm shadow-brand-700/20 hover:bg-brand-700"
                                >
                                    <Link href="/my-equb">
                                        {t('website.myEqubNav')}
                                        <ArrowRight className="size-4" />
                                    </Link>
                                </Button>
                            </div>
                        ) : (
                            <div className="hidden items-center gap-2 sm:flex">
                                <Button
                                    asChild
                                    className="rounded-full bg-gradient-to-r from-brand-600 to-teal-700 px-5 text-white shadow-sm shadow-brand-700/25 transition-all hover:from-brand-700 hover:to-teal-800"
                                >
                                    <Link
                                        href={joinEqub.url({
                                            query: { tab: 'register' },
                                        })}
                                    >
                                        <Sparkles className="size-3.5" />
                                        {t('website.joinEqubAction')}
                                        <ArrowRight className="size-4" />
                                    </Link>
                                </Button>
                            </div>
                        )}

                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-9 rounded-xl lg:hidden"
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
                        'border-t border-border bg-white px-4 pb-4 lg:hidden dark:bg-card',
                        menuOpen ? 'block' : 'hidden',
                    )}
                >
                    <nav
                        aria-label="Mobile public navigation"
                        className="flex flex-col gap-1 py-2"
                    >
                        {navLinks.map((link) => (
                            <Link
                                key={link.label}
                                href={link.href}
                                onClick={() => setMenuOpen(false)}
                                className={cn(
                                    'rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                                    link.active
                                        ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                                        : 'text-foreground hover:bg-muted',
                                )}
                            >
                                {link.label}
                            </Link>
                        ))}

                        <div className="mt-2 grid gap-2 border-t border-border pt-4">
                            {user ? (
                                <>
                                    <Button
                                        asChild
                                        variant="outline"
                                        className="rounded-xl border-brand-600/30 text-brand-700 dark:text-brand-300"
                                    >
                                        <Link
                                            href={joinEqubSetup()}
                                            onClick={() => setMenuOpen(false)}
                                        >
                                            {t('website.joinEqubSetupAction')}
                                        </Link>
                                    </Button>
                                    <Button
                                        asChild
                                        className="rounded-xl bg-brand-600 text-white hover:bg-brand-700"
                                    >
                                        <Link
                                            href="/my-equb"
                                            onClick={() => setMenuOpen(false)}
                                        >
                                            {t('website.myEqubNav')}
                                        </Link>
                                    </Button>
                                </>
                            ) : (
                                <Button
                                    asChild
                                    className="rounded-xl bg-brand-600 text-white hover:bg-brand-700"
                                >
                                    <Link
                                        href={joinEqub.url({
                                            query: { tab: 'register' },
                                        })}
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        {t('website.joinEqubAction')}
                                    </Link>
                                </Button>
                            )}
                        </div>
                    </nav>
                </div>
            </header>

            <main id="main-content" className="flex-1">
                {children}
            </main>

            <footer className="bg-[#061817] text-slate-300">
                <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                    <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="space-y-3">
                            <Link
                                href={home()}
                                className="inline-flex items-center rounded-lg bg-white px-2.5 py-1.5"
                                aria-label="Abren Enedeg Equb"
                            >
                                <AppLogo />
                            </Link>
                            <p className="text-sm leading-relaxed text-slate-400">
                                {t('auth.footerTagline')}
                            </p>
                        </div>

                        <div>
                            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
                                {t('website.footerExplore')}
                            </h3>
                            <ul className="mt-3 space-y-2 text-sm text-slate-400">
                                <li>
                                    <Link
                                        href={home()}
                                        className="transition-colors hover:text-white"
                                    >
                                        {t('website.navHome')}
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href={about()}
                                        className="transition-colors hover:text-white"
                                    >
                                        {t('website.navAbout')}
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href={services()}
                                        className="transition-colors hover:text-white"
                                    >
                                        {t('website.navServices')}
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href={howToStart()}
                                        className="transition-colors hover:text-white"
                                    >
                                        {t('website.navHowToStart')}
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
                                {t('website.footerPlatform')}
                            </h3>
                            <ul className="mt-3 space-y-2 text-sm text-slate-400">
                                <li>
                                    <Link
                                        href={groupsIndex()}
                                        className="transition-colors hover:text-white"
                                    >
                                        {t('auth.browseGroups')}
                                    </Link>
                                </li>
                                {user ? (
                                    <>
                                        <li>
                                            <Link
                                                href={joinEqubSetup()}
                                                className="transition-colors hover:text-white"
                                            >
                                                {t(
                                                    'website.joinEqubSetupAction',
                                                )}
                                            </Link>
                                        </li>
                                        <li>
                                            <Link
                                                href="/my-equb"
                                                className="transition-colors hover:text-white"
                                            >
                                                {t('website.myEqubNav')}
                                            </Link>
                                        </li>
                                    </>
                                ) : (
                                    <li>
                                        <Link
                                            href={joinEqub()}
                                            className="transition-colors hover:text-white"
                                        >
                                            {t('website.joinEqubAction')}
                                        </Link>
                                    </li>
                                )}
                            </ul>
                        </div>

                        <div>
                            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
                                {t('website.footerTrust')}
                            </h3>
                            <ul className="mt-3 space-y-2 text-sm text-slate-400">
                                <li>{t('website.footerLocation')}</li>
                                <li>{t('website.footerCurrency')}</li>
                                <li>{t('website.footerLanguages')}</li>
                                <li>{t('website.footerSecurity')}</li>
                            </ul>
                        </div>
                    </div>

                    <div className="mt-10 border-t border-white/10 pt-6 text-xs text-slate-400">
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
