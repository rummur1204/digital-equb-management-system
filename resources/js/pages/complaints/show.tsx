import { Head, Link, router, setLayoutProps } from '@inertiajs/react';
import {
    CheckCircle2,
    MessageSquare,
    UserRoundCheck,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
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
import type { Complaint } from '@/types/equb';

type Props = {
    complaint: Complaint;
    canManage: boolean;
    assignees: Array<{ id: number; name: string }>;
    statuses: Array<{ value: string; label: string }>;
};

const textareaClass =
    'flex min-h-28 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50';
const selectClass =
    'h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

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

export default function ComplaintShow({
    complaint,
    canManage,
    assignees,
}: Props) {
    const { t } = useTranslation();
    const [assigneeId, setAssigneeId] = useState('');
    const [resolutionNote, setResolutionNote] = useState('');
    const [busy, setBusy] = useState(false);
    const closed = ['resolved', 'rejected'].includes(complaint.status);

    setLayoutProps({
        breadcrumbs: [
            { title: t('nav.complaints'), href: '/complaints' },
            {
                title: complaint.reference,
                href: `/complaints/${complaint.id}`,
            },
        ],
    });

    const post = (path: string, data: Record<string, string>) => {
        setBusy(true);
        router.post(path, data, {
            preserveScroll: true,
            onFinish: () => setBusy(false),
        });
    };

    const submitAssignment = (event: FormEvent) => {
        event.preventDefault();
        if (assigneeId) {
            post(`/complaints/${complaint.id}/assign`, {
                user_id: assigneeId,
            });
        }
    };

    return (
        <>
            <Head title={`${complaint.reference} — ${t('nav.complaints')}`} />

            <PageContainer>
                <PageHeader
                    eyebrow={complaint.reference}
                    title={complaint.subject}
                    description={
                        complaint.group?.name ?? t('modules.complaints.noGroup')
                    }
                    icon={MessageSquare}
                    backHref="/complaints"
                    backLabel={t('nav.complaints')}
                    actions={
                        <>
                            <StatusBadge status={complaint.status} showDot />
                            <Badge variant="outline" className="uppercase">
                                {complaint.priority}
                            </Badge>
                        </>
                    }
                />

                <div className="grid gap-5 lg:grid-cols-3">
                    <div className="space-y-5 lg:col-span-2">
                        <Card className="rounded-2xl border-border/70 shadow-xs">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {t('modules.complaints.details')}
                                </CardTitle>
                                <CardDescription>
                                    {complaint.category} ·{' '}
                                    {new Date(
                                        complaint.created_at,
                                    ).toLocaleString()}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm whitespace-pre-wrap">
                                    {complaint.description}
                                </div>
                                {complaint.evidence_reference && (
                                    <p className="text-xs text-muted-foreground">
                                        {t('modules.complaints.evidence')}:{' '}
                                        <span className="font-mono text-foreground">
                                            {complaint.evidence_reference}
                                        </span>
                                    </p>
                                )}
                                <dl className="grid gap-x-8 sm:grid-cols-2">
                                    <Detail
                                        label={t(
                                            'modules.complaints.submitter',
                                        )}
                                        value={complaint.submitter?.name}
                                    />
                                    <Detail
                                        label={t('modules.complaints.assignee')}
                                        value={complaint.assignee?.name}
                                    />
                                    <Detail
                                        label={t('common.status')}
                                        value={
                                            <StatusBadge
                                                status={complaint.status}
                                            />
                                        }
                                    />
                                    <Detail
                                        label={t('common.date')}
                                        value={
                                            complaint.resolved_at
                                                ? new Date(
                                                      complaint.resolved_at,
                                                  ).toLocaleString()
                                                : '—'
                                        }
                                    />
                                </dl>
                                {complaint.resolution_note && (
                                    <div className="rounded-xl border border-brand-500/30 bg-brand-500/5 p-4 text-sm">
                                        <p className="mb-1 text-xs font-semibold text-brand-700 dark:text-brand-300">
                                            {t(
                                                'modules.complaints.resolutionNote',
                                            )}
                                        </p>
                                        <p className="whitespace-pre-wrap">
                                            {complaint.resolution_note}
                                        </p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {canManage && (
                            <Card className="rounded-2xl border-border/70 shadow-xs">
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        {t('modules.complaints.linkedRefunds')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {(complaint.refunds ?? []).length === 0 ? (
                                        <p className="text-sm text-muted-foreground">
                                            {t(
                                                'modules.complaints.noLinkedRefunds',
                                            )}
                                        </p>
                                    ) : (
                                        <ul className="space-y-2">
                                            {complaint.refunds?.map(
                                                (refund) => (
                                                    <li
                                                        key={refund.id}
                                                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 p-3"
                                                    >
                                                        <span className="font-mono text-xs font-semibold">
                                                            {refund.reference}
                                                        </span>
                                                        <span className="text-sm font-semibold">
                                                            {formatEtb(
                                                                refund.amount,
                                                            )}
                                                        </span>
                                                        <StatusBadge
                                                            status={
                                                                refund.status
                                                            }
                                                        />
                                                        <Button
                                                            asChild
                                                            size="sm"
                                                            variant="ghost"
                                                        >
                                                            <Link
                                                                href={`/refunds/${refund.id}`}
                                                            >
                                                                {t(
                                                                    'common.view',
                                                                )}
                                                            </Link>
                                                        </Button>
                                                    </li>
                                                ),
                                            )}
                                        </ul>
                                    )}
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {canManage && !closed && (
                        <div className="space-y-5">
                            <Card className="rounded-2xl border-border/70 shadow-xs">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <UserRoundCheck className="size-4 text-brand-600" />
                                        {t('modules.complaints.assign')}
                                    </CardTitle>
                                    <CardDescription>
                                        {t(
                                            'modules.complaints.assignDescription',
                                        )}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <form
                                        onSubmit={submitAssignment}
                                        className="space-y-3"
                                    >
                                        <select
                                            aria-label={t(
                                                'modules.complaints.assignee',
                                            )}
                                            className={selectClass}
                                            value={assigneeId}
                                            onChange={(event) =>
                                                setAssigneeId(
                                                    event.target.value,
                                                )
                                            }
                                            required
                                        >
                                            <option value="">
                                                {t(
                                                    'modules.complaints.assignee',
                                                )}
                                            </option>
                                            {assignees.map((assignee) => (
                                                <option
                                                    key={assignee.id}
                                                    value={assignee.id}
                                                >
                                                    {assignee.name}
                                                </option>
                                            ))}
                                        </select>
                                        <Button
                                            type="submit"
                                            size="sm"
                                            variant="outline"
                                            disabled={busy || !assigneeId}
                                            className="w-full"
                                        >
                                            {t('modules.complaints.assign')}
                                        </Button>
                                    </form>
                                </CardContent>
                            </Card>

                            <Card className="rounded-2xl border-border/70 shadow-xs">
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        {t('modules.complaints.review')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <Label htmlFor="resolution_note">
                                        {t('modules.complaints.resolutionNote')}
                                    </Label>
                                    <textarea
                                        id="resolution_note"
                                        className={textareaClass}
                                        value={resolutionNote}
                                        onChange={(event) =>
                                            setResolutionNote(
                                                event.target.value,
                                            )
                                        }
                                        placeholder={t(
                                            'modules.complaints.resolutionPlaceholder',
                                        )}
                                        required
                                    />
                                    <div className="grid grid-cols-2 gap-2">
                                        <Button
                                            size="sm"
                                            disabled={busy || !resolutionNote}
                                            onClick={() =>
                                                post(
                                                    `/complaints/${complaint.id}/resolve`,
                                                    {
                                                        resolution_note:
                                                            resolutionNote,
                                                    },
                                                )
                                            }
                                            className="bg-brand-600 text-white hover:bg-brand-700"
                                        >
                                            <CheckCircle2 className="size-4" />
                                            {t('modules.complaints.resolve')}
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={busy || !resolutionNote}
                                            onClick={() =>
                                                post(
                                                    `/complaints/${complaint.id}/reject`,
                                                    {
                                                        resolution_note:
                                                            resolutionNote,
                                                    },
                                                )
                                            }
                                        >
                                            <XCircle className="size-4" />
                                            {t('modules.complaints.reject')}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {closed && (
                        <Card className="h-fit rounded-2xl border-border/70 shadow-xs">
                            <CardContent className="py-5 text-sm text-muted-foreground">
                                {t('modules.complaints.closedHint')}
                            </CardContent>
                        </Card>
                    )}
                </div>
            </PageContainer>
        </>
    );
}
