import { Head, Link, setLayoutProps } from '@inertiajs/react';
import {
    Award,
    CheckCircle2,
    Clock,
    Eye,
    Hash,
    Info,
    Shield,
    ShieldAlert,
    ShieldCheck,
    Shuffle,
    Users,
    XCircle,
} from 'lucide-react';
import { DataTable } from '@/components/data-table';
import { DetailItem, DetailList } from '@/components/detail-list';
import { LotteryDrum } from '@/components/lottery-drum';
import { formatEtb } from '@/components/money';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { SummaryCard } from '@/components/summary-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { usePermissions } from '@/hooks/use-permissions';
import { useTranslation } from '@/hooks/use-translation';
import type { EqubCycle, EqubGroup, LotteryDraw } from '@/types/equb';

interface EligibleMember {
    id: number;
    full_name: string;
    membership_number: string;
    role: string;
    share_units: number;
    weight: number;
    win_probability: number;
    payout_amount: number;
}

interface LotteryIndexProps {
    view?: 'index';
    group: EqubGroup;
    cycle: EqubCycle | null;
    draws: LotteryDraw[];
    canCommence: boolean;
    commencementBlockedReasons: string[];
    groupPermissions?: string[];
}

interface LotteryPrepareProps {
    view: 'prepare';
    group: EqubGroup;
    cycle: EqubCycle;
    nextSequence: number;
    shareBased: boolean;
    fullShareAmount: number;
    totalShareUnits: number;
    poolAmount: number;
    eligibleMembers: EligibleMember[];
    existingDraws: LotteryDraw[];
}

interface LotteryShowProps {
    view: 'show';
    group: EqubGroup;
    draw: LotteryDraw;
}

type Props = LotteryIndexProps | LotteryPrepareProps | LotteryShowProps;

