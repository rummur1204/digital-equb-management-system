import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, Compass, Menu, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import AppLogo from '@/components/app-logo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const PUBLIC_LINKS = [
    { href: '/groups', label: 'Browse groups', icon: Compass },
    { href: '/#how-it-works', label: 'How it works' },
    { href: '/#security', label: 'Financial integrity', icon: ShieldCheck },
];

export default function PublicLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [menuOpen, setMenuOpen] = useState(false);
    const { auth } = usePage().props;
    const user = auth?.user;

    return (
        <div className="flex min-h-svh flex-col bg-background text-foreground">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-charcoal focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
            >
                Skip to content
            </a>

            <header className="sticky top-0 z-40 border-b border-border/70 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                    <Link
                        href="/"
                        className="flex min-w-0 items-center"
                        aria-label="Digital Equb home"
                    >
                        <AppLogo />
                    </Link>

                    <nav
                        aria-label="Public navigation"
                        className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex"
                    >
                        {PUBLIC_LINKS.map(({ href, label, icon: Icon }) => (
                            <Link
                                key={href}
                                href={href}
                                className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground focus-visible:text-foreground"
                            >
                                {Icon && (
                                    <Icon className="size-4 text-brand-600" />
                                )}
                                {label}
                            </Link>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2">
                        {user ? (
                            <Button asChild className="hidden sm:inline-flex">
                                <Link href="/dashboard">
                                    Go to dashboard
                                    <ArrowRight className="size-4" />
                                </Link>
                            </Button>
                        ) : (
                            <>
                                <Button
                                    asChild
                                    variant="ghost"
                                    className="hidden sm:inline-flex"
                                >
                                    <Link href="/login">Log in</Link>
                                </Button>
                                <Button
                                    asChild
                                    className="hidden sm:inline-flex"
                                >
                                    <Link href="/register">Get started</Link>
                                </Button>
                            </>
                        )}

                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-9 md:hidden"
                            aria-label={
                                menuOpen
                                    ? 'Close navigation'
                                    : 'Open navigation'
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
                        'border-t border-border/70 bg-card px-4 pb-4 md:hidden',
                        menuOpen ? 'block' : 'hidden',
                    )}
                >
                    <nav
                        aria-label="Mobile public navigation"
                        className="flex flex-col py-2"
                    >
                        {PUBLIC_LINKS.map(({ href, label }) => (
                            <Link
                                key={href}
                                href={href}
                                onClick={() => setMenuOpen(false)}
                                className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                            >
                                {label}
                            </Link>
                        ))}
                        <div className="mt-2 grid gap-2 border-t border-border/70 pt-4">
                            {user ? (
                                <Button asChild>
                                    <Link
                                        href="/dashboard"
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        Go to dashboard
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button asChild variant="outline">
                                        <Link
                                            href="/login"
                                            onClick={() => setMenuOpen(false)}
                                        >
                                            Log in
                                        </Link>
                                    </Button>
                                    <Button asChild>
                                        <Link
                                            href="/register"
                                            onClick={() => setMenuOpen(false)}
                                        >
                                            Create account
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

            <footer className="border-t border-border/70 bg-card">
                <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
                    <div className="space-y-3">
                        <Link
                            href="/"
                            className="inline-flex items-center"
                            aria-label="Digital Equb home"
                        >
                            <AppLogo />
                        </Link>
                        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                            A self-service platform for communities to save
                            together, run transparent draws, and track every
                            obligation.
                        </p>
                    </div>
                    <div>
                        <h2 className="text-xs font-semibold tracking-wider text-foreground uppercase">
                            Platform
                        </h2>
                        <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                            <li>
                                <Link
                                    href="/groups"
                                    className="hover:text-foreground"
                                >
                                    Browse groups
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/register"
                                    className="hover:text-foreground"
                                >
                                    Create an account
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/login"
                                    className="hover:text-foreground"
                                >
                                    Member login
                                </Link>
                            </li>
                        </ul>
                    </div>
                    <div>
                        <h2 className="text-xs font-semibold tracking-wider text-foreground uppercase">
                            Trust
                        </h2>
                        <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                            <li>
                                <Link
                                    href="/#security"
                                    className="hover:text-foreground"
                                >
                                    Immutable ledger
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/#security"
                                    className="hover:text-foreground"
                                >
                                    Server-side draws
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/#how-it-works"
                                    className="hover:text-foreground"
                                >
                                    How it works
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>
                <div className="border-t border-border/70">
                    <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
                        <p>
                            © {new Date().getFullYear()} Digital Equb Platform.
                        </p>
                        <p>Community savings, coordinated with clarity.</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
