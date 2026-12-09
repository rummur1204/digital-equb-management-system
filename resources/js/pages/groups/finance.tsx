import { Head, Link, setLayoutProps } from '@inertiajs/react';
import {
    AlertTriangle,
    BookOpen,
    CheckCircle,
    ChevronDown,
    ChevronRight,
    DollarSign,
    Layers,
    Scale,
    TrendingDown,
    TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { DataTable } from '@/components/data-table';
import { formatEtb } from '@/components/money';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { SummaryCard } from '@/components/summary-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';
import type { EqubGroup } from '@/types/equb';

interface TrialBalanceRow {
    code: string;
    name: string;
    type: string;
    debit: string;
    credit: string;
}

interface TrialBalance {
    rows: TrialBalanceRow[];
    total_debits: string;
    total_credits: string;
    is_balanced: boolean;
    difference: string;
}

interface JournalEntryLine {
    id: number;
    line_number: number;
    debit: string;
    credit: string;
    memo: string;
    account?: { code: string; name: string };
}

interface JournalEntry {
    id: number;
    entry_number: string;
    entry_date: string;
    description: string;
    source_type: string;
    is_balanced: boolean;
    lines?: JournalEntryLine[];
}

interface LedgerLine {
    id: number;
    line_number: number;
    debit: string;
    credit: string;
    memo: string;
    account?: { code: string; name: string };
}

interface LedgerEntry {
    id: number;
    entry_number: string;
    entry_date: string;
    description: string;
    source_type: string;
    is_balanced: boolean;
    lines: LedgerLine[];
}

interface FinanceIndexProps {
    view?: 'index';
    group: EqubGroup;
    trialBalance: TrialBalance;
    recentEntries: JournalEntry[];
}

interface FinanceLedgerProps {
    view: 'ledger';
    group: EqubGroup;
    ledger: LedgerEntry[];
}

type Props = FinanceIndexProps | FinanceLedgerProps;

const sourceLabel = (type: string) =>
    type
        .split('\\')
        .pop()
        ?.replace(/([A-Z])/g, ' $1')
        .trim() ?? type;

function FinanceIndex({
    group,
    trialBalance,
    recentEntries,
}: FinanceIndexProps) {
    const { t } = useTranslation();

    const totalAssets = trialBalance.rows
        .filter((r) => r.type === 'asset')
        .reduce(
            (sum, r) =>
                sum + parseFloat(r.debit || '0') - parseFloat(r.credit || '0'),
            0,
        );

    const totalLiabilities = trialBalance.rows
        .filter((r) => r.type === 'liability')
        .reduce(
            (sum, r) =>
                sum + parseFloat(r.credit || '0') - parseFloat(r.debit || '0'),
            0,
        );

    setLayoutProps({
        breadcrumbs: [
            { title: t('nav.dashboard'), href: '/dashboard' },
            { title: t('nav.equbGroups'), href: '/groups' },
            { title: group.name, href: `/groups/${group.id}` },
            {
                title: t('finance.title'),
                href: `/groups/${group.id}/finance`,
            },
        ],
    });

    return (
        <>
            <Head title={`${t('finance.title')} -- ${group.name}`} />
            <PageContainer>
                <PageHeader
                    title={t('finance.title')}
                    description={t('finance.subtitle')}
                    actions={
                        <Button asChild>
                            <Link href={`/groups/${group.id}/finance/ledger`}>
                                <BookOpen className="h-4 w-4" />
                                {t('finance.generalLedger')}
                            </Link>
                        </Button>
                    }
                />

                {/* Summary Cards */}
                <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <SummaryCard
                        label={t('finance.totalAssets')}
                        value={formatEtb(totalAssets)}
                        icon={DollarSign}
                        hint="Bank + Cash balances"
                    />
                    <SummaryCard
                        label={t('finance.totalLiabilities')}
                        value={formatEtb(totalLiabilities)}
                        icon={Scale}
                        hint="Funds owed to members"
                    />
                    <SummaryCard
                        label={t('finance.totalDebits')}
                        value={formatEtb(trialBalance.total_debits)}
                        icon={TrendingUp}
                        hint="Sum of all debit entries"
                    />
                    <SummaryCard
                        label={t('common.status')}
                        value={
                            trialBalance.is_balanced
                                ? t('finance.isBalanced')
                                : t('finance.unbalanced')
                        }
                        icon={
                            trialBalance.is_balanced
                                ? CheckCircle
                                : AlertTriangle
                        }
                        hint={
                            trialBalance.is_balanced
                                ? 'Debits = Credits'
                                : `${t('finance.difference')}: ${formatEtb(trialBalance.difference)}`
                        }
                    />
                </div>

                {/* Trial Balance Table */}
                <div className="w-full rounded-2xl border border-border/70 bg-card shadow-none">
                    <div className="border-b px-6 py-4">
                        <h2 className="text-base font-semibold">
                            {t('finance.trialBalance')}
                        </h2>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                            {t('finance.subtitle')}
                        </p>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-muted/40 text-left text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                    <th className="px-6 py-3">
                                        {t('finance.accountCode')}
                                    </th>
                                    <th className="px-6 py-3">
                                        {t('finance.accountName')}
                                    </th>
                                    <th className="px-6 py-3">
                                        {t('finance.accountType')}
                                    </th>
                                    <th className="px-6 py-3 text-right">
                                        {t('finance.debit')} (ETB)
                                    </th>
                                    <th className="px-6 py-3 text-right">
                                        {t('finance.credit')} (ETB)
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {trialBalance.rows.map((row) => (
                                    <tr
                                        key={row.code}
                                        className="transition-colors hover:bg-muted/30"
                                    >
                                        <td className="px-6 py-3 font-mono text-xs text-muted-foreground">
                                            {row.code}
                                        </td>
                                        <td className="px-6 py-3 font-medium">
                                            {row.name}
                                        </td>
                                        <td className="px-6 py-3 capitalize">
                                            <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
                                                {row.type}
                                            </span>
                                        </td>
                                        <td className="px-6 py-3 text-right tabular-nums">
                                            {parseFloat(row.debit) > 0
                                                ? formatEtb(row.debit)
                                                : '--'}
                                        </td>
                                        <td className="px-6 py-3 text-right tabular-nums">
                                            {parseFloat(row.credit) > 0
                                                ? formatEtb(row.credit)
                                                : '--'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="border-t-2 bg-muted/50 font-semibold">
                                    <td
                                        colSpan={3}
                                        className="px-6 py-3 text-sm"
                                    >
                                        {t('common.all').toUpperCase()}
                                    </td>
                                    <td className="px-6 py-3 text-right tabular-nums">
                                        {formatEtb(trialBalance.total_debits)}
                                    </td>
                                    <td className="px-6 py-3 text-right tabular-nums">
                                        {formatEtb(trialBalance.total_credits)}
                                    </td>
                                </tr>
                                {!trialBalance.is_balanced && (
                                    <tr className="bg-destructive/10 text-destructive">
                                        <td
                                            colSpan={3}
                                            className="px-6 py-2 text-xs font-medium"
                                        >
                                            {'⚠ '}
                                            {t('finance.unbalanced')}
                                        </td>
                                        <td
                                            colSpan={2}
                                            className="px-6 py-2 text-right text-xs font-medium"
                                        >
                                            {t('finance.difference')}:{' '}
                                            {formatEtb(trialBalance.difference)}
                                        </td>
                                    </tr>
                                )}
                            </tfoot>
                        </table>
                    </div>
                </div>

                {/* Recent Journal Entries */}
                <div className="w-full rounded-2xl border border-border/70 bg-card shadow-none">
                    <div className="border-b px-6 py-4">
                        <h2 className="text-base font-semibold">
                            {t('finance.recentEntries')}
                        </h2>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                            {t('finance.subtitle')}
                        </p>
                    </div>
                    <div className="divide-y">
                        {recentEntries.length === 0 ? (
                            <div className="px-6 py-10 text-center text-sm text-muted-foreground">
                                {t('finance.noEntries')}
                            </div>
                        ) : (
                            recentEntries.map((entry) => (
                                <div key={entry.id} className="px-6 py-4">
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono text-xs text-muted-foreground">
                                                    {entry.entry_number}
                                                </span>
                                                <span
                                                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                                        entry.is_balanced
                                                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                                            : 'bg-red-100 text-red-700'
                                                    }`}
                                                >
                                                    {entry.is_balanced
                                                        ? t(
                                                              'finance.isBalanced',
                                                          )
                                                        : t(
                                                              'finance.unbalanced',
                                                          )}
                                                </span>
                                            </div>
                                            <p className="mt-0.5 text-sm font-medium">
                                                {entry.description}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {sourceLabel(entry.source_type)}{' '}
                                                •{' '}
                                                {new Date(
                                                    entry.entry_date,
                                                ).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>
                                    {entry.lines && entry.lines.length > 0 && (
                                        <div className="mt-3 overflow-x-auto rounded-lg bg-muted/30 text-xs">
                                            <table className="w-full">
                                                <thead>
                                                    <tr className="text-muted-foreground">
                                                        <th className="px-3 py-2 text-left">
                                                            {t(
                                                                'finance.account',
                                                            )}
                                                        </th>
                                                        <th className="px-3 py-2 text-right">
                                                            {t('finance.debit')}
                                                        </th>
                                                        <th className="px-3 py-2 text-right">
                                                            {t(
                                                                'finance.credit',
                                                            )}
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-muted">
                                                    {entry.lines.map((line) => (
                                                        <tr key={line.id}>
                                                            <td className="px-3 py-1.5">
                                                                {line.account
                                                                    ? `${line.account.code} ${line.account.name}`
                                                                    : '--'}
                                                            </td>
                                                            <td className="px-3 py-1.5 text-right tabular-nums">
                                                                {parseFloat(
                                                                    line.debit,
                                                                ) > 0
                                                                    ? formatEtb(
                                                                          line.debit,
                                                                      )
                                                                    : ''}
                                                            </td>
                                                            <td className="px-3 py-1.5 text-right tabular-nums">
                                                                {parseFloat(
                                                                    line.credit,
                                                                ) > 0
                                                                    ? formatEtb(
                                                                          line.credit,
                                                                      )
                                                                    : ''}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </PageContainer>
        </>
    );
}

function FinanceLedger({ group, ledger }: FinanceLedgerProps) {
    const { t } = useTranslation();
    const [expanded, setExpanded] = useState<Set<number>>(new Set());

    const toggle = (id: number) =>
        setExpanded((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });

    const totalDebits = ledger.reduce(
        (sum, entry) =>
            sum +
            entry.lines.reduce(
                (lineSum, line) => lineSum + Number(line.debit || 0),
                0,
            ),
        0,
    );
    const totalCredits = ledger.reduce(
        (sum, entry) =>
            sum +
            entry.lines.reduce(
                (lineSum, line) => lineSum + Number(line.credit || 0),
                0,
            ),
        0,
    );
    const isBalanced = Math.abs(totalDebits - totalCredits) < 0.005;

    setLayoutProps({
        breadcrumbs: [
            { title: t('nav.dashboard'), href: '/dashboard' },
            { title: t('nav.equbGroups'), href: '/groups' },
            { title: group.name, href: `/groups/${group.id}` },
            {
                title: t('finance.title'),
                href: `/groups/${group.id}/finance`,
            },
            {
                title: t('finance.generalLedger'),
                href: `/groups/${group.id}/finance/ledger`,
            },
        ],
    });

    return (
        <>
            <Head title={`${t('finance.generalLedger')} -- ${group.name}`} />
            <PageContainer size="wide">
                <PageHeader
                    eyebrow="Finance"
                    title={t('finance.generalLedger')}
                    description={t('finance.ledgerDescription', {
                        group: group.name,
                        count: ledger.length,
                    })}
                    icon={Layers}
                    backHref={`/groups/${group.id}/finance`}
                    backLabel={t('finance.title')}
                    actions={
                        <Button
                            variant="outline"
                            onClick={() =>
                                setExpanded(
                                    expanded.size === 0
                                        ? new Set(
                                              ledger.map((entry) => entry.id),
                                          )
                                        : new Set(),
                                )
                            }
                        >
                            {expanded.size === 0
                                ? t('finance.expandAll')
                                : t('finance.collapseAll')}
                        </Button>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <SummaryCard
                        label={t('finance.totalEntries')}
                        value={ledger.length}
                        hint="Journal entries"
                        icon={Layers}
                    />
                    <SummaryCard
                        label={t('finance.totalDebits')}
                        value={formatEtb(totalDebits)}
                        hint="All debits"
                        icon={TrendingUp}
                        tone="brand"
                    />
                    <SummaryCard
                        label={t('finance.totalCredits')}
                        value={formatEtb(totalCredits)}
                        hint="All credits"
                        icon={TrendingDown}
                        tone="neutral"
                    />
                    <SummaryCard
                        label="Trial balance"
                        value={isBalanced ? 'Balanced' : 'Unbalanced'}
                        hint={
                            isBalanced
                                ? 'Debits equal credits'
                                : `Difference ${formatEtb(Math.abs(totalDebits - totalCredits))}`
                        }
                        icon={Scale}
                        tone={isBalanced ? 'brand' : 'danger'}
                    />
                </div>

                <div className="space-y-3">
                    {ledger.length === 0 ? (
                        <Card>
                            <CardContent className="py-12 text-center text-sm text-muted-foreground">
                                {t('finance.noEntries')}
                            </CardContent>
                        </Card>
                    ) : (
                        ledger.map((entry) => {
                            const isOpen = expanded.has(entry.id);
                            const entryDebit = entry.lines.reduce(
                                (sum, line) => sum + Number(line.debit || 0),
                                0,
                            );
                            const entryCredit = entry.lines.reduce(
                                (sum, line) => sum + Number(line.credit || 0),
                                0,
                            );

                            return (
                                <Card key={entry.id} className="gap-0 py-0">
                                    <button
                                        type="button"
                                        onClick={() => toggle(entry.id)}
                                        aria-expanded={isOpen}
                                        className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/30 sm:px-5"
                                    >
                                        {isOpen ? (
                                            <ChevronDown className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                                        ) : (
                                            <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-mono text-xs text-muted-foreground">
                                                    {entry.entry_number}
                                                </span>
                                                <StatusBadge
                                                    status={
                                                        entry.is_balanced
                                                            ? 'verified'
                                                            : 'rejected'
                                                    }
                                                    label={
                                                        entry.is_balanced
                                                            ? t(
                                                                  'finance.isBalanced',
                                                              )
                                                            : t(
                                                                  'finance.unbalanced',
                                                              )
                                                    }
                                                />
                                                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground capitalize">
                                                    {sourceLabel(
                                                        entry.source_type,
                                                    )}
                                                </span>
                                            </div>
                                            <p className="mt-1 truncate text-sm font-medium">
                                                {entry.description}
                                            </p>
                                        </div>
                                        <div className="shrink-0 text-right">
                                            <p className="text-xs text-muted-foreground">
                                                {new Date(
                                                    entry.entry_date,
                                                ).toLocaleDateString()}
                                            </p>
                                            <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums">
                                                {formatEtb(entryDebit)}
                                            </p>
                                        </div>
                                    </button>

                                    {isOpen && (
                                        <div className="border-t px-4 py-3 sm:px-5">
                                            <DataTable
                                                rows={entry.lines}
                                                getRowKey={(line) => line.id}
                                                columns={[
                                                    {
                                                        key: 'line',
                                                        header: '#',
                                                        mobileLabel: 'Line',
                                                        hideOnMobile: true,
                                                        render: (line) => (
                                                            <span className="text-xs text-muted-foreground">
                                                                {
                                                                    line.line_number
                                                                }
                                                            </span>
                                                        ),
                                                    },
                                                    {
                                                        key: 'account',
                                                        header: t(
                                                            'finance.account',
                                                        ),
                                                        mobileLabel:
                                                            t(
                                                                'finance.account',
                                                            ),
                                                        render: (line) => (
                                                            <div>
                                                                <p className="font-mono text-xs text-muted-foreground">
                                                                    {
                                                                        line
                                                                            .account
                                                                            ?.code
                                                                    }
                                                                </p>
                                                                <p className="text-sm">
                                                                    {line
                                                                        .account
                                                                        ?.name ??
                                                                        '--'}
                                                                </p>
                                                            </div>
                                                        ),
                                                    },
                                                    {
                                                        key: 'memo',
                                                        header: t(
                                                            'finance.memo',
                                                        ),
                                                        mobileLabel:
                                                            t('finance.memo'),
                                                        render: (line) => (
                                                            <span className="text-xs text-muted-foreground">
                                                                {line.memo ||
                                                                    '--'}
                                                            </span>
                                                        ),
                                                    },
                                                    {
                                                        key: 'debit',
                                                        header: t(
                                                            'finance.debit',
                                                        ),
                                                        mobileLabel:
                                                            t('finance.debit'),
                                                        render: (line) => (
                                                            <span className="font-mono text-xs tabular-nums">
                                                                {Number(
                                                                    line.debit,
                                                                ) > 0
                                                                    ? formatEtb(
                                                                          line.debit,
                                                                      )
                                                                    : '--'}
                                                            </span>
                                                        ),
                                                    },
                                                    {
                                                        key: 'credit',
                                                        header: t(
                                                            'finance.credit',
                                                        ),
                                                        mobileLabel:
                                                            t('finance.credit'),
                                                        render: (line) => (
                                                            <span className="font-mono text-xs tabular-nums">
                                                                {Number(
                                                                    line.credit,
                                                                ) > 0
                                                                    ? formatEtb(
                                                                          line.credit,
                                                                      )
                                                                    : '--'}
                                                            </span>
                                                        ),
                                                    },
                                                ]}
                                            />
                                            <div className="mt-2 flex flex-wrap items-center justify-end gap-4 text-xs text-muted-foreground">
                                                <span>
                                                    {t('finance.totalDebits')}:{' '}
                                                    <span className="font-mono font-semibold tabular-nums">
                                                        {formatEtb(entryDebit)}
                                                    </span>
                                                </span>
                                                <span>
                                                    {t('finance.totalCredits')}:{' '}
                                                    <span className="font-mono font-semibold tabular-nums">
                                                        {formatEtb(entryCredit)}
                                                    </span>
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                </Card>
                            );
                        })
                    )}
                </div>
            </PageContainer>
        </>
    );
}

export default function FinancePage(props: Props) {
    if (props.view === 'ledger') {
        return <FinanceLedger {...props} />;
    }
    return <FinanceIndex {...props} />;
}
