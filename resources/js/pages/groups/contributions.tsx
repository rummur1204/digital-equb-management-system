import { Head, Link, router, setLayoutProps } from '@inertiajs/react';
import {
    AlertTriangle,
    Award,
    Calendar,
    CheckCircle2,
    ChevronLeft,
    CircleCheck,
    CircleX,
    Clock,
    CreditCard,
    DollarSign,
    Play,
    Shield,
    ShieldCheck,
    TriangleAlert,
    XCircle,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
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
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePermissions } from '@/hooks/use-permissions';
import { useTranslation } from '@/hooks/use-translation';
import type {
    ContributionObligation,
    ContributionPeriod,
    EqubGroup,
    MemberStatusBoard,
    Payment,
} from '@/types/equb';

interface ContributionsIndexProps {
    view?: 'index';
    group: EqubGroup;
    periods: ContributionPeriod[];
    statusBoard: MemberStatusBoard;
}

interface ContributionPeriodShowProps {
    view: 'period-show';
    group: EqubGroup;
    period: ContributionPeriod;
    obligations: ContributionObligation[];
    currentUserId: number;
    isSuperAdmin?: boolean;
}

interface MemberStatusBoardProps {
    view: 'status-board';
    group: EqubGroup;
    statusBoard: MemberStatusBoard;
    periods: ContributionPeriod[];
}

type Props =
    | ContributionsIndexProps
    | ContributionPeriodShowProps
    | MemberStatusBoardProps;

const PAYMENT_METHODS = [
    { value: 'bank_transfer', label: 'Bank transfer' },
    { value: 'mobile_money', label: 'Mobile money (Telebirr / CBE Birr)' },
    { value: 'cash', label: 'Cash on hand' },
    { value: 'cheque', label: 'Cheque' },
];

