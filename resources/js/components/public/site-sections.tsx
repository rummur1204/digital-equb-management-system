import { Link, router } from '@inertiajs/react';
import {
    ArrowRight,
    Award,
    BookOpenCheck,
    Briefcase,
    Building2,
    CalendarCheck,
    CheckCircle2,
    ChevronDown,
    CreditCard,
    FileCheck2,
    Layers,
    MapPin,
    Package,
    Scale,
    ShieldCheck,
    Sparkles,
    UserCheck,
    Users,
    Wallet,
} from 'lucide-react';
import { useState } from 'react';
import brandLogo from '../../../images/logo.png';
import { formatEtb } from '@/components/money';
import { GroupInfoModal } from '@/components/public/group-info-modal';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import { about, howToStart, joinEqub } from '@/routes';
import { index as groupsIndex } from '@/routes/groups';
import { setup as joinEqubSetup } from '@/routes/join-equb';
import type { EqubGroup, EqubTypeOption } from '@/types/equb';
import { FREQUENCY_LABELS } from '@/types/equb';

export interface PublicStats {
    public_groups: number;
    active_members: number;
    completed_payouts: number;
}

export function SectionHeader({
    eyebrow,
    title,
    subtitle,
    align = 'center',
}: {
    eyebrow: string;
    title: string;
    subtitle?: string;
    align?: 'left' | 'center';
}) {
    return (
        <div
            className={cn(
                'max-w-2xl',
                align === 'center' ? 'mx-auto text-center' : 'text-left',
            )}
        >
            <p className="inline-flex items-center gap-2 rounded-full border border-brand-600/20 bg-brand-50 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-brand-700 uppercase dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
                {eyebrow}
            </p>
            <h2 className="mt-3.5 text-2xl font-bold tracking-tight text-charcoal sm:text-3xl lg:text-4xl dark:text-foreground">
                {title}
            </h2>
            {subtitle && (
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {subtitle}
                </p>
            )}
        </div>
    );
}

export function PublicPageHero({
    eyebrow,
    title,
    subtitle,
    primaryCta,
}: {
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryCta?: { label: string; href: string };
}) {
    const { t } = useTranslation();

    return (
        <section className="relative overflow-hidden bg-gradient-to-br from-[#042f2e] via-[#0b4f4a] to-[#0f172a] text-white">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-teal-400/20 blur-3xl"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-amber-400/10 blur-3xl"
            />

            <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
                <div className="max-w-3xl">
                    <p className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-teal-200 uppercase backdrop-blur-sm">
                        {eyebrow}
                    </p>
                    <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl lg:leading-[1.12]">
                        {title}
                    </h1>
                    <p className="mt-4 text-base leading-relaxed text-teal-100/90 sm:text-lg">
                        {subtitle}
                    </p>
                    <div className="mt-7 flex flex-wrap items-center gap-3">
                        {primaryCta ? (
                            <Button
                                asChild
                                size="lg"
                                className="h-11 rounded-full bg-white px-6 text-sm font-semibold text-brand-900 shadow-md hover:bg-teal-50"
                            >
                                <Link href={primaryCta.href}>
                                    {primaryCta.label}
                                    <ArrowRight className="size-4" />
                                </Link>
                            </Button>
                        ) : (
                            <Button
                                asChild
                                size="lg"
                                className="h-11 rounded-full bg-white px-6 text-sm font-semibold text-brand-900 shadow-md hover:bg-teal-50"
                            >
                                <Link href={joinEqub()}>
                                    {t('website.joinEqubAction')}
                                    <ArrowRight className="size-4" />
                                </Link>
                            </Button>
                        )}
                        <Button
                            asChild
                            size="lg"
                            variant="outline"
                            className="h-11 rounded-full border-white/30 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/20 hover:text-white"
                        >
                            <Link href={groupsIndex()}>
                                {t('website.ctaSecondary')}
                            </Link>
                        </Button>
                    </div>
                </div>
            </div>
        </section>
    );
}

