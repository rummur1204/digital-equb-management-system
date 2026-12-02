import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    CalendarCheck,
    ShieldCheck,
    TrendingUp,
    Users,
    UsersRound,
    Wallet,
} from 'lucide-react';
import heroIllustration from '../../images/hero-equb.jpg';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import { dashboard, login } from '@/routes';
import { index as groupsIndex } from '@/routes/groups';

export default function Welcome() {
    const { auth } = usePage().props;
    const { t } = useTranslation();
    const user = auth?.user;

    const features = [
        {
            icon: Users,
            title: t('auth.featureGroupTitle'),
            description: t('auth.featureGroupDesc'),
        },
        {
            icon: Wallet,
            title: t('auth.featureContributionTitle'),
            description: t('auth.featureContributionDesc'),
        },
        {
            icon: CalendarCheck,
            title: t('auth.featureDrawsTitle'),
            description: t('auth.featureDrawsDesc'),
        },
    ];

    const trustIndicators = [
        {
            icon: ShieldCheck,
            label: t('auth.trustSecure'),
        },
        {
            icon: UsersRound,
            label: t('auth.trustCommunity'),
        },
        {
            icon: TrendingUp,
            label: t('auth.trustGrowth'),
        },
    ];

    return (
        <>
            <Head title="Abren Enedeg Equb" />

            {/* Hero Section */}
            <section className="relative overflow-hidden border-b border-border bg-white dark:bg-card">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(15,118,110,0.06),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(45,212,191,0.08),transparent_55%)]"
                />

                <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
                    <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
                        <div className="lg:col-span-6">
                            <p className="inline-flex items-center gap-2 rounded-full border border-brand-600/20 bg-brand-50 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-brand-700 uppercase dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
                                {t('auth.welcomeLabel')}
                            </p>

                            <h1 className="mt-5 text-4xl font-bold tracking-tight text-charcoal sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12] dark:text-foreground">
                                {t('auth.welcomeHeadlinePart1')}
                                <br />
                                <span className="text-brand-600 dark:text-brand-400">
                                    {t('auth.welcomeHeadlinePart2')}
                                </span>
                            </h1>

                            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                                {t('auth.welcomeSubtitle')}
                            </p>

                            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                                <Button
                                    asChild
                                    size="lg"
                                    className="h-12 w-full rounded-xl bg-brand-600 px-7 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-700 sm:w-auto"
                                >
                                    <Link href={groupsIndex()}>
                                        {t('auth.browseGroups')}
                                        <ArrowRight className="size-4" />
                                    </Link>
                                </Button>

                                {user ? (
                                    <Button
                                        asChild
                                        size="lg"
                                        variant="outline"
                                        className="h-12 w-full rounded-xl border-brand-600/40 bg-white px-7 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 hover:text-brand-800 sm:w-auto dark:border-brand-500/40 dark:bg-transparent dark:text-brand-300 dark:hover:bg-brand-500/10"
                                    >
                                        <Link href={dashboard()}>
                                            {t('auth.goToDashboard')}
                                        </Link>
                                    </Button>
                                ) : (
                                    <Button
                                        asChild
                                        size="lg"
                                        variant="outline"
                                        className="h-12 w-full rounded-xl border-brand-600/40 bg-white px-7 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 hover:text-brand-800 sm:w-auto dark:border-brand-500/40 dark:bg-transparent dark:text-brand-300 dark:hover:bg-brand-500/10"
                                    >
                                        <Link href={login()}>
                                            {t('auth.signIn')}
                                        </Link>
                                    </Button>
                                )}
                            </div>
                        </div>

                        <div className="lg:col-span-6">
                            <div className="mx-auto max-w-lg overflow-hidden rounded-3xl border border-border/70 bg-white p-3 shadow-sm dark:bg-card">
                                <img
                                    src={heroIllustration}
                                    alt="Abren Enedeg Equb community savings"
                                    className="aspect-[4/3] w-full rounded-2xl object-cover"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
                <div className="mx-auto max-w-2xl text-center">
                    <h2 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl dark:text-foreground">
                        {t('auth.featuresTitle')}
                    </h2>
                </div>

                <div className="mt-10 grid gap-6 md:grid-cols-3">
                    {features.map(({ icon: Icon, title, description }) => (
                        <div
                            key={title}
                            className="rounded-2xl border border-border bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-600/30 hover:shadow-sm dark:bg-card"
                        >
                            <div className="inline-flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                                <Icon className="size-5" />
                            </div>
                            <h3 className="mt-4 text-base font-semibold text-charcoal dark:text-foreground">
                                {title}
                            </h3>
                            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                                {description}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Trust Section */}
            <section className="border-t border-border/70 bg-white/60 dark:bg-card/40">
                <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                    <div className="grid gap-6 sm:grid-cols-3">
                        {trustIndicators.map(({ icon: Icon, label }) => (
                            <div
                                key={label}
                                className="flex items-center justify-center gap-3 rounded-xl border border-border/70 bg-white px-5 py-4 shadow-2xs dark:bg-card"
                            >
                                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                                    <Icon className="size-4" />
                                </div>
                                <span className="text-sm font-semibold text-charcoal dark:text-foreground">
                                    {label}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </>
    );
}
