import { Head, Link, router, setLayoutProps } from '@inertiajs/react';
import { CheckCircle2, PlayCircle, Receipt, XCircle } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { formatEtb } from '@/components/money';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/use-translation';
import type { Refund } from '@/types/equb';

type Props = {
    refund: Refund;
    canApprove: boolean;
    canProcess: boolean;
    currentUserId: number;
    isSuperAdmin: boolean;
};

const textareaClass =
    'flex min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50';

function Detail({ label, value }: { label: string; value: ReactNode }) {
    return (
        <div className="flex flex-col gap-0.5 border-b border-border/50 py-2 last:border-b-0">
            <dt className="text-[11px] font-medium text-muted-foreground">
                {label}
            </dt>
            <dd className="text-sm font-medium text-foreground">
                {value ?? '—'}
            </dd>
        </div>
    );
}

export default function RefundShow({
    refund,
    canApprove,
    canProcess,
    currentUserId,
    isSuperAdmin,
}: Props) {
    const { t } = useTranslation();
    const [rejectReason, setRejectReason] = useState('');
    const [busy, setBusy] = useState(false);

    setLayoutProps({
        breadcrumbs: [
            { title: t('nav.refunds'), href: '/refunds' },
            {
                title: refund.reference,
                href: `/refunds/${refund.id}`,
            },
        ],
    });

    const post = (path: string, data: Record<string, string> = {}) => {
        setBusy(true);
        router.post(path, data, {
            preserveScroll: true,
            onFinish: () => setBusy(false),
        });
    };

    const selfRequested = refund.requested_by_user_id === currentUserId;
    const selfApproved = refund.approved_by_user_id === currentUserId;

    return (
        <>
            <Head title={`${refund.reference} — ${t('nav.refunds')}`} />

            <PageContainer>
                <PageHeader
                    eyebrow={refund.reference}
                    title={formatEtb(refund.amount)}
                    description={refund.reason}
                    icon={Receipt}
                    backHref="/refunds"
                    backLabel={t('nav.refunds')}
                    actions={<StatusBadge status={refund.status} showDot />}
                />

                <div className="grid gap-5 lg:grid-cols-3">
                    <div className="space-y-5 lg:col-span-2">
                        <Card className="rounded-2xl border-border/70 shadow-xs">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {t('common.details')}
                                </CardTitle>
                                <CardDescription>
                                    {new Date(
                                        refund.created_at,
                                    ).toLocaleString()}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <dl className="grid gap-x-8 sm:grid-cols-2">
                                    <Detail
                                        label={t('modules.refunds.member')}
                                        value={refund.member_profile?.full_name}
                                    />
                                    <Detail
                                        label={t('modules.refunds.group')}
                                        value={refund.group?.name}
                                    />
                                    <Detail
                                        label={t('modules.refunds.source')}
                                        value={
                                            <>
                                                {refund.payment?.reference ??
                                                    refund.complaint
                                                        ?.reference ??
                                                    '—'}
                                                {refund.payout_id && (
                                                    <span className="ml-2 font-mono text-xs text-muted-foreground">
                                                        #{refund.payout_id}
                                                    </span>
                                                )}
                                            </>
                                        }
                                    />
                                    <Detail
                                        label={t(
                                            'modules.complaints.submitter',
                                        )}
                                        value={refund.requester?.name}
                                    />
                                    <Detail
                                        label={t('modules.refunds.approval')}
                                        value={
                                            refund.approver?.name ??
                                            (refund.approved_at
                                                ? new Date(
                                                      refund.approved_at,
                                                  ).toLocaleString()
                                                : '—')
                                        }
                                    />
                                    <Detail
                                        label={t('modules.refunds.processing')}
                                        value={
                                            refund.processor?.name ??
                                            (refund.processed_at
                                                ? new Date(
                                                      refund.processed_at,
                                                  ).toLocaleString()
                                                : '—')
                                        }
                                    />
                                </dl>
                                {refund.notes && (
                                    <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm whitespace-pre-wrap">
                                        {refund.notes}
                                    </div>
                                )}
                                {refund.complaint && (
                                    <Button asChild size="sm" variant="outline">
                                        <Link
                                            href={`/complaints/${refund.complaint.id}`}
                                        >
                                            {t('modules.complaints.details')}
                                        </Link>
                                    </Button>
                                )}
                            </CardContent>
                        </Card>

                        <Card className="rounded-2xl border-border/70 shadow-xs">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {t('modules.refunds.journal')}
                                </CardTitle>
                                <CardDescription>
                                    {t('modules.refunds.description')}
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {!refund.journal_entry ? (
                                    <p className="text-sm text-muted-foreground">
                                        {t('modules.refunds.noJournal')}
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="font-mono text-xs font-semibold">
                                                {
                                                    refund.journal_entry
                                                        .entry_number
                                                }
                                            </span>
                                            <Badge variant="outline">
                                                {new Date(
                                                    refund.journal_entry
                                                        .entry_date,
                                                ).toLocaleDateString()}
                                            </Badge>
                                        </div>
                                        <p className="text-sm text-muted-foreground">
                                            {refund.journal_entry.description}
                                        </p>
                                        <div className="overflow-x-auto rounded-xl border border-border/60">
                                            <table className="w-full text-sm">
                                                <thead className="bg-muted/40 text-left text-xs text-muted-foreground uppercase">
                                                    <tr>
                                                        <th className="px-3 py-2 font-medium">
                                                            {t(
                                                                'common.details',
                                                            )}
                                                        </th>
                                                        <th className="px-3 py-2 text-right font-medium">
                                                            Debit
                                                        </th>
                                                        <th className="px-3 py-2 text-right font-medium">
                                                            Credit
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {(
                                                        refund.journal_entry
                                                            .lines ?? []
                                                    ).map((line) => (
                                                        <tr
                                                            key={line.id}
                                                            className="border-t"
                                                        >
                                                            <td className="px-3 py-2">
                                                                <span className="text-xs font-medium text-muted-foreground">
                                                                    {line
                                                                        .account
                                                                        ?.code ??
                                                                        '—'}
                                                                </span>{' '}
                                                                {line.account
                                                                    ?.name ??
                                                                    line.memo ??
                                                                    '—'}
                                                            </td>
                                                            <td className="px-3 py-2 text-right font-mono tabular-nums">
                                                                {formatEtb(
                                                                    line.debit,
                                                                )}
                                                            </td>
                                                            <td className="px-3 py-2 text-right font-mono tabular-nums">
                                                                {formatEtb(
                                                                    line.credit,
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {refund.status === 'pending' && canApprove && (
                        <div className="space-y-5">
                            <Card className="rounded-2xl border-border/70 shadow-xs">
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        {t('modules.refunds.approval')}
                                    </CardTitle>
                                    <CardDescription>
                                        {t(
                                            'modules.refunds.approvalDescription',
                                        )}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <Button
                                        size="sm"
                                        disabled={
                                            busy ||
                                            (selfRequested && !isSuperAdmin)
                                        }
                                        onClick={() =>
                                            post(
                                                `/refunds/${refund.id}/approve`,
                                            )
                                        }
                                        className="w-full bg-brand-600 text-white hover:bg-brand-700"
                                    >
                                        <CheckCircle2 className="size-4" />
                                        {t('common.approved')}
                                    </Button>
                                    <div className="space-y-2 border-t border-border/60 pt-3">
                                        <Label htmlFor="reject_reason">
                                            {t('modules.refunds.rejectReason')}
                                        </Label>
                                        <textarea
                                            id="reject_reason"
                                            className={textareaClass}
                                            value={rejectReason}
                                            onChange={(event) =>
                                                setRejectReason(
                                                    event.target.value,
                                                )
                                            }
                                            required
                                        />
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={busy || !rejectReason}
                                            onClick={() =>
                                                post(
                                                    `/refunds/${refund.id}/reject`,
                                                    { reason: rejectReason },
                                                )
                                            }
                                            className="w-full"
                                        >
                                            <XCircle className="size-4" />
                                            {t('modules.refunds.reject')}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {refund.status === 'approved' && canProcess && (
                        <Card className="h-fit rounded-2xl border-border/70 shadow-xs">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {t('modules.refunds.processing')}
                                </CardTitle>
                                <CardDescription>
                                    {t('modules.refunds.processingDescription')}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <Button
                                    size="sm"
                                    disabled={
                                        busy || (selfApproved && !isSuperAdmin)
                                    }
                                    onClick={() =>
                                        post(`/refunds/${refund.id}/process`)
                                    }
                                    className="w-full bg-brand-600 text-white hover:bg-brand-700"
                                >
                                    <PlayCircle className="size-4" />
                                    {t('modules.refunds.process')}
                                </Button>
                                {selfApproved && !isSuperAdmin && (
                                    <p className="text-xs text-muted-foreground">
                                        {t('modules.refunds.separationHint')}
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    )}

                    {['processed', 'rejected'].includes(refund.status) && (
                        <Card className="h-fit rounded-2xl border-border/70 shadow-xs">
                            <CardContent className="py-5 text-sm text-muted-foreground">
                                {refund.status === 'processed'
                                    ? t('modules.refunds.processingDescription')
                                    : t('modules.refunds.reject')}
                            </CardContent>
                        </Card>
                    )}
                </div>
            </PageContainer>
        </>
    );
}