export function EqubTypeCardsSection({
    isAuthenticated,
    onSelectType,
}: {
    isAuthenticated: boolean;
    onSelectType: (type: EqubTypeOption) => void;
}) {
    const { t } = useTranslation();

    const cards: Array<{
        key: EqubTypeOption;
        icon: typeof Package;
        title: string;
        description: string;
        accent: string;
    }> = [
        {
            key: 'item',
            icon: Package,
            title: t('website.setupTypeItemTitle'),
            description: t('website.setupTypeItemDesc'),
            accent: 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
        },
        {
            key: 'company',
            icon: Building2,
            title: t('website.setupTypeCompanyTitle'),
            description: t('website.setupTypeCompanyDesc'),
            accent: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
        },
        {
            key: 'work_type',
            icon: Briefcase,
            title: t('website.setupTypeWorkTitle'),
            description: t('website.setupTypeWorkDesc'),
            accent: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
        },
        {
            key: 'custom',
            icon: Sparkles,
            title: t('website.setupTypeCustomTitle'),
            description: t('website.setupTypeCustomDesc'),
            accent: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
        },
    ];

    const handleClick = (type: EqubTypeOption) => {
        if (isAuthenticated) {
            router.visit(joinEqubSetup.url({ query: { type } }));
            return;
        }
        onSelectType(type);
    };

    return (
        <section
            id="select-equb-type"
            className="mx-auto max-w-7xl px-4 pt-14 pb-6 sm:px-6 sm:pt-16 lg:px-8"
        >
            <SectionHeader
                eyebrow={t('website.setupStepTypeTitle')}
                title={t('website.howStep2Title')}
                subtitle={t('website.howSubtitle')}
            />

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {cards.map(({ key, icon: Icon, title, description, accent }) => (
                    <button
                        key={key}
                        type="button"
                        onClick={() => handleClick(key)}
                        className="group flex flex-col justify-between rounded-2xl border border-border/80 bg-white p-6 text-left shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-brand-600/50 hover:shadow-xl hover:shadow-teal-950/5 dark:bg-card"
                    >
                        <div>
                            <div
                                className={cn(
                                    'inline-flex size-12 items-center justify-center rounded-2xl transition-transform group-hover:scale-105',
                                    accent,
                                )}
                            >
                                <Icon className="size-6" />
                            </div>
                            <h3 className="mt-5 text-base font-bold text-charcoal dark:text-foreground">
                                {title}
                            </h3>
                            <p className="mt-1.5 text-sm text-muted-foreground">
                                {description}
                            </p>
                        </div>
                        <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 dark:text-brand-400">
                            {t('website.joinEqubAction')}
                            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
                        </span>
                    </button>
                ))}
            </div>
        </section>
    );
}