function LotteryIndex({
    group,
    cycle: _cycle,
    draws,
    canCommence,
    commencementBlockedReasons,
    groupPermissions = [],
}: LotteryIndexProps) {
    const { can } = usePermissions();
    const { t } = useTranslation();
    const canSchedule =
        can('payouts.schedule') ||
        groupPermissions.includes('payouts.schedule');

    const confirmedCount = draws.filter(
        (d) => d.status === 'winner_confirmed',
    ).length;
    const pendingCount = draws.filter((d) => d.status === 'pending').length;

    setLayoutProps({
        breadcrumbs: [
            { title: t('nav.dashboard'), href: '/dashboard' },
            { title: t('nav.equbGroups'), href: '/groups' },
            { title: group.name, href: `/groups/${group.id}` },
            {
                title: t('lottery.title'),
                href: `/groups/${group.id}/lottery`,
            },
        ],
    });

    return (
        <>
            <Head title={`${t('lottery.title')} -- ${group.name}`} />

            <PageContainer>
                <PageHeader
                    title={t('lottery.title')}
                    description={t('lottery.subtitle')}
                    actions={
                        canCommence && canSchedule ? (
                            <Link href={`/groups/${group.id}/lottery/prepare`}>
                                <Button
                                    className="bg-brand-600 text-white hover:bg-brand-700"
                                    size="sm"
                                >
                                    <Shuffle className="mr-1.5 h-4 w-4" />
                                    {t('lottery.conductNextDraw')}
                                </Button>
                            </Link>
                        ) : undefined
                    }
                />

                {/* Commencement gate banner */}
                {!canCommence ? (
                    <div className="rounded-lg border border-rose-500/25 bg-rose-500/8 p-4 dark:border-rose-900/60 dark:bg-rose-950/20">
                        <div className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-rose-900 dark:text-rose-200">
                            <ShieldAlert className="h-5 w-5 shrink-0 text-rose-600" />
                            {t('payouts.commenceBlockedTitle')}
                        </div>
                        <ul className="list-inside list-disc space-y-1 text-xs text-rose-800 dark:text-rose-300">
                            {commencementBlockedReasons.map((r, i) => (
                                <li key={i}>{r}</li>
                            ))}
                        </ul>
                    </div>
                ) : (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/8 p-4 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-200">
                        <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
                        {t('payouts.commencementCheck')}
                    </div>
                )}

                {/* Metrics */}
                <div className="grid w-full gap-4 sm:grid-cols-3">
                    <SummaryCard
                        label={t('lottery.drawsConducted')}
                        value={confirmedCount}
                        hint={t('lottery.winner')}
                        icon={CheckCircle2}
                    />
                    <SummaryCard
                        label={t('lottery.pendingDraws')}
                        value={pendingCount}
                        hint={t('common.pending')}
                        icon={Clock}
                    />
                    <SummaryCard
                        label={t('members.totalMembers')}
                        value={group.max_members}
                        hint={t('nav.equbGroups')}
                        icon={Users}
                    />
                </div>

                {/* Draws list */}
                <Card className="w-full overflow-hidden rounded-lg border border-border/70 shadow-none">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base">
                            {t('lottery.drawHistory')}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        {draws.length === 0 ? (
                            <div className="p-10 text-center text-muted-foreground">
                                <Shuffle className="mx-auto mb-3 h-10 w-10 opacity-30" />
                                <p className="font-semibold">
                                    {t('lottery.noDraws')}
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b bg-muted/40 text-xs text-muted-foreground uppercase">
                                        <tr>
                                            <th className="px-4 py-3">
                                                {t('lottery.drawNumber')}
                                            </th>
                                            <th className="px-4 py-3">
                                                {t('lottery.winner')}
                                            </th>
                                            <th className="px-4 py-3">
                                                {t('lottery.eligibleMembers')}
                                            </th>
                                            <th className="px-4 py-3">
                                                {t('lottery.method')}
                                            </th>
                                            <th className="px-4 py-3">
                                                {t('common.date')}
                                            </th>
                                            <th className="px-4 py-3">
                                                {t('common.status')}
                                            </th>
                                            <th className="px-4 py-3 text-right">
                                                {t('common.actions')}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {draws.map((draw) => (
                                            <tr
                                                key={draw.id}
                                                className="hover:bg-muted/30"
                                            >
                                                <td className="px-4 py-3 font-mono font-bold">
                                                    <span className="inline-flex items-center gap-1">
                                                        <Hash className="h-3.5 w-3.5 text-brand-500" />
                                                        {draw.payout_sequence}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 font-medium">
                                                    {draw.winning_membership
                                                        ?.member_profile
                                                        ?.full_name ?? '--'}
                                                    <div className="font-mono text-xs text-muted-foreground">
                                                        {
                                                            draw
                                                                .winning_membership
                                                                ?.membership_number
                                                        }
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">
                                                    {draw.eligible_count}
                                                </td>
                                                <td className="px-4 py-3 text-xs capitalize">
                                                    {draw.draw_method.replace(
                                                        '_',
                                                        ' ',
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-xs text-muted-foreground">
                                                    {draw.conducted_at
                                                        ? new Date(
                                                              draw.conducted_at,
                                                          ).toLocaleString()
                                                        : '--'}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {draw.status ===
                                                    'winner_confirmed' ? (
                                                        <Badge className="bg-emerald-600 text-white">
                                                            {t(
                                                                'common.completed',
                                                            )}
                                                        </Badge>
                                                    ) : draw.status ===
                                                      'cancelled' ? (
                                                        <Badge variant="destructive">
                                                            {t(
                                                                'payouts.statusCancelled',
                                                            )}
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="outline">
                                                            {t(
                                                                'common.pending',
                                                            )}
                                                        </Badge>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <Link
                                                        href={`/groups/${group.id}/lottery/${draw.id}`}
                                                    >
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            className="h-7 gap-1 text-xs"
                                                        >
                                                            <Eye className="h-3.5 w-3.5" />
                                                            {t('lottery.audit')}
                                                        </Button>
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </PageContainer>
        </>
    );
}

function LotteryPrepare({
    group,
    cycle,
    nextSequence,
    shareBased,
    fullShareAmount,
    totalShareUnits,
    poolAmount,
    eligibleMembers,
    existingDraws,
}: LotteryPrepareProps) {
    setLayoutProps({
        breadcrumbs: [
            { title: 'Dashboard', href: '/dashboard' },
            { title: 'Equb Groups', href: '/groups' },
            { title: group.name, href: `/groups/${group.id}` },
            { title: 'Lottery Draws', href: `/groups/${group.id}/lottery` },
            { title: `Draw #${nextSequence}`, href: '#' },
        ],
    });

    return (
        <>
            <Head title={`Lottery Draw #${nextSequence} -- ${group.name}`} />

            <PageContainer>
                <PageHeader
                    title={`Lottery Draw #${nextSequence}`}
                    description={`${eligibleMembers.length} eligible member${eligibleMembers.length !== 1 ? 's' : ''}${shareBased ? ` · ${totalShareUnits} share tickets` : ''} · ${formatEtb(poolAmount)} round pot${shareBased ? ` · ${formatEtb(fullShareAmount)} per full share` : ''}`}
                />

                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Lottery drum animation - main column */}
                    <div className="lg:col-span-2">
                        <Card className="overflow-hidden">
                            <CardHeader className="border-b border-border/60 pb-3">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Shuffle className="h-5 w-5 text-brand-600" />
                                    Lottery Draw Machine
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-0">
                                <LotteryDrum
                                    groupId={group.id}
                                    payoutSequence={nextSequence}
                                    eligibleMembers={eligibleMembers}
                                />
                            </CardContent>
                        </Card>

                        {/* Exclusion rules */}
                        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                            <p className="mb-2 flex items-center gap-1.5 font-semibold">
                                <Info className="h-4 w-4 text-blue-500" />
                                Eligibility rules applied automatically
                            </p>
                            <div className="grid list-none grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
                                <div className="flex items-start gap-1.5">
                                    <span className="mt-0.5 text-red-400">
                                        x
                                    </span>
                                    <span>
                                        Already received a payout in Cycle #
                                        {cycle.cycle_number}
                                    </span>
                                </div>
                                <div className="flex items-start gap-1.5">
                                    <span className="mt-0.5 text-red-400">
                                        x
                                    </span>
                                    <span>
                                        Has overdue contribution obligation
                                    </span>
                                </div>
                                <div className="flex items-start gap-1.5">
                                    <span className="mt-0.5 text-red-400">
                                        x
                                    </span>
                                    <span>
                                        Current contribution not verified
                                    </span>
                                </div>
                                <div className="flex items-start gap-1.5">
                                    <span className="mt-0.5 text-red-400">
                                        x
                                    </span>
                                    <span>Suspended or withdrawn members</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Side panel - eligible members */}
                    <div className="space-y-4">
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                                    <Users className="h-4 w-4 text-brand-600" />
                                    Eligible Participants (
                                    {eligibleMembers.length})
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-0">
                                {eligibleMembers.length === 0 ? (
                                    <div className="p-6 text-center text-muted-foreground">
                                        <XCircle className="mx-auto mb-2 h-8 w-8 text-red-400" />
                                        <p className="text-sm font-semibold">
                                            No eligible members
                                        </p>
                                        <p className="mt-1 text-xs">
                                            All members may have received a
                                            payout or have outstanding
                                            obligations.
                                        </p>
                                    </div>
                                ) : (
                                    <ul className="max-h-80 divide-y overflow-y-auto">
                                        {eligibleMembers.map((m, i) => (
                                            <li
                                                key={m.id}
                                                className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/30"
                                            >
                                                <span className="w-6 text-right font-mono text-xs text-muted-foreground">
                                                    {i + 1}
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-medium">
                                                        {m.full_name}
                                                    </p>
                                                    <p className="font-mono text-xs text-muted-foreground">
                                                        {m.membership_number}
                                                    </p>
                                                    {shareBased && (
                                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                                            {m.share_units}{' '}
                                                            share
                                                            {m.share_units === 1
                                                                ? ''
                                                                : 's'}{' '}
                                                            ·{' '}
                                                            {m.win_probability}%
                                                            chance ·{' '}
                                                            {formatEtb(
                                                                m.payout_amount,
                                                            )}{' '}
                                                            if drawn
                                                        </p>
                                                    )}
                                                </div>
                                                <Badge
                                                    variant="outline"
                                                    className="text-xs capitalize"
                                                >
                                                    {m.role}
                                                </Badge>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>

                        {/* Previous draws */}
                        {existingDraws.length > 0 && (
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-xs text-muted-foreground">
                                        Previous Draws
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-1.5">
                                    {existingDraws
                                        .slice(-4)
                                        .reverse()
                                        .map((d) => (
                                            <div
                                                key={d.id}
                                                className="flex items-center justify-between text-xs"
                                            >
                                                <span className="font-mono">
                                                    #{d.payout_sequence}
                                                </span>
                                                <span className="ml-2 truncate font-medium">
                                                    {d.winning_membership
                                                        ?.member_profile
                                                        ?.full_name ?? '--'}
                                                </span>
                                                <Badge
                                                    variant="outline"
                                                    className="ml-2 text-[10px]"
                                                >
                                                    Done
                                                </Badge>
                                            </div>
                                        ))}
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </PageContainer>
        </>
    );
}

function LotteryShow({ group, draw }: LotteryShowProps) {
    const evidence = draw.draw_evidence as Record<string, unknown> | null;
    const winner = draw.winning_membership?.member_profile?.full_name;

    setLayoutProps({
        breadcrumbs: [
            { title: 'Dashboard', href: '/dashboard' },
            { title: 'Equb Groups', href: '/groups' },
            { title: group.name, href: `/groups/${group.id}` },
            {
                title: 'Lottery Draws',
                href: `/groups/${group.id}/lottery`,
            },
            { title: `Draw #${draw.payout_sequence}`, href: '#' },
        ],
    });

    return (
        <>
            <Head
                title={`Lottery Draw #${draw.payout_sequence} -- ${group.name}`}
            />

            <PageContainer>
                <PageHeader
                    eyebrow="Lottery audit record"
                    title={`Draw #${draw.payout_sequence}`}
                    description="Immutable draw record."
                    icon={Shuffle}
                    backHref={`/groups/${group.id}/lottery`}
                    backLabel="All lottery draws"
                    actions={<StatusBadge status={draw.status} />}
                />

                <div className="grid gap-5 lg:grid-cols-3">
                    <Card className="border-emerald-300/70 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/20">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Award className="size-5 text-emerald-600" />
                                Winner
                            </CardTitle>
                            <CardDescription>
                                Selected for payout slot #{draw.payout_sequence}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center gap-3">
                                <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-lg font-semibold text-white">
                                    {(winner ?? '?').charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold">
                                        {winner ?? 'No winner recorded'}
                                    </p>
                                    <p className="font-mono text-xs text-muted-foreground">
                                        {draw.winning_membership
                                            ?.membership_number ?? '--'}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Shield className="size-4 text-blue-600" />
                                Draw details
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <DetailList>
                                <DetailItem
                                    label="Method"
                                    value={draw.draw_method?.replace('_', ' ')}
                                />
                                <DetailItem
                                    label="Conducted by"
                                    value={draw.conducted_by_user?.name}
                                />
                                <DetailItem
                                    label="Conducted at"
                                    value={
                                        draw.conducted_at
                                            ? new Date(
                                                  draw.conducted_at,
                                              ).toLocaleString()
                                            : null
                                    }
                                />
                                <DetailItem
                                    label="Witnessed by"
                                    value={
                                        draw.witnessed_by_name
                                            ? `${draw.witnessed_by_name} (${draw.witnessed_by_role})`
                                            : null
                                    }
                                />
                                <DetailItem
                                    label="Eligible participants"
                                    value={draw.eligible_count}
                                />
                            </DetailList>
                        </CardContent>
                    </Card>

                    <Card className="lg:col-span-3">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Hash className="size-4 text-brand-600" />
                                Cryptographic audit evidence
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="rounded-lg border bg-muted/50 p-3">
                                <p className="mb-1 text-[11px] font-medium text-muted-foreground uppercase">
                                    Result hash (SHA-256)
                                </p>
                                <p className="font-mono text-xs break-all">
                                    {draw.result_hash ?? '--'}
                                </p>
                            </div>
                            {draw.random_seed && (
                                <div className="rounded-lg border bg-muted/50 p-3">
                                    <p className="mb-1 text-[11px] font-medium text-muted-foreground uppercase">
                                        Random seed
                                    </p>
                                    <p className="font-mono text-xs break-all">
                                        {draw.random_seed}
                                    </p>
                                </div>
                            )}
                            {evidence && (
                                <details className="rounded-lg border bg-muted/50 p-3">
                                    <summary className="cursor-pointer text-[11px] font-medium text-muted-foreground uppercase">
                                        Draw evidence payload
                                    </summary>
                                    <pre className="mt-2 max-h-64 overflow-auto font-mono text-xs">
                                        {JSON.stringify(evidence, null, 2)}
                                    </pre>
                                </details>
                            )}
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Users className="size-4" />
                            Participants at draw time
                        </CardTitle>
                        <CardDescription>
                            {draw.participants?.length ?? 0} membership records
                            evaluated for eligibility.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="px-0 pb-2 sm:px-6">
                        <DataTable
                            rows={draw.participants ?? []}
                            getRowKey={(p) => p.id}
                            empty={
                                <p className="px-4 py-6 text-sm text-muted-foreground">
                                    No participant records.
                                </p>
                            }
                            columns={[
                                {
                                    key: 'member',
                                    header: 'Member',
                                    mobileLabel: 'Member',
                                    render: (p) => (
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium">
                                                {p.membership?.member_profile
                                                    ?.full_name ??
                                                    `Membership #${p.equb_membership_id}`}
                                            </span>
                                            {p.equb_membership_id ===
                                                draw.winning_membership_id && (
                                                <Badge className="bg-emerald-600 text-[10px] text-white">
                                                    Winner
                                                </Badge>
                                            )}
                                        </div>
                                    ),
                                },
                                {
                                    key: 'membership',
                                    header: 'Membership #',
                                    mobileLabel: 'Membership',
                                    render: (p) => (
                                        <span className="font-mono text-xs">
                                            {p.membership?.membership_number ??
                                                '--'}
                                        </span>
                                    ),
                                },
                                {
                                    key: 'eligible',
                                    header: 'Eligibility',
                                    mobileLabel: 'Eligibility',
                                    render: (p) =>
                                        p.is_eligible ? (
                                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                                <CheckCircle2 className="size-4" />
                                                Eligible
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400">
                                                <XCircle className="size-4" />
                                                Excluded
                                            </span>
                                        ),
                                },
                                {
                                    key: 'reason',
                                    header: 'Exclusion reason',
                                    mobileLabel: 'Reason',
                                    render: (p) => (
                                        <span className="text-xs text-muted-foreground">
                                            {p.exclusion_reason ?? '--'}
                                        </span>
                                    ),
                                },
                            ]}
                        />
                    </CardContent>
                </Card>
            </PageContainer>
        </>
    );
}

export default function LotteryPage(props: Props) {
    if (props.view === 'prepare') {
        return <LotteryPrepare {...props} />;
    }
    if (props.view === 'show') {
        return <LotteryShow {...props} />;
    }
    return <LotteryIndex {...props} />;
}
