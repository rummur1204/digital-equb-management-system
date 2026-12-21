import { Head } from '@inertiajs/react';
import { Eye, Scale, ShieldCheck, Target, UserCheck, Users } from 'lucide-react';
import {
    AboutSection,
    CtaBanner,
    PublicPageHero,
    type PublicStats,
    SectionHeader,
    StatsStrip,
} from '@/components/public/site-sections';
import { useTranslation } from '@/hooks/use-translation';

export default function AboutPage({ stats }: { stats?: PublicStats }) {
    const { t } = useTranslation();

    const roles = [
        {
            icon: Scale,
            title: t('website.roleOrganizerTitle'),
            description: t('website.roleOrganizerDesc'),
        },
        {
            icon: ShieldCheck,
            title: t('website.roleTreasurerTitle'),
            description: t('website.roleTreasurerDesc'),
        },
        {
            icon: Eye,
            title: t('website.roleAuditorTitle'),
            description: t('website.roleAuditorDesc'),
        },
        {
            icon: UserCheck,
            title: t('website.roleMemberTitle'),
            description: t('website.roleMemberDesc'),
        },
    ];

    return (
        <>
            <Head title={t('website.aboutPageTitle')} />

            <PublicPageHero
                eyebrow={t('website.aboutEyebrow')}
                title={t('website.aboutTitle')}
                subtitle={t('website.aboutLead')}
            />

            <StatsStrip stats={stats} />

            <AboutSection />

            {/* Mission & Vision */}
            <section className="border-y border-border bg-white/70 py-16 sm:py-20 dark:bg-card/40">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="grid gap-6 md:grid-cols-2">
                        <div className="rounded-2xl border border-border bg-white p-8 shadow-xs dark:bg-card">
                            <div className="inline-flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                                <Target className="size-5" />
                            </div>
                            <h2 className="mt-5 text-xl font-bold text-charcoal dark:text-foreground">
                                {t('website.aboutMissionTitle')}
                            </h2>
                            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                                {t('website.aboutMissionBody')}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-border bg-white p-8 shadow-xs dark:bg-card">
                            <div className="inline-flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                                <Users className="size-5" />
                            </div>
                            <h2 className="mt-5 text-xl font-bold text-charcoal dark:text-foreground">
                                {t('website.aboutVisionTitle')}
                            </h2>
                            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                                {t('website.aboutVisionBody')}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Governance & Roles */}
            <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
                <SectionHeader
                    eyebrow={t('website.governanceEyebrow')}
                    title={t('website.governanceTitle')}
                    subtitle={t('website.governanceSubtitle')}
                />

                <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {roles.map(({ icon: Icon, title, description }) => (
                        <div
                            key={title}
                            className="rounded-2xl border border-border bg-white p-6 shadow-xs dark:bg-card"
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

            <CtaBanner />
        </>
    );
}