export function StatsStrip({ stats }: { stats?: PublicStats }) {
    const { t } = useTranslation();

    const items = [
        {
            value: stats ? String(stats.public_groups) : '0',
            label: t('website.statsOpenGroups'),
        },
        {
            value: stats ? String(stats.active_members) : '0',
            label: t('website.statsActiveMembers'),
        },
        {
            value: t('website.statsLedgerAccuracyValue'),
            label: t('website.statsLedgerAccuracy'),
        },
        {
            value: t('website.statsInterestRateValue'),
            label: t('website.statsInterestRate'),
        },
    ];

    return (
        <section className="relative z-10 -mt-8 px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl rounded-3xl border border-border/80 bg-white/95 p-5 shadow-xl shadow-teal-950/5 backdrop-blur-md sm:p-6 dark:bg-card/95">
                <div className="grid grid-cols-2 divide-border/70 gap-y-4 lg:grid-cols-4 lg:divide-x">
                    {items.map((item) => (
                        <div key={item.label} className="px-4 text-center">
                            <div className="text-2xl font-extrabold tracking-tight text-brand-700 tabular-nums sm:text-3xl dark:text-brand-400">
                                {item.value}
                            </div>
                            <div className="mt-1 text-xs font-medium text-muted-foreground">
                                {item.label}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

export function AboutSection({
    showLinkToPage = false,
}: {
    showLinkToPage?: boolean;
}) {
    const { t } = useTranslation();

    const pillars = [
        {
            icon: UserCheck,
            title: t('website.aboutPillar1Title'),
            description: t('website.aboutPillar1Desc'),
            accent: 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
        },
        {
            icon: BookOpenCheck,
            title: t('website.aboutPillar2Title'),
            description: t('website.aboutPillar2Desc'),
            accent: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
        },
        {
            icon: Scale,
            title: t('website.aboutPillar3Title'),
            description: t('website.aboutPillar3Desc'),
            accent: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
        },
    ];

    return (
        <section
            id="about"
            className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
        >
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
                <div className="lg:col-span-5">
                    <div className="mb-5 inline-flex items-center gap-3 rounded-2xl border border-border/80 bg-[#f6faf9] p-2.5 shadow-2xs dark:bg-muted/40">
                        <img
                            src={brandLogo}
                            alt="Abren Enedeg Equb"
                            className="h-12 w-auto rounded-xl object-contain"
                        />
                    </div>
                    <SectionHeader
                        align="left"
                        eyebrow={t('website.aboutEyebrow')}
                        title={t('website.aboutTitle')}
                        subtitle={t('website.aboutLead')}
                    />
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                        {t('website.aboutStoryBody1')}
                    </p>
                    {showLinkToPage && (
                        <div className="mt-6">
                            <Button
                                asChild
                                variant="outline"
                                className="rounded-full border-brand-600/35 px-5 text-brand-700 hover:bg-brand-50 dark:border-brand-500/40 dark:text-brand-300"
                            >
                                <Link href={about()}>
                                    {t('website.aboutReadMore')}
                                    <ArrowRight className="size-4" />
                                </Link>
                            </Button>
                        </div>
                    )}
                </div>

                <div className="grid gap-4 lg:col-span-7">
                    {pillars.map(({ icon: Icon, title, description, accent }) => (
                        <div
                            key={title}
                            className="group flex items-center gap-4 rounded-2xl border border-border/80 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-600/35 hover:shadow-md dark:bg-card"
                        >
                            <div
                                className={cn(
                                    'flex size-12 shrink-0 items-center justify-center rounded-2xl',
                                    accent,
                                )}
                            >
                                <Icon className="size-5" />
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-charcoal dark:text-foreground">
                                    {title}
                                </h3>
                                <p className="mt-0.5 text-sm text-muted-foreground">
                                    {description}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

export function ServicesSection() {
    const { t } = useTranslation();

    const services = [
        {
            icon: Layers,
            tag: t('website.service1Tag'),
            title: t('website.service1Title'),
            description: t('website.service1Desc'),
            iconBg: 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
        },
        {
            icon: Wallet,
            tag: t('website.service2Tag'),
            title: t('website.service2Title'),
            description: t('website.service2Desc'),
            iconBg: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
        },
        {
            icon: Sparkles,
            tag: t('website.service3Tag'),
            title: t('website.service3Title'),
            description: t('website.service3Desc'),
            iconBg: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
        },
        {
            icon: CreditCard,
            tag: t('website.service4Tag'),
            title: t('website.service4Title'),
            description: t('website.service4Desc'),
            iconBg: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
        },
        {
            icon: BookOpenCheck,
            tag: t('website.service5Tag'),
            title: t('website.service5Title'),
            description: t('website.service5Desc'),
            iconBg: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
        },
        {
            icon: ShieldCheck,
            tag: t('website.service6Tag'),
            title: t('website.service6Title'),
            description: t('website.service6Desc'),
            iconBg: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
        },
    ];

    return (
        <section
            id="services"
            className="border-y border-border/70 bg-[#f5f9f8] py-16 sm:py-20 dark:bg-card/40"
        >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <SectionHeader
                    eyebrow={t('website.servicesEyebrow')}
                    title={t('website.servicesTitle')}
                    subtitle={t('website.servicesSubtitle')}
                />

                <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {services.map(
                        ({ icon: Icon, tag, title, description, iconBg }) => (
                            <div
                                key={title}
                                className="group flex flex-col rounded-2xl border border-border/80 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-brand-500/40 hover:shadow-lg hover:shadow-teal-950/5 dark:bg-card"
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <div
                                        className={cn(
                                            'inline-flex size-11 items-center justify-center rounded-2xl transition-transform group-hover:scale-105',
                                            iconBg,
                                        )}
                                    >
                                        <Icon className="size-5" />
                                    </div>
                                    <span className="rounded-full border border-border/70 bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground dark:bg-muted">
                                        {tag}
                                    </span>
                                </div>
                                <h3 className="mt-5 text-base font-bold text-charcoal dark:text-foreground">
                                    {title}
                                </h3>
                                <p className="mt-1.5 text-sm text-muted-foreground">
                                    {description}
                                </p>
                            </div>
                        ),
                    )}
                </div>
            </div>
        </section>
    );
}

export function MemberColorSection() {
    const { t } = useTranslation();

    const statuses = [
        {
            title: t('website.statusGreenTitle'),
            badge: t('website.statusGreenBadge'),
            description: t('website.statusGreenDesc'),
            dotClass: 'bg-emerald-500 ring-4 ring-emerald-500/20',
            borderAccent: 'border-l-4 border-l-emerald-500',
            badgeClass:
                'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
        },
        {
            title: t('website.statusRedTitle'),
            badge: t('website.statusRedBadge'),
            description: t('website.statusRedDesc'),
            dotClass: 'bg-red-500 ring-4 ring-red-500/20',
            borderAccent: 'border-l-4 border-l-red-500',
            badgeClass:
                'bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300',
        },
        {
            title: t('website.statusBlueTitle'),
            badge: t('website.statusBlueBadge'),
            description: t('website.statusBlueDesc'),
            dotClass: 'bg-blue-500 ring-4 ring-blue-500/20',
            borderAccent: 'border-l-4 border-l-blue-500',
            badgeClass:
                'bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
        },
    ];

    return (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <SectionHeader
                eyebrow={t('website.statusEyebrow')}
                title={t('website.statusTitle')}
                subtitle={t('website.statusSubtitle')}
            />

            <div className="mt-10 grid gap-5 md:grid-cols-3">
                {statuses.map((status) => (
                    <div
                        key={status.title}
                        className={cn(
                            'rounded-2xl border border-border/80 bg-white p-6 shadow-xs transition-all hover:shadow-md dark:bg-card',
                            status.borderAccent,
                        )}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2.5">
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        'size-2.5 rounded-full',
                                        status.dotClass,
                                    )}
                                />
                                <span className="text-sm font-bold text-charcoal dark:text-foreground">
                                    {status.title}
                                </span>
                            </span>
                            <span
                                className={cn(
                                    'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                                    status.badgeClass,
                                )}
                            >
                                {status.badge}
                            </span>
                        </div>
                        <p className="mt-3 text-sm text-muted-foreground">
                            {status.description}
                        </p>
                    </div>
                ))}
            </div>
        </section>
    );
}

export function HowToStartSection({
    showFullGuideLink = false,
}: {
    showFullGuideLink?: boolean;
}) {
    const { t } = useTranslation();

    const steps = [
        {
            number: '01',
            icon: UserCheck,
            title: t('website.howStep1Title'),
            description: t('website.howStep1Desc'),
        },
        {
            number: '02',
            icon: Users,
            title: t('website.howStep2Title'),
            description: t('website.howStep2Desc'),
        },
        {
            number: '03',
            icon: FileCheck2,
            title: t('website.howStep3Title'),
            description: t('website.howStep3Desc'),
        },
        {
            number: '04',
            icon: Award,
            title: t('website.howStep4Title'),
            description: t('website.howStep4Desc'),
        },
    ];

    return (
        <section
            id="how-to-start"
            className="border-y border-border/70 bg-[#f5f9f8] py-16 sm:py-20 dark:bg-card/40"
        >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <SectionHeader
                    eyebrow={t('website.howEyebrow')}
                    title={t('website.howTitle')}
                    subtitle={t('website.howSubtitle')}
                />

                <div className="relative mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-11 right-16 left-16 hidden h-0.5 bg-gradient-to-r from-brand-200 via-brand-400 to-amber-300 lg:block"
                    />
                    {steps.map(({ number, icon: Icon, title, description }) => (
                        <div
                            key={number}
                            className="relative flex flex-col rounded-2xl border border-border/80 bg-white p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:bg-card"
                        >
                            <div className="flex items-center justify-between">
                                <span className="inline-flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-teal-700 text-sm font-bold text-white shadow-sm shadow-brand-700/25">
                                    {number}
                                </span>
                                <Icon className="size-5 text-brand-600 dark:text-brand-400" />
                            </div>
                            <h3 className="mt-5 text-base font-bold text-charcoal dark:text-foreground">
                                {title}
                            </h3>
                            <p className="mt-1.5 text-sm text-muted-foreground">
                                {description}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                    <Button
                        asChild
                        size="lg"
                        className="rounded-full bg-brand-600 px-7 text-white shadow-sm shadow-brand-700/20 hover:bg-brand-700"
                    >
                        <Link href={joinEqub()}>
                            {t('website.joinEqubAction')}
                            <ArrowRight className="size-4" />
                        </Link>
                    </Button>
                    {showFullGuideLink && (
                        <Button
                            asChild
                            size="lg"
                            variant="outline"
                            className="rounded-full border-brand-600/35 px-6 text-brand-700 hover:bg-brand-50 dark:border-brand-500/40 dark:text-brand-300"
                        >
                            <Link href={howToStart()}>
                                {t('website.howFullGuideCta')}
                            </Link>
                        </Button>
                    )}
                </div>
            </div>
        </section>
    );
}

export function FeaturedGroupsSection({
    groups = [],
}: {
    groups?: EqubGroup[];
}) {
    const { t } = useTranslation();
    const [selectedGroup, setSelectedGroup] = useState<EqubGroup | null>(null);

    return (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
                <SectionHeader
                    align="left"
                    eyebrow={t('website.groupsEyebrow')}
                    title={t('website.groupsTitle')}
                    subtitle={t('website.groupsSubtitle')}
                />
                <Button
                    asChild
                    variant="outline"
                    className="shrink-0 rounded-full border-brand-600/35 px-5 text-brand-700 hover:bg-brand-50 dark:border-brand-500/40 dark:text-brand-300"
                >
                    <Link href={groupsIndex()}>
                        {t('website.groupsViewAll')}
                        <ArrowRight className="size-4" />
                    </Link>
                </Button>
            </div>

            {groups.length > 0 ? (
                <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {groups.map((group) => {
                        const rule = group.active_rule;
                        const frequencyLabel = rule?.contribution_frequency
                            ? (FREQUENCY_LABELS[rule.contribution_frequency] ??
                              rule.contribution_frequency)
                            : '—';

                        return (
                            <div
                                key={group.id}
                                className="flex flex-col justify-between rounded-2xl border border-border/80 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-brand-500/40 hover:shadow-lg dark:bg-card"
                            >
                                <div>
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <span className="text-[11px] font-semibold tracking-wider text-brand-600 uppercase dark:text-brand-400">
                                                {group.equb_subtype ||
                                                    group.category ||
                                                    'Equb'}
                                            </span>
                                            <h3 className="mt-1 text-lg font-bold text-charcoal dark:text-foreground">
                                                {group.name}
                                            </h3>
                                        </div>
                                        {rule?.share_based && (
                                            <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                                                {t(
                                                    'website.groupsShareBasedBadge',
                                                )}
                                            </span>
                                        )}
                                    </div>

                                    <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-[#f5f9f8] p-3.5 dark:bg-muted/60">
                                        <div>
                                            <div className="text-[11px] font-medium text-muted-foreground">
                                                {t('website.groupsPerRound')}
                                            </div>
                                            <div className="mt-0.5 text-sm font-bold text-charcoal tabular-nums dark:text-foreground">
                                                {formatEtb(
                                                    rule?.contribution_amount,
                                                )}
                                            </div>
                                        </div>
                                        <div>
                                            <div className="text-[11px] font-medium text-muted-foreground">
                                                {frequencyLabel}
                                            </div>
                                            <div className="mt-0.5 text-sm font-bold text-charcoal tabular-nums dark:text-foreground">
                                                {group.active_memberships_count ??
                                                    0}{' '}
                                                / {group.max_members}{' '}
                                                {t(
                                                    'website.groupsMembersLabel',
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {group.location && (
                                        <div className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
                                            <MapPin className="size-3.5 text-brand-600 dark:text-brand-400" />
                                            <span>{group.location}</span>
                                        </div>
                                    )}
                                </div>

                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setSelectedGroup(group)}
                                    className="mt-5 w-full rounded-full border-brand-600/30 text-brand-700 hover:bg-brand-50 dark:border-brand-500/40 dark:text-brand-300"
                                >
                                    {t('website.groupsViewDetails')}
                                    <ArrowRight className="size-4" />
                                </Button>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="mt-10 rounded-2xl border border-dashed border-border bg-white p-8 text-center dark:bg-card">
                    <CalendarCheck className="mx-auto size-8 text-brand-600 dark:text-brand-400" />
                    <h3 className="mt-3 text-base font-semibold text-charcoal dark:text-foreground">
                        {t('website.groupsEmptyTitle')}
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-lg text-sm text-muted-foreground">
                        {t('website.groupsEmptyDesc')}
                    </p>
                </div>
            )}

            <GroupInfoModal
                group={selectedGroup}
                open={selectedGroup !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setSelectedGroup(null);
                    }
                }}
            />
        </section>
    );
}

export function FaqSection() {
    const { t } = useTranslation();
    const [openIndex, setOpenIndex] = useState<number | null>(0);

    const faqs = [
        { q: t('website.faq1Q'), a: t('website.faq1A') },
        { q: t('website.faq2Q'), a: t('website.faq2A') },
        { q: t('website.faq3Q'), a: t('website.faq3A') },
        { q: t('website.faq4Q'), a: t('website.faq4A') },
        { q: t('website.faq5Q'), a: t('website.faq5A') },
    ];

    return (
        <section
            id="faq"
            className="border-t border-border/70 bg-[#f5f9f8] py-16 sm:py-20 dark:bg-card/40"
        >
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                <SectionHeader
                    eyebrow={t('website.faqEyebrow')}
                    title={t('website.faqTitle')}
                />

                <div className="mt-10 space-y-3">
                    {faqs.map((item, idx) => {
                        const isOpen = openIndex === idx;

                        return (
                            <div
                                key={item.q}
                                className="overflow-hidden rounded-2xl border border-border/80 bg-white shadow-2xs dark:bg-card"
                            >
                                <button
                                    type="button"
                                    aria-expanded={isOpen}
                                    onClick={() =>
                                        setOpenIndex(isOpen ? null : idx)
                                    }
                                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-charcoal transition-colors hover:bg-surface/60 sm:text-base dark:text-foreground dark:hover:bg-muted/40"
                                >
                                    <span>{item.q}</span>
                                    <ChevronDown
                                        className={cn(
                                            'size-4 shrink-0 text-muted-foreground transition-transform duration-200',
                                            isOpen && 'rotate-180',
                                        )}
                                    />
                                </button>
                                {isOpen && (
                                    <div className="border-t border-border/70 px-6 py-4 text-sm leading-relaxed text-muted-foreground">
                                        {item.a}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

export function CtaBanner() {
    const { t } = useTranslation();

    return (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#042f2e] via-[#0f766e] to-[#0b1918] px-6 py-12 text-white shadow-xl sm:px-12 sm:py-14">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-20 -right-20 size-72 rounded-full bg-amber-400/20 blur-3xl"
                />
                <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                    <div className="max-w-xl">
                        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            {t('website.ctaTitle')}
                        </h2>
                        <p className="mt-2.5 text-sm text-teal-100 sm:text-base">
                            {t('website.ctaSubtitle')}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Button
                            asChild
                            size="lg"
                            className="h-12 rounded-full bg-white px-7 text-sm font-semibold text-brand-900 shadow-md hover:bg-teal-50"
                        >
                            <Link href={joinEqub()}>
                                {t('website.joinEqubAction')}
                                <ArrowRight className="size-4" />
                            </Link>
                        </Button>
                        <Button
                            asChild
                            size="lg"
                            variant="outline"
                            className="h-12 rounded-full border-white/30 bg-white/10 px-6 text-sm font-semibold text-white hover:bg-white/20 hover:text-white"
                        >
                            <Link href={groupsIndex()}>
                                {t('website.ctaSecondary')}
                            </Link>
                        </Button>
                    </div>
                </div>
            </div>
        </section>
    );
}

export function OnboardingChecklistSection() {
    const { t } = useTranslation();

    const items = [
        {
            title: t('website.check1Title'),
            description: t('website.check1Desc'),
        },
        {
            title: t('website.check2Title'),
            description: t('website.check2Desc'),
        },
        {
            title: t('website.check3Title'),
            description: t('website.check3Desc'),
        },
        {
            title: t('website.check4Title'),
            description: t('website.check4Desc'),
        },
    ];

    return (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
            <SectionHeader
                eyebrow={t('website.checklistEyebrow')}
                title={t('website.checklistTitle')}
                subtitle={t('website.checklistSubtitle')}
            />

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {items.map((item) => (
                    <div
                        key={item.title}
                        className="rounded-2xl border border-border/80 bg-white p-6 shadow-xs dark:bg-card"
                    >
                        <CheckCircle2 className="size-6 text-brand-600 dark:text-brand-400" />
                        <h3 className="mt-4 text-base font-bold text-charcoal dark:text-foreground">
                            {item.title}
                        </h3>
                        <p className="mt-1.5 text-sm text-muted-foreground">
                            {item.description}
                        </p>
                    </div>
                ))}
            </div>
        </section>
    );
}
