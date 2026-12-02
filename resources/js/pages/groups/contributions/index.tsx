import { Head, Link, router, setLayoutProps } from '@inertiajs/react';
import {
    Award,
    Calendar,
    CircleCheck,
    CircleX,
    Play,
    Shield,
    TriangleAlert,
} from 'lucide-react';
import React from 'react';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { SummaryCard } from '@/components/summary-card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePermissions } from '@/hooks/use-permissions';
import { useTranslation } from '@/hooks/use-translation';
import type {
    ContributionPeriod,
    EqubGroup,
    MemberStatusBoard,
} from '@/types/equb';

interface Props {
    group: EqubGroup;
    periods: ContributionPeriod[];
    statusBoard: MemberStatusBoard;
}

export default function ContributionsIndex({
    group,
    periods,
    statusBoard,
}: Props) {
    const { can } = usePermissions();
    const { t } = useTranslation();

    const handleGeneratePeriods = () => {
        router.post(`/groups/${group.id}/contributions/generate`);
    };

    setLayoutProps({
        breadcrumbs: [
            { title: t('nav.dashboard'), href: '/dashboard' },
            { title: t('nav.equbGroups'), href: '/groups' },
            { title: group.name, href: `/groups/${group.id}` },
            {
                title: t('contributions.title'),
                href: `/groups/${group.id}/contributions`,
            },
        ],
    });

    return (
        <>
            <Head title={`${t('contributions.title')} -- ${group.name}`} />

            <PageContainer>
                <PageHeader
                    title={t('contributions.title')}
                    description={t('contributions.subtitle')}
                    actions={
                        <div className="flex gap-2">
                            <Link
                                href={`/groups/${group.id}/contributions/status-board`}
                            >
                                <Button variant="outline" size="sm">
                                    <Shield className="mr-1.5 h-4 w-4 text-emerald-600" />
                                    {t('contributions.statusBoard')}
                                </Button>
                            </Link>
                            {periods.length === 0 &&
                                can('contributions.generate') && (
                                    <Button
                                        onClick={handleGeneratePeriods}
                                        className="bg-brand-600 text-white hover:bg-brand-700"
                                        size="sm"
                                    >
                                        <Play className="mr-1.5 h-4 w-4" />
                                        {t('contributions.generatePeriods')}
                                    </Button>
                                )}
                        </div>
                    }
                />

                {/* Member Status Overview */}
                <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <SummaryCard
                        label={t('contributions.greenStatus')}
                        value={statusBoard.green}
                        hint={t('contributions.greenDesc')}
                        icon={CircleCheck}
                        tone="brand"
                    />
                    <SummaryCard
                        label={t('contributions.redStatus')}
                        value={statusBoard.red}
                        hint={t('contributions.redDesc')}
                        icon={CircleX}
                        tone="neutral"
                    />
                    <SummaryCard
                        label={t('contributions.blueStatus')}
                        value={statusBoard.blue}
                        hint={t('contributions.blueDesc')}
                        icon={Award}
                        tone="brand"
                    />
                    <SummaryCard
                        label={t('contributions.overdueWarning')}
                        value={statusBoard.overdue}
                        hint={t('contributions.statusOverdue')}
                        icon={TriangleAlert}
                        tone="warning"
                    />
                </div>

                {/* Periods Table */}
                <Card className="w-full rounded-2xl border border-border/70 shadow-none">
                    <CardHeader>
                        <CardTitle className="flex items-center justify-between text-base">
                            <span>
                                {t('contributions.periodNumber')} (
                                {periods.length})
                            </span>
                            <span className="text-xs font-normal text-muted-foreground">
                                {t('common.amount')}:{' '}
                                {Number(
                                    group.active_rule?.contribution_amount ?? 0,
                                ).toLocaleString()}{' '}
                                ETB &bull;{' '}
                                {group.active_rule?.contribution_frequency}
                            </span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        {periods.length === 0 ? (
                            <div className="p-8 text-center">
                                <Calendar className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
                                <p className="font-semibold">
                                    {t('common.empty')}
                                </p>
                                <p className="mb-4 text-sm text-muted-foreground">
                                    {t('contributions.subtitle')}
                                </p>
                                {can('contributions.generate') && (
                                    <Button
                                        onClick={handleGeneratePeriods}
                                        className="bg-brand-600 text-white hover:bg-brand-700"
                                    >
                                        <Play className="mr-1.5 h-4 w-4" />
                                        {t('contributions.generatePeriods')}
                                    </Button>
                                )}
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b bg-muted/40 text-xs font-medium text-muted-foreground uppercase">
                                        <tr>
                                            <th className="px-4 py-3">#</th>
                                            <th className="px-4 py-3">
                                                {t(
                                                    'contributions.periodNumber',
                                                )}
                                            </th>
                                            <th className="px-4 py-3">
                                                {t('common.amount')}
                                            </th>
                                            <th className="px-4 py-3">
                                                {t('contributions.dueDate')}
                                            </th>
                                            <th className="px-4 py-3">
                                                {t('common.status')}
                                            </th>
                                            <th className="px-4 py-3">
                                                {t('deposits.verifiedMembers')}
                                            </th>
                                            <th className="px-4 py-3 text-right">
                                                {t('common.actions')}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {periods.map((period) => (
                                            <tr
                                                key={period.id}
                                                className="hover:bg-muted/30"
                                            >
                                                <td className="px-4 py-3 font-mono text-xs">
                                                    {period.sequence}
                                                </td>
                                                <td className="px-4 py-3 font-medium">
                                                    {period.label}
                                                </td>
                                                <td className="px-4 py-3 font-mono">
                                                    {Number(
                                                        period.amount_due_snapshot,
                                                    ).toLocaleString()}{' '}
                                                    ETB
                                                    {Number(
                                                        period.total_share_units_snapshot ??
                                                            0,
                                                    ) > 0 && (
                                                        <div className="text-[11px] font-normal text-muted-foreground">
                                                            per full share
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-xs">
                                                    {period.due_on}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <Badge
                                                        variant={
                                                            period.status ===
                                                            'open'
                                                                ? 'default'
                                                                : 'outline'
                                                        }
                                                        className="capitalize"
                                                    >
                                                        {period.status}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3 text-xs">
                                                    {period.verified_count ?? 0}{' '}
                                                    /{' '}
                                                    {period.total_obligations_count ??
                                                        0}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <Link
                                                        href={`/groups/${group.id}/contributions/periods/${period.id}`}
                                                    >
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-8 text-xs"
                                                        >
                                                            {t(
                                                                'deposits.viewObligations',
                                                            )}{' '}
                                                            &rarr;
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
