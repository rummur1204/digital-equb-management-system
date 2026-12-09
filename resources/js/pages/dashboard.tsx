import { Head, Link, setLayoutProps } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    ArrowUpRight,
    CircleDot,
    Coins,
    Plus,
    ScrollText,
    ShieldAlert,
    ShieldCheck,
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
type NextAction = { label: string; hint: string; href: string };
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
type MyShareTeam = {
    group_id: number;
    group_name: string;
    base_amount: number;
    my_share_units: number;
    my_contribution_amount: number;
    team_number: number;
    team_total_shares: number;
    team_total_contribution: number;
    is_complete: boolean;
    partners: Array<{
        membership_id: number;
        full_name: string;
        share_units: number;
        contribution_amount: number;
    }>;
};

type Props = {
    metrics: Metric[];
    recentGroups?: RecentGroup[];
    recentMembers?: RecentMember[];
    canManageGroups: boolean;
    nextAction: NextAction;
    myShareTeams?: MyShareTeam[];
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

export default function Dashboard({
    metrics,
    recentGroups = [],
    recentMembers = [],
    canManageGroups,
    nextAction,
    myShareTeams = [],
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

    const attentionItems: Array<{
        key: string;
        title: string;
        href: string;
        actionLabel: string;
        tone: 'warning' | 'danger';
    }> = [];

    if (!account.two_factor_enabled) {
        attentionItems.push({
            key: 'two-factor',
            title: 'Two-factor authentication is not enabled',
            href: '/settings/security',
            actionLabel: 'Review security',
            tone: 'warning',
        });
    }

    return (
        <>
            <Head title={t('nav.dashboard')} />
            <PageContainer size="wide" className="space-y-6">
                {/* Account header */}
                <div>
                    <p className="text-xs font-semibold tracking-[0.14em] text-brand-700 uppercase dark:text-brand-300">
                        Personal workspace
                    </p>
                    <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                        {greeting}, {firstName}
                    </h1>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                        {t('dashboard.subtitle')}
                    </p>
                </div>

                {/* One clear next step */}
                <section aria-labelledby="next-action-heading">
                    <div className="flex flex-col gap-4 rounded-2xl border border-brand-500/30 bg-brand-50/60 p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-brand-500/20 dark:bg-brand-500/5">
                        <div className="min-w-0">
                            <p className="text-xs font-semibold tracking-[0.14em] text-brand-700 uppercase dark:text-brand-300">
                                Next step
                            </p>
                            <h2
                                id="next-action-heading"
                                className="mt-1.5 text-xl font-semibold tracking-tight text-foreground"
                            >
                                {nextAction.label}
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {nextAction.hint}
                            </p>
                        </div>
                        <Button
                            asChild
                            className="h-11 shrink-0 bg-brand-600 px-5 text-white shadow-none hover:bg-brand-700"
                        >
                            <Link href={nextAction.href}>
                                Continue
                                <ArrowRight className="size-4" />
                            </Link>
                        </Button>
                    </div>
                </section>

                {/* Needs attention */}
                <section aria-labelledby="needs-attention-heading">
                    <div className="mb-3 flex items-center justify-between">
                        <h2
                            id="needs-attention-heading"
                            className="text-sm font-semibold text-foreground"
                        >
                            Needs attention
                        </h2>
                    </div>
                    {(canManageGroups || canViewMembers) &&
                    attentionItems.length > 0 ? (
                        <div className="grid gap-3 lg:grid-cols-2">
                            {attentionItems.map((item) => (
                                <div
                                    key={item.key}
                                    className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-xs sm:flex-row sm:items-start sm:justify-between"
                                >
                                    <div className="flex min-w-0 items-start gap-3">
                                        <div
                                            className={
                                                item.tone === 'danger'
                                                    ? 'flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-700 ring-1 ring-red-100 dark:bg-red-500/10 dark:text-red-400 dark:ring-red-500/20'
                                                    : 'flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800 ring-1 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/20'
                                            }
                                        >
                                            {item.tone === 'danger' ? (
                                                <ShieldAlert className="size-5" />
                                            ) : (
                                                <AlertTriangle className="size-5" />
                                            )}
                                        </div>
                                        <p className="text-sm font-medium text-foreground">
                                            {item.title}
                                        </p>
                                    </div>
                                    <Button
                                        asChild
                                        variant="outline"
                                        size="sm"
                                        className="shrink-0"
                                    >
                                        <Link href={item.href}>
                                            {item.actionLabel}
                                            <ArrowRight className="size-3.5" />
                                        </Link>
                                    </Button>
                                </div>
                            ))}
                        </div>
                    ) : canManageGroups || canViewMembers ? (
                        <div className="rounded-2xl border border-border/70 bg-card px-5 py-4 text-sm text-muted-foreground shadow-xs">
                            <div className="flex items-center gap-2">
                                <ShieldCheck className="size-4 text-brand-600" />
                                <span>
                                    No immediate attention items from your
                                    current workspace data.
                                </span>
                            </div>
                        </div>
                    ) : null}
                </section>

                {/* Metrics are operational context for staff only. */}
                {canManageGroups && metrics.length > 0 && (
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

                {/* Member Fractional Share Teams */}
                {myShareTeams.length > 0 && (
                    <Card className="border-border/70 shadow-xs">
                        <CardHeader className="border-b border-border/70">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Users className="size-4 text-brand-600" />
                                My Share Teams
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-4 p-5 md:grid-cols-2">
                            {myShareTeams.map((team) => (
                                <div
                                    key={`${team.group_id}-${team.team_number}`}
                                    className="rounded-xl border border-border/70 bg-muted/20 p-4"
                                >
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                        <div>
                                            <Link
                                                href={`/groups/${team.group_id}`}
                                                className="text-sm font-semibold hover:underline"
                                            >
                                                {team.group_name}
                                            </Link>
                                            <p className="text-xs text-muted-foreground">
                                                Team #{team.team_number} ·{' '}
                                                {team.team_total_shares.toFixed(
                                                    2,
                                                )}{' '}
                                                / 1.00 share (
                                                {team.team_total_contribution.toLocaleString()}{' '}
                                                ETB)
                                            </p>
                                        </div>
                                        <span className="rounded-full border border-border/60 bg-background px-2 py-0.5 text-[11px] font-medium">
                                            {team.is_complete
                                                ? 'Complete Team'
                                                : 'Pending Partners'}
                                        </span>
                                    </div>
                                    <div className="space-y-1.5 border-t border-border/60 pt-2 text-xs">
                                        <div className="flex items-center justify-between font-semibold">
                                            <span>You</span>
                                            <span className="font-mono">
                                                {team.my_share_units.toFixed(2)}{' '}
                                                ·{' '}
                                                {team.my_contribution_amount.toLocaleString()}{' '}
                                                ETB
                                            </span>
                                        </div>
                                        {team.partners.map((p) => (
                                            <div
                                                key={p.membership_id}
                                                className="flex items-center justify-between text-muted-foreground"
                                            >
                                                <span>{p.full_name}</span>
                                                <span className="font-mono">
                                                    {p.share_units.toFixed(2)} ·{' '}
                                                    {p.contribution_amount.toLocaleString()}{' '}
                                                    ETB
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                )}

                {/* Recent activity */}
                <div className="grid gap-6 xl:grid-cols-5">
                    {canViewGroups && (
                        <Card className="border-border/70 shadow-xs xl:col-span-3">
                            <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border/70">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <CircleDot className="size-4 text-brand-600" />
                                    {canManageGroups
                                        ? t('nav.equbGroups')
                                        : 'Groups to join'}
                                </CardTitle>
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
                                                can('groups.create') ? (
                                                    <Button asChild size="sm">
                                                        <Link href="/groups/create">
                                                            <Plus className="size-3.5" />
                                                            Create group
                                                        </Link>
                                                    </Button>
                                                ) : undefined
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
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <UserCheck className="size-4 text-brand-600" />
                                    {t('nav.members')}
                                </CardTitle>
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