function RecordPaymentDialog({
    obligation,
    group,
    defaultAmount,
    onClose,
}: {
    obligation: ContributionObligation;
    group: EqubGroup;
    defaultAmount: string;
    onClose: () => void;
}) {
    const [amount, setAmount] = useState(defaultAmount);
    const [method, setMethod] = useState('bank_transfer');
    const [reference, setReference] = useState('');
    const [paidOn, setPaidOn] = useState(
        new Date().toISOString().split('T')[0],
    );
    const [notes, setNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        router.post(
            `/groups/${group.id}/contributions/obligations/${obligation.id}/pay`,
            { amount, method, reference, paid_on: paidOn, notes },
            {
                onFinish: () => {
                    setSubmitting(false);
                    onClose();
                },
            },
        );
    };

    return (
        <Dialog open onOpenChange={(v) => !v && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-base">
                        <CreditCard className="size-5 text-emerald-600" />
                        Record contribution
                    </DialogTitle>
                    <DialogDescription>
                        {obligation.member_profile?.full_name} · Preferred:{' '}
                        {formatEtb(obligation.amount_due)}. You can contribute
                        any preferred amount this round.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="space-y-1.5">
                        <Label htmlFor="c-amount">Amount (ETB)</Label>
                        <Input
                            id="c-amount"
                            type="number"
                            step="0.01"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            required
                            className="font-mono"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="c-method">Payment method</Label>
                        <select
                            id="c-method"
                            value={method}
                            onChange={(e) => setMethod(e.target.value)}
                            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-none outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        >
                            {PAYMENT_METHODS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="c-ref">
                            Reference / transaction ID
                        </Label>
                        <Input
                            id="c-ref"
                            placeholder="e.g. FT2608... or Telebirr ID"
                            value={reference}
                            onChange={(e) => setReference(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="c-date">Date paid</Label>
                        <Input
                            id="c-date"
                            type="date"
                            value={paidOn}
                            onChange={(e) => setPaidOn(e.target.value)}
                            required
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="c-notes">Notes</Label>
                        <Input
                            id="c-notes"
                            placeholder="Optional"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </div>
                    <DialogFooter className="gap-2 pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={submitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={submitting}
                            className="bg-brand-600 text-white hover:bg-brand-700"
                        >
                            {submitting ? 'Recording...' : 'Record payment'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function VerifyPaymentDialog({
    payment,
    group,
    onClose,
}: {
    payment: Payment;
    group: EqubGroup;
    onClose: () => void;
}) {
    const [decision, setDecision] = useState<'verified' | 'rejected'>(
        'verified',
    );
    const [reason, setReason] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        router.post(
            `/groups/${group.id}/contributions/payments/${payment.id}/verify`,
            { decision, reason },
            {
                onFinish: () => {
                    setSubmitting(false);
                    onClose();
                },
            },
        );
    };

    return (
        <Dialog open onOpenChange={(v) => !v && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-base">
                        <ShieldCheck className="size-5 text-blue-600" />
                        Verify contribution
                    </DialogTitle>
                    <DialogDescription>
                        {formatEtb(payment.amount)} ·{' '}
                        {payment.method?.replace('_', ' ')}
                        {payment.reference && ` · Ref: ${payment.reference}`}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() => setDecision('verified')}
                            className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-medium transition-colors ${
                                decision === 'verified'
                                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40'
                                    : 'border-border text-muted-foreground hover:border-emerald-400'
                            }`}
                        >
                            <CheckCircle2 className="size-4" /> Verify
                        </button>
                        <button
                            type="button"
                            onClick={() => setDecision('rejected')}
                            className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-medium transition-colors ${
                                decision === 'rejected'
                                    ? 'border-red-500 bg-red-50 text-red-700 dark:bg-red-950/40'
                                    : 'border-border text-muted-foreground hover:border-red-400'
                            }`}
                        >
                            <XCircle className="size-4" /> Reject
                        </button>
                    </div>
                    {decision === 'rejected' && (
                        <div className="space-y-1.5">
                            <Label htmlFor="c-reason">Rejection reason</Label>
                            <Input
                                id="c-reason"
                                placeholder="Explain why this payment is rejected"
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                required
                            />
                        </div>
                    )}
                    {decision === 'verified' && (
                        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                            Verifying posts a double-entry ledger entry and
                            issues a receipt. This cannot be undone; reversals
                            create a new entry.
                        </div>
                    )}
                    <DialogFooter className="gap-2 pt-1">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={submitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={submitting}
                            className={
                                decision === 'verified'
                                    ? 'bg-brand-600 text-white hover:bg-brand-700'
                                    : 'bg-red-600 text-white hover:bg-red-700'
                            }
                        >
                            {submitting
                                ? 'Saving...'
                                : decision === 'verified'
                                  ? 'Confirm verification'
                                  : 'Confirm rejection'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function ContributionsIndex({
    group,
    periods,
    statusBoard,
}: ContributionsIndexProps) {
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

function ContributionPeriodShow({
    group,
    period,
    obligations,
}: ContributionPeriodShowProps) {
    const { can } = usePermissions();

    const [payingObligation, setPayingObligation] =
        useState<ContributionObligation | null>(null);
    const [verifyingPayment, setVerifyingPayment] = useState<Payment | null>(
        null,
    );

    const handleGenerateObligations = () => {
        router.post(
            `/groups/${group.id}/contributions/periods/${period.id}/obligations`,
        );
    };

    const verifiedCount = obligations.filter(
        (o) => o.status === 'verified',
    ).length;
    const submittedCount = obligations.filter(
        (o) => o.status === 'submitted',
    ).length;
    const pendingCount = obligations.filter(
        (o) => o.status === 'pending' || o.status === 'overdue',
    ).length;
    const potCollected = obligations
        .filter((o) => o.status === 'verified')
        .reduce((sum, o) => sum + Number(o.amount_paid), 0);
    const shareBasedPeriod = Number(period.total_share_units_snapshot ?? 0) > 0;

    setLayoutProps({
        breadcrumbs: [
            { title: 'Dashboard', href: '/dashboard' },
            { title: 'Equb Groups', href: '/groups' },
            { title: group.name, href: `/groups/${group.id}` },
            {
                title: 'Contributions',
                href: `/groups/${group.id}/contributions`,
            },
            { title: period.label, href: '#' },
        ],
    });

    return (
        <>
            <Head title={`${period.label} -- ${group.name}`} />

            <PageContainer>
                <PageHeader
                    eyebrow="Contributions"
                    title={period.label}
                    description={
                        shareBasedPeriod
                            ? `${formatEtb(period.amount_due_snapshot)} per full share · ${period.total_share_units_snapshot} shares · Due ${period.due_on}`
                            : `${formatEtb(period.amount_due_snapshot)} per member · Due ${period.due_on}`
                    }
                    icon={DollarSign}
                    backHref={`/groups/${group.id}/contributions`}
                    backLabel="All contribution periods"
                    actions={
                        <>
                            <StatusBadge status={period.status} />
                            {obligations.length === 0 &&
                                can('contributions.generate') && (
                                    <Button
                                        onClick={handleGenerateObligations}
                                        size="sm"
                                        className="bg-brand-600 text-white hover:bg-brand-700"
                                    >
                                        <Play className="size-4" />
                                        Generate obligations
                                    </Button>
                                )}
                        </>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <SummaryCard
                        label="Verified"
                        value={verifiedCount}
                        hint="Payments confirmed"
                        icon={CheckCircle2}
                        tone="brand"
                    />
                    <SummaryCard
                        label="Under review"
                        value={submittedCount}
                        hint="Awaiting verification"
                        icon={Clock}
                        tone="neutral"
                    />
                    <SummaryCard
                        label="Pending / overdue"
                        value={pendingCount}
                        hint="Not yet paid"
                        icon={DollarSign}
                        tone="neutral"
                    />
                    <SummaryCard
                        label="Pot collected"
                        value={formatEtb(potCollected)}
                        hint="From verified payments only"
                        icon={Award}
                        tone="neutral"
                    />
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
                            <span>
                                Member obligations ({obligations.length})
                            </span>
                            <span className="flex items-center gap-3 text-[11px] font-normal text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <span className="inline-block size-2 rounded-full bg-emerald-500" />
                                    Verified
                                </span>
                                <span className="flex items-center gap-1">
                                    <span className="inline-block size-2 rounded-full bg-blue-500" />
                                    Under review
                                </span>
                                <span className="flex items-center gap-1">
                                    <span className="inline-block size-2 rounded-full bg-slate-400" />
                                    Pending
                                </span>
                            </span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="px-0 pb-2 sm:px-6">
                        <DataTable
                            rows={obligations}
                            getRowKey={(o) => o.id}
                            empty={
                                <EmptyState
                                    title="No obligations generated yet"
                                    description="Generate obligations to create payment requirements for all active members."
                                    action={
                                        can('contributions.generate') ? (
                                            <Button
                                                onClick={
                                                    handleGenerateObligations
                                                }
                                                size="sm"
                                                className="bg-brand-600 text-white hover:bg-brand-700"
                                            >
                                                <Play className="size-4" />
                                                Generate obligations
                                            </Button>
                                        ) : undefined
                                    }
                                />
                            }
                            columns={[
                                {
                                    key: 'member',
                                    header: 'Member',
                                    mobileLabel: 'Member',
                                    render: (o) => (
                                        <div>
                                            <div className="text-sm font-semibold">
                                                {o.member_profile?.full_name ??
                                                    '--'}
                                            </div>
                                            <div className="font-mono text-xs text-muted-foreground">
                                                {
                                                    o.membership
                                                        ?.membership_number
                                                }
                                            </div>
                                        </div>
                                    ),
                                },
                                {
                                    key: 'role',
                                    header: 'Role',
                                    mobileLabel: 'Role',
                                    hideOnMobile: true,
                                    render: (o) => (
                                        <span className="text-xs text-muted-foreground capitalize">
                                            {o.membership?.role}
                                        </span>
                                    ),
                                },
                                {
                                    key: 'shares',
                                    header: 'Shares',
                                    mobileLabel: 'Shares',
                                    hideOnMobile: !shareBasedPeriod,
                                    render: (o) => (
                                        <span className="font-mono text-sm text-muted-foreground">
                                            {o.share_units_snapshot}
                                        </span>
                                    ),
                                },
                                {
                                    key: 'due',
                                    header: 'Amount due',
                                    mobileLabel: 'Due',
                                    render: (o) => (
                                        <span className="font-mono text-sm font-medium">
                                            {formatEtb(o.amount_due)}
                                        </span>
                                    ),
                                },
                                {
                                    key: 'paid',
                                    header: 'Paid',
                                    mobileLabel: 'Paid',
                                    render: (o) => (
                                        <span className="font-mono text-sm text-emerald-600 dark:text-emerald-400">
                                            {formatEtb(o.amount_paid)}
                                        </span>
                                    ),
                                },
                                {
                                    key: 'status',
                                    header: 'Status',
                                    mobileLabel: 'Status',
                                    render: (o) => (
                                        <StatusBadge status={o.status} />
                                    ),
                                },
                                {
                                    key: 'payment',
                                    header: 'Payment info',
                                    mobileLabel: 'Payment',
                                    render: (o) => {
                                        const payment =
                                            o.allocations?.[0]?.payment;

                                        if (!payment) {
                                            return (
                                                <span className="text-xs text-muted-foreground">
                                                    --
                                                </span>
                                            );
                                        }

                                        return (
                                            <div className="space-y-0.5 text-xs">
                                                <div className="font-medium capitalize">
                                                    {payment.method?.replace(
                                                        '_',
                                                        ' ',
                                                    )}
                                                </div>
                                                {payment.reference && (
                                                    <div className="font-mono text-[11px] text-muted-foreground">
                                                        {payment.reference}
                                                    </div>
                                                )}
                                                <div className="text-[11px] text-muted-foreground">
                                                    {payment.submitted_by
                                                        ?.name ?? 'Staff'}{' '}
                                                    · {payment.paid_on}
                                                </div>
                                            </div>
                                        );
                                    },
                                },
                                {
                                    key: 'actions',
                                    header: '',
                                    className: 'text-right',
                                    cellClassName: 'text-right',
                                    render: (o) => {
                                        const canRecord =
                                            o.status === 'pending' &&
                                            can('contributions.record');

                                        return (
                                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                                                {canRecord && (
                                                    <Button
                                                        size="sm"
                                                        className="bg-brand-600 text-white hover:bg-brand-700"
                                                        onClick={() =>
                                                            setPayingObligation(
                                                                o,
                                                            )
                                                        }
                                                    >
                                                        <CreditCard className="size-3.5" />
                                                        Contribute
                                                    </Button>
                                                )}
                                            </div>
                                        );
                                    },
                                },
                            ]}
                        />
                    </CardContent>
                </Card>
            </PageContainer>

            {payingObligation && (
                <RecordPaymentDialog
                    obligation={payingObligation}
                    group={group}
                    defaultAmount={payingObligation.amount_due}
                    onClose={() => setPayingObligation(null)}
                />
            )}
            {verifyingPayment && (
                <VerifyPaymentDialog
                    payment={verifyingPayment}
                    group={group}
                    onClose={() => setVerifyingPayment(null)}
                />
            )}
        </>
    );
}

function MemberStatusBoardPage({
    group,
    statusBoard,
    periods: _periods,
}: MemberStatusBoardProps) {
    const { t } = useTranslation();
    const [filterColor, setFilterColor] = useState<
        'all' | 'green' | 'red' | 'blue' | 'neutral'
    >('all');

    const filteredMembers = statusBoard.members.filter((m) => {
        if (filterColor === 'all') return true;
        return m.color === filterColor;
    });

    setLayoutProps({
        breadcrumbs: [
            { title: t('nav.dashboard'), href: '/dashboard' },
            { title: t('nav.equbGroups'), href: '/groups' },
            { title: group.name, href: `/groups/${group.id}` },
            {
                title: t('contributions.title'),
                href: `/groups/${group.id}/contributions`,
            },
            {
                title: t('contributions.statusBoard'),
                href: `/groups/${group.id}/contributions/status-board`,
            },
        ],
    });

    return (
        <>
            <Head
                title={`${t('contributions.statusBoard')} -- ${group.name}`}
            />

            <PageContainer>
                <PageHeader
                    title={t('contributions.statusBoardTitle')}
                    description={t('contributions.statusBoardDesc', {
                        group: group.name,
                    })}
                    actions={
                        <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                                {t('common.all')}: {statusBoard.total_active}
                            </Badge>
                            <Link href={`/groups/${group.id}/contributions`}>
                                <Button variant="outline" size="sm">
                                    <ChevronLeft className="mr-1 h-4 w-4" />
                                    {t('contributions.backToContributions')}
                                </Button>
                            </Link>
                        </div>
                    }
                />

                {/* 4 Main Color KPI Cards */}
                <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div
                        onClick={() =>
                            setFilterColor(
                                filterColor === 'green' ? 'all' : 'green',
                            )
                        }
                        className={`cursor-pointer rounded-xl border p-5 transition-all ${
                            filterColor === 'green'
                                ? 'bg-emerald-50 ring-2 ring-emerald-500 dark:bg-emerald-950/40'
                                : 'border-emerald-200 bg-emerald-50/50 hover:border-emerald-300 dark:border-emerald-900 dark:bg-emerald-950/20'
                        }`}
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="inline-block size-2.5 rounded-xs bg-emerald-500" />
                                    GREEN
                                </span>
                            </span>
                            <Badge className="bg-emerald-600 text-[10px] text-white">
                                {t('contributions.eligible')}
                            </Badge>
                        </div>
                        <div className="mt-3 text-3xl font-extrabold text-emerald-700 dark:text-emerald-100">
                            {statusBoard.green}
                        </div>
                        <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                            {t('contributions.greenDesc')}
                        </p>
                    </div>

                    <div
                        onClick={() =>
                            setFilterColor(
                                filterColor === 'red' ? 'all' : 'red',
                            )
                        }
                        className={`cursor-pointer rounded-xl border p-5 transition-all ${
                            filterColor === 'red'
                                ? 'bg-rose-50 ring-2 ring-rose-500 dark:bg-rose-950/40'
                                : 'border-rose-200 bg-rose-50/50 hover:border-rose-300 dark:border-rose-900 dark:bg-rose-950/20'
                        }`}
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-rose-800 dark:text-rose-200">
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="inline-block size-2.5 rounded-xs bg-rose-500" />
                                    RED
                                </span>
                            </span>
                            <Badge className="bg-rose-600 text-[10px] text-white">
                                {t('contributions.ineligible')}
                            </Badge>
                        </div>
                        <div className="mt-3 text-3xl font-extrabold text-rose-700 dark:text-rose-100">
                            {statusBoard.red}
                        </div>
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                            {t('contributions.redDesc')}
                        </p>
                    </div>

                    <div
                        onClick={() =>
                            setFilterColor(
                                filterColor === 'blue' ? 'all' : 'blue',
                            )
                        }
                        className={`cursor-pointer rounded-xl border p-5 transition-all ${
                            filterColor === 'blue'
                                ? 'bg-blue-50 ring-2 ring-blue-500 dark:bg-blue-950/40'
                                : 'border-blue-200 bg-blue-50/50 hover:border-blue-300 dark:border-blue-900 dark:bg-blue-950/20'
                        }`}
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-blue-800 dark:text-blue-200">
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="inline-block size-2.5 rounded-xs bg-blue-500" />
                                    BLUE
                                </span>
                            </span>
                            <Badge className="bg-blue-600 text-[10px] text-white">
                                {t('contributions.recipient')}
                            </Badge>
                        </div>
                        <div className="mt-3 text-3xl font-extrabold text-blue-700 dark:text-blue-100">
                            {statusBoard.blue}
                        </div>
                        <p className="mt-1 text-xs text-blue-600 dark:text-blue-400">
                            {t('contributions.blueDesc')}
                        </p>
                    </div>

                    <div
                        onClick={() =>
                            setFilterColor(
                                filterColor === 'neutral' ? 'all' : 'neutral',
                            )
                        }
                        className={`cursor-pointer rounded-xl border p-5 transition-all ${
                            filterColor === 'neutral'
                                ? 'bg-slate-100 ring-2 ring-slate-400 dark:bg-slate-800/60'
                                : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900/20'
                        }`}
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="inline-block size-2.5 rounded-xs bg-muted-foreground/40" />
                                    N/A
                                </span>
                            </span>
                            <Badge variant="outline" className="text-[10px]">
                                {t('contributions.neutral')}
                            </Badge>
                        </div>
                        <div className="mt-3 text-3xl font-extrabold text-slate-600 dark:text-slate-300">
                            {statusBoard.neutral ?? 0}
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {t('contributions.neutralDesc')}
                        </p>
                    </div>
                </div>

                {/* Overdue Alert banner if any */}
                {statusBoard.overdue > 0 && (
                    <div className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
                        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                        <div className="text-sm">
                            <p className="font-semibold text-amber-900 dark:text-amber-200">
                                {t('contributions.overdueWarning')} (
                                {statusBoard.overdue})
                            </p>
                            <p className="text-amber-800 dark:text-amber-300">
                                {t('contributions.statusOverdue')}
                            </p>
                        </div>
                    </div>
                )}

                {/* Member Grid */}
                <Card className="w-full">
                    <CardHeader className="flex flex-row items-center justify-between pb-3">
                        <div>
                            <CardTitle className="text-base">
                                {t('contributions.enrolledMembers')}
                            </CardTitle>
                            <CardDescription>
                                {filteredMembers.length} {t('common.details')}{' '}
                                {filterColor !== 'all'
                                    ? `(${filterColor.toUpperCase()})`
                                    : ''}
                            </CardDescription>
                        </div>
                        {filterColor !== 'all' && (
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setFilterColor('all')}
                                className="text-xs"
                            >
                                {t('contributions.clearFilter')}
                            </Button>
                        )}
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b bg-muted/40 text-xs font-medium text-muted-foreground uppercase">
                                    <tr>
                                        <th className="px-4 py-3">
                                            {t('common.status')}
                                        </th>
                                        <th className="px-4 py-3">
                                            {t('members.fullName')}
                                        </th>
                                        <th className="px-4 py-3">Role</th>
                                        <th className="px-4 py-3">
                                            {t('common.status')}
                                        </th>
                                        <th className="px-4 py-3">
                                            {t('contributions.overdueWarning')}
                                        </th>
                                        <th className="px-4 py-3 text-right">
                                            {t('common.actions')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {filteredMembers.map((member) => (
                                        <tr
                                            key={member.membership_id}
                                            className="hover:bg-muted/30"
                                        >
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={`h-3.5 w-3.5 rounded-full ${
                                                            member.color ===
                                                            'green'
                                                                ? 'bg-emerald-500 ring-2 ring-emerald-200'
                                                                : member.color ===
                                                                    'red'
                                                                  ? 'bg-rose-500 ring-2 ring-rose-200'
                                                                  : member.color ===
                                                                      'blue'
                                                                    ? 'bg-blue-500 ring-2 ring-blue-200'
                                                                    : 'bg-slate-400 ring-2 ring-slate-200'
                                                        }`}
                                                    />
                                                    <span className="text-xs font-semibold uppercase">
                                                        {member.color}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 font-medium">
                                                <div>{member.full_name}</div>
                                                <div className="font-mono text-xs text-muted-foreground">
                                                    {member.membership_number}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-xs capitalize">
                                                {member.role}
                                            </td>
                                            <td className="px-4 py-3 text-xs">
                                                {member.label}
                                            </td>
                                            <td className="px-4 py-3">
                                                {member.is_overdue ? (
                                                    <Badge
                                                        variant="destructive"
                                                        className="text-xs"
                                                    >
                                                        {'⚠ '}
                                                        {t(
                                                            'contributions.overdue',
                                                        ).toUpperCase()}
                                                    </Badge>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">
                                                        &mdash;
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <Link
                                                    href={`/members/${member.member_profile_id}`}
                                                >
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-7 text-xs"
                                                    >
                                                        {t(
                                                            'contributions.profile',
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
                    </CardContent>
                </Card>
            </PageContainer>
        </>
    );
}

export default function ContributionsPage(props: Props) {
    if (props.view === 'period-show') {
        return <ContributionPeriodShow {...props} />;
    }
    if (props.view === 'status-board') {
        return <MemberStatusBoardPage {...props} />;
    }
    return <ContributionsIndex {...props} />;
}
