import { Head, Link, setLayoutProps } from '@inertiajs/react';
import {
    ArrowRight,
    ArrowUpRight,
    CircleDot,
    Clock3,
    Compass,
    Coins,
    Plus,
    ScrollText,
    ShieldCheck,
    UserCircle,
    UserCheck,
    Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { formatEtb } from '@/components/money';
import { PageContainer } from '@/components/page-container';
import { StatusBadge } from '@/components/status-badge';
import { SummaryCard } from '@/components/summary-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePermissions } from '@/hooks/use-permissions';
import { useTranslation } from '@/hooks/use-translation';

type Metric = { key: string; label: string; value: number; hint: string };
type RecentGroup = {
    id: number;
    name: string;
    group_code: string;
    status: string;
    status_label: string;
    max_members: number;
    active_members_count: number;
    contribution_amount: number;
    contribution_frequency: string;
};
type RecentMember = {
    id: number;
    member_number: string;
    full_name: string;
    phone: string;
    status: string;
    kyc_status: string;
    created_at: string;
};
type Props = {
    metrics: Metric[];
    recentGroups?: RecentGroup[];
    recentMembers?: RecentMember[];
    account: {
        name: string;
        email: string;
        roles: string[];
        status: string;
        status_label: string;
        last_login_at: string | null;
        two_factor_enabled: boolean;
    };
};

const METRIC_CONFIG: Record<
    string,
    {
        icon: LucideIcon;
        tone: 'brand' | 'neutral';
    }
> = {
    groups: { icon: CircleDot, tone: 'brand' },
    members: { icon: Users, tone: 'neutral' },
    users: { icon: ShieldCheck, tone: 'neutral' },
    audit: { icon: ScrollText, tone: 'brand' },
};

function formatLastLogin(value: string | null): string {
    if (!value) {
        return 'First session';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return 'Recently';
    }

    return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function QuickAction({
    href,
    icon: Icon,
    title,
    description,
}: {
    href: string;
    icon: LucideIcon;
    title: string;
    description: string;
}) {
    return (
        <Link
            href={href}
            className="group flex items-start gap-3 rounded-xl border border-border/70 bg-card p-4 transition-colors hover:border-brand-200 hover:bg-brand-50/30 focus-visible:border-brand-300 dark:hover:border-brand-500/30 dark:hover:bg-brand-500/5"
        >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                <Icon className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">{title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                    {description}
                </p>
            </div>
            <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-600" />
        </Link>
    );
}

export default function Dashboard({
    metrics,
    recentGroups = [],
    recentMembers = [],
    account,
}: Props) {
    const { can } = usePermissions();
    const { t } = useTranslation();
    const hour = new Date().getHours();
    const greeting =
        hour < 12
            ? 'Good morning'
            : hour < 17
              ? 'Good afternoon'
              : 'Good evening';
    const firstName = account.name.split(' ')[0] || account.name;

    setLayoutProps({
        breadcrumbs: [{ title: 'Dashboard', href: '/dashboard' }],
    });

    const canViewGroups = can('groups.view');
    const canViewMembers = can('members.view');

    return (
        <>
            <Head title={t('nav.dashboard')} />
            <PageContainer size="wide" className="space-y-6">
                {/* Account header */}
                <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-charcoal px-6 py-6 text-white shadow-sm sm:px-8 sm:py-7">
                    <div className="absolute inset-y-0 left-0 w-1 bg-brand-600" />
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <p className="text-xs font-semibold tracking-[0.14em] text-brand-400 uppercase">
                                Personal workspace
                            </p>
                            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                                {greeting}, {firstName}
                            </h1>
                            <p className="mt-1.5 text-sm text-white/65">
                                {t('dashboard.subtitle')}
                            </p>
                        </div>
                        <div className="grid gap-2 text-sm sm:grid-cols-3 lg:min-w-[420px]">
                            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                                <p className="text-[10px] font-semibold tracking-wider text-white/45 uppercase">
                                    Account
                                </p>
                                <p className="mt-1 flex items-center gap-1.5 font-medium">
                                    <span className="size-1.5 rounded-full bg-brand-400" />
                                    {account.status_label}
                                </p>
                            </div>
                            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                                <p className="text-[10px] font-semibold tracking-wider text-white/45 uppercase">
                                    Last login
                                </p>
                                <p className="mt-1 flex items-center gap-1.5 font-medium">
                                    <Clock3 className="size-3.5 text-white/50" />
                                    {formatLastLogin(account.last_login_at)}
                                </p>
                            </div>
                            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                                <p className="text-[10px] font-semibold tracking-wider text-white/45 uppercase">
                                    Security
                                </p>
                                <p className="mt-1 flex items-center gap-1.5 font-medium">
                                    <ShieldCheck className="size-3.5 text-white/50" />
                                    {account.two_factor_enabled
                                        ? '2FA enabled'
                                        : '2FA off'}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick actions */}
                <section aria-labelledby="quick-actions-heading">
                    <div className="mb-3 flex items-center justify-between">
                        <h2
                            id="quick-actions-heading"
                            className="text-sm font-semibold text-foreground"
                        >
                            Quick actions
                        </h2>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <QuickAction
                            href="/groups"
                            icon={Compass}
                            title="Groups"
                            description="Browse, join, or manage circles in one place."
                        />
                        {can('groups.create') && (
                            <QuickAction
                                href="/groups/create"
                                icon={Plus}
                                title="Create a circle"
                                description="Set your own rules and contribution amount."
                            />
                        )}
                        <QuickAction
                            href="/settings/profile"
                            icon={UserCircle}
                            title="Profile settings"
                            description="Keep your account details up to date."
                        />
                    </div>
                </section>

                {/* Metrics */}
                {metrics.length > 0 && (
                    <section aria-label="Workspace metrics">
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            {metrics.map((metric) => {
                                const config = METRIC_CONFIG[metric.key] ?? {
                                    icon: CircleDot,
                                    tone: 'brand' as const,
                                };
                                return (
                                    <SummaryCard
                                        key={metric.key}
                                        label={metric.label}
                                        value={metric.value.toLocaleString()}
                                        hint={metric.hint}
                                        icon={config.icon}
                                        tone={config.tone}
                                    />
                                );
                            })}
                        </div>
                    </section>
                )}

                {/* Recent activity */}
                <div className="grid gap-6 xl:grid-cols-5">
                    {canViewGroups && (
                        <Card className="border-border/70 shadow-xs xl:col-span-3">
                            <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border/70">
                                <div>
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <CircleDot className="size-4 text-brand-600" />
                                        {t('nav.equbGroups')}
                                    </CardTitle>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        {t('groups.description')}
                                    </p>
                                </div>
                                <Link
                                    href="/groups"
                                    className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-800 dark:text-brand-400"
                                >
                                    {t('dashboard.viewAllGroups')}
                                    <ArrowUpRight className="size-3.5" />
                                </Link>
                            </CardHeader>
                            <CardContent className="p-0">
                                {recentGroups.length === 0 ? (
                                    <div className="p-5">
                                        <EmptyState
                                            title={t(
                                                'dashboard.noRecentGroups',
                                            )}
                                            description="Create or join a circle to see it here."
                                            action={
                                                <Button asChild size="sm">
                                                    <Link href="/groups/create">
                                                        <Plus className="size-3.5" />
                                                        Create group
                                                    </Link>
                                                </Button>
                                            }
                                        />
                                    </div>
                                ) : (
                                    <ul className="divide-y divide-border/60">
                                        {recentGroups.map((group) => (
                                            <li
                                                key={group.id}
                                                className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
                                            >
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-sm font-bold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                                                        {group.name
                                                            .charAt(0)
                                                            .toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="truncate text-sm font-semibold text-foreground">
                                                                {group.name}
                                                            </span>
                                                            <span className="font-mono text-[11px] text-muted-foreground">
                                                                {
                                                                    group.group_code
                                                                }
                                                            </span>
                                                        </div>
                                                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                                            <span className="inline-flex items-center gap-1.5">
                                                                <Coins className="size-3.5 text-brand-600" />
                                                                <span className="font-medium text-foreground">
                                                                    {formatEtb(
                                                                        group.contribution_amount,
                                                                    )}
                                                                </span>
                                                                /
                                                                {
                                                                    group.contribution_frequency
                                                                }
                                                            </span>
                                                            <span className="inline-flex items-center gap-1.5">
                                                                <Users className="size-3.5" />
                                                                {
                                                                    group.active_members_count
                                                                }
                                                                /
                                                                {
                                                                    group.max_members
                                                                }
                                                                members
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                                                    <StatusBadge
                                                        status={group.status}
                                                        label={
                                                            group.status_label
                                                        }
                                                    />
                                                    <Button
                                                        asChild
                                                        size="sm"
                                                        variant="ghost"
                                                    >
                                                        <Link
                                                            href={`/groups/${group.id}`}
                                                        >
                                                            {t('common.view')}
                                                            <ArrowRight className="size-3.5" />
                                                        </Link>
                                                    </Button>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>
                    )}

                    {canViewMembers && (
                        <Card className="border-border/70 shadow-xs xl:col-span-2">
                            <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border/70">
                                <div>
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <UserCheck className="size-4 text-brand-600" />
                                        {t('nav.members')}
                                    </CardTitle>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        {t('members.subtitle')}
                                    </p>
                                </div>
                                <Link
                                    href="/members"
                                    className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-800 dark:text-brand-400"
                                >
                                    {t('dashboard.viewAllMembers')}
                                    <ArrowUpRight className="size-3.5" />
                                </Link>
                            </CardHeader>
                            <CardContent className="p-0">
                                {recentMembers.length === 0 ? (
                                    <div className="p-5">
                                        <EmptyState
                                            title={t(
                                                'dashboard.noRecentMembers',
                                            )}
                                        />
                                    </div>
                                ) : (
                                    <ul className="divide-y divide-border/60">
                                        {recentMembers.map((member) => (
                                            <li
                                                key={member.id}
                                                className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-muted/30"
                                            >
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground">
                                                        {member.full_name
                                                            .charAt(0)
                                                            .toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-semibold text-foreground">
                                                            {member.full_name}
                                                        </p>
                                                        <div className="mt-1 flex flex-wrap items-center gap-2">
                                                            <StatusBadge
                                                                status={
                                                                    member.kyc_status
                                                                }
                                                                label={
                                                                    member.kyc_status ===
                                                                    'verified'
                                                                        ? 'Verified'
                                                                        : 'Unverified'
                                                                }
                                                            />
                                                            <span className="font-mono text-[11px] text-muted-foreground">
                                                                {member.phone}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <Button
                                                    asChild
                                                    size="sm"
                                                    variant="ghost"
                                                >
                                                    <Link
                                                        href={`/members/${member.id}`}
                                                    >
                                                        {t('common.view')}
                                                    </Link>
                                                </Button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>
                    )}
                </div>
            </PageContainer>
        </>
    );
}
