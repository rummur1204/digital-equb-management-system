import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Globe,
    ShieldCheck,
    Sparkles,
    UsersRound,
} from 'lucide-react';
import heroIllustration from '../../images/hero-equb.jpg';
import {
    AboutSection,
    CtaBanner,
    EqubTypeCardsSection,
    type PublicStats,
    ServicesSection,
    StatsStrip,
} from '@/components/public/site-sections';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import { joinEqub } from '@/routes';
import { index as groupsIndex } from '@/routes/groups';
import { setup as joinEqubSetup } from '@/routes/join-equb';
import type { EqubTypeOption } from '@/types/equb';

interface WelcomeProps {
    stats?: PublicStats;
}

export default function Welcome({ stats }: WelcomeProps) {
    const { auth } = usePage().props;
    const { t } = useTranslation();
    const user = auth?.user;

    const goToJoinPage = (type: EqubTypeOption | null = null) => {
        router.visit(
            joinEqub.url({
                query: {
                    tab: 'register',
                    ...(type ? { type } : {}),
                },
            }),
        );
    };

    const heroHighlights = [
        { icon: ShieldCheck, label: t('website.heroTrust1') },
        { icon: UsersRound, label: t('website.heroTrust2') },
        { icon: Globe, label: t('website.heroTrust3') },
    ];

    return (
        <>
            <Head title="Abren Enedeg Digital Equb" />

            {/* Deep Emerald Hero Section */}
            <section className="relative overflow-hidden bg-gradient-to-br from-[#042f2e] via-[#0b4f4a] to-[#0f172a] pb-20 text-white sm:pb-24">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-28 -right-28 size-[28rem] rounded-full bg-teal-400/20 blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 left-1/4 size-80 rounded-full bg-amber-400/10 blur-3xl"
                />

                <div className="relative mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pt-20">
                    <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
                        <div className="lg:col-span-6">
                            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[11px] font-semibold tracking-[0.14em] text-teal-200 uppercase backdrop-blur-sm">
                                <Sparkles className="size-3 text-amber-300" />
                                {t('website.heroBadge')}
                            </p>

                            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
                                {t('website.heroTitleTop')}
                                <br />
                                <span className="bg-gradient-to-r from-teal-300 to-amber-200 bg-clip-text text-transparent">
                                    {t('website.heroTitleAccent')}
                                </span>
                            </h1>

                            <p className="mt-4 max-w-lg text-base leading-relaxed text-teal-100/90 sm:text-lg">
                                {t('website.heroSubtitle')}
                            </p>

                            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                                {user ? (
                                    <>
                                        <Button
                                            asChild
                                            size="lg"
                                            className="h-12 rounded-full bg-white px-7 text-sm font-semibold text-brand-900 shadow-lg hover:bg-teal-50"
                                        >
                                            <Link href={joinEqubSetup()}>
                                                {t(
                                                    'website.joinEqubSetupAction',
                                                )}
                                                <ArrowRight className="size-4" />
                                            </Link>
                                        </Button>
                                        <Button
                                            asChild
                                            size="lg"
                                            variant="outline"
                                            className="h-12 rounded-full border-white/30 bg-white/10 px-7 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/20 hover:text-white"
                                        >
                                            <Link href="/my-equb">
                                                {t('website.myEqubNav')}
                                            </Link>
                                        </Button>
                                    </>
                                ) : (
                                    <>
                                        <Button
                                            asChild
                                            size="lg"
                                            className="h-12 rounded-full bg-white px-7 text-sm font-semibold text-brand-900 shadow-lg hover:bg-teal-50"
                                        >
                                            <Link
                                                href={joinEqub.url({
                                                    query: { tab: 'register' },
                                                })}
                                            >
                                                {t('website.joinEqubAction')}
                                                <ArrowRight className="size-4" />
                                            </Link>
                                        </Button>
                                        <Button
                                            asChild
                                            size="lg"
                                            variant="outline"
                                            className="h-12 rounded-full border-white/30 bg-white/10 px-7 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/20 hover:text-white"
                                        >
                                            <Link href={groupsIndex()}>
                                                {t('website.heroSecondaryCta')}
                                            </Link>
                                        </Button>
                                    </>
                                )}
                            </div>

                            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/15 pt-5">
                                {heroHighlights.map(({ icon: Icon, label }) => (
                                    <div
                                        key={label}
                                        className="flex items-center gap-1.5 text-xs font-medium text-teal-100/90"
                                    >
                                        <Icon className="size-4 text-amber-300" />
                                        <span>{label}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="lg:col-span-6">
                            <div className="mx-auto max-w-md overflow-hidden rounded-[2rem] bg-white p-3 shadow-2xl shadow-black/35 ring-1 ring-white/25 lg:max-w-lg">
                                <img
                                    src={heroIllustration}
                                    alt="Abren Enedeg Equb community savings"
                                    className="aspect-[4/3] w-full rounded-[1.4rem] object-cover"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <StatsStrip stats={stats} />

            {/* Step 1: Select Equb Type Cards First -> Navigates to Join Page */}
            <EqubTypeCardsSection
                isAuthenticated={Boolean(user)}
                onSelectType={(type) => goToJoinPage(type)}
            />

            <AboutSection showLinkToPage />
            <ServicesSection />
            <CtaBanner />
        </>
    );
}
