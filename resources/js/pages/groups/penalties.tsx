import { Head, router, setLayoutProps, useForm } from '@inertiajs/react';
import { AlertTriangle, CheckCircle, Clock, Shield } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { formatEtb } from '@/components/money';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { SummaryCard } from '@/components/summary-card';
import { Button } from '@/components/ui/button';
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
import { useTranslation } from '@/hooks/use-translation';
import type { EqubGroup } from '@/types/equb';

interface PenaltyWaiverRequest {
    id: number;
    penalty_id: number;
    reason: string;
    status: 'pending' | 'approved' | 'rejected';
    reviewer_notes?: string;
    created_at: string;
}

interface Penalty {
    id: number;
    equb_group_id: number;
    reason: string;
    amount: string;
    currency: string;
    status: 'pending' | 'paid' | 'waived';
    assessed_at: string;
    member_profile?: { full_name: string };
    waiver_request?: PenaltyWaiverRequest;
}

interface Summary {
    total: number;
    pending: number;
    paid: number;
    waived: number;
    total_amount: string;
    pending_amount: string;
}

interface Props {
    view?: 'index';
    group: EqubGroup;
    penalties: Penalty[];
    waiverRequests: PenaltyWaiverRequest[];
    summary: Summary;
}

function AssessPenaltiesModal({
    group,
    onClose,
}: {
    group: EqubGroup;
    onClose: () => void;
}) {
    const { t } = useTranslation();
    const form = useForm({
        period_date: new Date().toISOString().slice(0, 10),
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(`/groups/${group.id}/penalties/assess`, {
            onSuccess: () => onClose(),
        });
    };

    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
        >
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{t('penalties.assessPenalties')}</DialogTitle>
                    <DialogDescription>
                        {t('penalties.assessDesc')}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="assessment-period-date">
                            {t('penalties.periodDate')}
                        </Label>
                        <Input
                            id="assessment-period-date"
                            type="date"
                            value={form.data.period_date}
                            onChange={(event) =>
                                form.setData('period_date', event.target.value)
                            }
                        />
                        {form.errors.period_date && (
                            <p className="text-xs text-destructive">
                                {form.errors.period_date}
                            </p>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing
                                ? t('common.loading')
                                : t('penalties.assessPenalties')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function WaiverRequestModal({
    group,
    penalty,
    onClose,
}: {
    group: EqubGroup;
    penalty: Penalty;
    onClose: () => void;
}) {
    const { t } = useTranslation();
    const form = useForm({ reason: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(`/groups/${group.id}/penalties/${penalty.id}/waiver`, {
            onSuccess: () => onClose(),
        });
    };

    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
        >
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{t('penalties.requestWaiver')}</DialogTitle>
                    <DialogDescription>
                        {penalty.member_profile?.full_name} —{' '}
                        {formatEtb(penalty.amount)}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="waiver-reason">
                            {t('penalties.waiverReason')}
                        </Label>
                        <textarea
                            id="waiver-reason"
                            value={form.data.reason}
                            onChange={(event) =>
                                form.setData('reason', event.target.value)
                            }
                            rows={4}
                            placeholder={t('penalties.waiverReason')}
                            className="flex min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-none outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        />
                        {form.errors.reason && (
                            <p className="text-xs text-destructive">
                                {form.errors.reason}
                            </p>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing
                                ? t('common.loading')
                                : t('common.submit')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function ReviewWaiverModal({
    group,
    waiver,
    onClose,
}: {
    group: EqubGroup;
    waiver: PenaltyWaiverRequest;
    onClose: () => void;
}) {
    const { t } = useTranslation();
    const form = useForm({ decision: '', reviewer_notes: '' });

    const submit = (decision: 'approved' | 'rejected') => {
        form.setData('decision', decision);
        form.post(
            `/groups/${group.id}/penalties/waiver-requests/${waiver.id}/review`,
            {
                onSuccess: () => onClose(),
            },
        );
    };

    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
        >
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{t('penalties.reviewWaiver')}</DialogTitle>
                    <DialogDescription>
                        {t('penalties.waiverRequests')} #{waiver.id}
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                    <div className="rounded-lg bg-muted/50 p-4 text-sm">
                        <p className="font-medium text-muted-foreground">
                            {t('penalties.waiverReason')}:
                        </p>
                        <p className="mt-1">{waiver.reason}</p>
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="reviewer-notes">
                            {t('penalties.reviewerNotes')}
                        </Label>
                        <textarea
                            id="reviewer-notes"
                            value={form.data.reviewer_notes}
                            onChange={(event) =>
                                form.setData(
                                    'reviewer_notes',
                                    event.target.value,
                                )
                            }
                            rows={3}
                            placeholder={t('penalties.reviewerNotes')}
                            className="flex min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-none outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        />
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={form.processing}
                            onClick={() => submit('rejected')}
                        >
                            {t('common.rejected')}
                        </Button>
                        <Button
                            type="button"
                            disabled={form.processing}
                            onClick={() => submit('approved')}
                        >
                            {t('common.approved')}
                        </Button>
                    </DialogFooter>
                </div>
            </DialogContent>
        </Dialog>
    );
}

export default function PenaltiesIndex({
    group,
    penalties,
    waiverRequests,
    summary,
}: Props) {
    const { t } = useTranslation();
    const [showAssessModal, setShowAssessModal] = useState(false);
    const [waiverTarget, setWaiverTarget] = useState<Penalty | null>(null);
    const [reviewTarget, setReviewTarget] =
        useState<PenaltyWaiverRequest | null>(null);

    const settle = (penalty: Penalty) => {
        router.post(
            `/groups/${group.id}/penalties/${penalty.id}/settle`,
            { payment_method: 'cash' },
            { preserveScroll: true },
        );
    };

    const statusConfig: Record<
        string,
        { label: string; color: string; icon: ReactNode }
    > = {
        pending: {
            label: t('penalties.pendingPenalties'),
            color: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300',
            icon: <Clock className="h-3 w-3" />,
        },
        paid: {
            label: t('penalties.paidPenalties'),
            color: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400',
            icon: <CheckCircle className="h-3 w-3" />,
        },
        waived: {
            label: t('penalties.waivedPenalties'),
            color: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-950/30 dark:text-blue-400',
            icon: <Shield className="h-3 w-3" />,
        },
    };

    setLayoutProps({
        breadcrumbs: [
            { title: t('nav.dashboard'), href: '/dashboard' },
            { title: t('nav.equbGroups'), href: '/groups' },
            { title: group.name, href: `/groups/${group.id}` },
            {
                title: t('penalties.title'),
                href: `/groups/${group.id}/penalties`,
            },
        ],
    });

    return (
        <>
            <Head title={`${t('penalties.title')} -- ${group.name}`} />
            {showAssessModal && (
                <AssessPenaltiesModal
                    group={group}
                    onClose={() => setShowAssessModal(false)}
                />
            )}
            {waiverTarget && (
                <WaiverRequestModal
                    group={group}
                    penalty={waiverTarget}
                    onClose={() => setWaiverTarget(null)}
                />
            )}
            {reviewTarget && (
                <ReviewWaiverModal
                    group={group}
                    waiver={reviewTarget}
                    onClose={() => setReviewTarget(null)}
                />
            )}

            <PageContainer>
                <PageHeader
                    title={t('penalties.title')}
                    description={t('penalties.subtitle')}
                    actions={
                        <Button onClick={() => setShowAssessModal(true)}>
                            <AlertTriangle className="h-4 w-4" />
                            {t('penalties.assessPenalties')}
                        </Button>
                    }
                />

                {/* Summary */}
                <div className="grid w-full grid-cols-2 gap-4 lg:grid-cols-4">
                    <SummaryCard
                        label={t('penalties.totalPenalties')}
                        value={String(summary.total)}
                        icon={AlertTriangle}
                        hint={`${formatEtb(summary.total_amount)} total`}
                    />
                    <SummaryCard
                        label={t('penalties.pendingPenalties')}
                        value={String(summary.pending)}
                        icon={Clock}
                        hint={`${formatEtb(summary.pending_amount)} outstanding`}
                    />
                    <SummaryCard
                        label={t('penalties.paidPenalties')}
                        value={String(summary.paid)}
                        icon={CheckCircle}
                        hint="Fully settled"
                    />
                    <SummaryCard
                        label={t('penalties.waivedPenalties')}
                        value={String(summary.waived)}
                        icon={Shield}
                        hint="Approved waivers"
                    />
                </div>

                {/* Penalties Table */}
                <div className="w-full overflow-hidden rounded-2xl border border-border/70 bg-card shadow-none">
                    <div className="border-b px-6 py-4">
                        <h2 className="text-base font-semibold">
                            {t('penalties.penaltiesList')}
                        </h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-muted/40 text-left text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                    <th className="px-6 py-3">
                                        {t('members.fullName')}
                                    </th>
                                    <th className="px-6 py-3">
                                        {t('common.reason')}
                                    </th>
                                    <th className="px-6 py-3">
                                        {t('common.amount')}
                                    </th>
                                    <th className="px-6 py-3">
                                        {t('common.status')}
                                    </th>
                                    <th className="px-6 py-3">
                                        {t('penalties.assessedAt')}
                                    </th>
                                    <th className="px-6 py-3">
                                        {t('common.actions')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {penalties.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-6 py-10 text-center text-muted-foreground"
                                        >
                                            {t('penalties.noPenalties')}
                                        </td>
                                    </tr>
                                ) : (
                                    penalties.map((penalty) => {
                                        const sc = statusConfig[penalty.status];
                                        return (
                                            <tr
                                                key={penalty.id}
                                                className="hover:bg-muted/20"
                                            >
                                                <td className="px-6 py-3 font-medium">
                                                    {penalty.member_profile
                                                        ?.full_name ?? '--'}
                                                </td>
                                                <td className="max-w-xs px-6 py-3 text-muted-foreground">
                                                    {penalty.reason}
                                                </td>
                                                <td className="px-6 py-3 font-semibold tabular-nums">
                                                    {formatEtb(penalty.amount)}
                                                </td>
                                                <td className="px-6 py-3">
                                                    <span
                                                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${sc?.color}`}
                                                    >
                                                        {sc?.icon}
                                                        {sc?.label}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-3 text-xs text-muted-foreground">
                                                    {new Date(
                                                        penalty.assessed_at,
                                                    ).toLocaleDateString()}
                                                </td>
                                                <td className="px-6 py-3">
                                                    {penalty.status ===
                                                        'pending' && (
                                                        <div className="flex flex-wrap gap-2">
                                                            {!penalty.waiver_request && (
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() =>
                                                                        setWaiverTarget(
                                                                            penalty,
                                                                        )
                                                                    }
                                                                >
                                                                    {t(
                                                                        'penalties.requestWaiver',
                                                                    )}
                                                                </Button>
                                                            )}
                                                            <ConfirmDialog
                                                                trigger={
                                                                    <Button
                                                                        type="button"
                                                                        size="sm"
                                                                        className="bg-brand-600 text-white hover:bg-brand-700"
                                                                    >
                                                                        {t(
                                                                            'penalties.settlePenalty',
                                                                        )}
                                                                    </Button>
                                                                }
                                                                title={t(
                                                                    'penalties.settlePenalty',
                                                                )}
                                                                description={`Settle penalty of ${formatEtb(penalty.amount)} for ${penalty.member_profile?.full_name ?? '—'}?`}
                                                                confirmLabel={t(
                                                                    'common.confirm',
                                                                )}
                                                                destructive={
                                                                    false
                                                                }
                                                                onConfirm={() =>
                                                                    settle(
                                                                        penalty,
                                                                    )
                                                                }
                                                            />
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Pending Waiver Requests */}
                {waiverRequests.filter((w) => w.status === 'pending').length >
                    0 && (
                    <div className="w-full overflow-hidden rounded-2xl border border-border/70 bg-card shadow-none">
                        <div className="border-b px-6 py-4">
                            <h2 className="text-base font-semibold">
                                {t('penalties.waiverRequests')}
                            </h2>
                            <p className="mt-0.5 text-sm text-muted-foreground">
                                {t('penalties.makerCheckerWaiver')}
                            </p>
                        </div>
                        <div className="divide-y">
                            {waiverRequests
                                .filter((w) => w.status === 'pending')
                                .map((w) => (
                                    <div
                                        key={w.id}
                                        className="flex items-center justify-between px-6 py-4"
                                    >
                                        <div>
                                            <p className="text-sm font-medium">
                                                {t('penalties.waiverRequests')}{' '}
                                                #{w.id}
                                            </p>
                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                {t('common.date')}:{' '}
                                                {new Date(
                                                    w.created_at,
                                                ).toLocaleDateString()}
                                            </p>
                                            <p className="mt-1 text-sm">
                                                {w.reason}
                                            </p>
                                        </div>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => setReviewTarget(w)}
                                        >
                                            <Shield className="h-3 w-3" />
                                            {t('common.review')}
                                        </Button>
                                    </div>
                                ))}
                        </div>
                    </div>
                )}
            </PageContainer>
        </>
    );
}
