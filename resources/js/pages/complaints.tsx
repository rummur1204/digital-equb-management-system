import { Head, Link, router, setLayoutProps, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    Eye,
    MessageSquare,
    Plus,
    Send,
    UserRoundCheck,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { DataTable } from '@/components/data-table';
import InputError from '@/components/input-error';
import { formatEtb } from '@/components/money';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/use-translation';
import { formString } from '@/lib/form-data';
import type { Paginated } from '@/types';
import type { Complaint } from '@/types/equb';

type Option = { value: string; label: string };

type ComplaintsIndexProps = {
    complaints: Paginated<Complaint>;
    filters: { search: string; status: string };
    canManage: boolean;
};

type CreateComplaintProps = {
    groups: Array<{ id: number; name: string }>;
    categories: Option[];
    priorities: Option[];
};

type ComplaintShowProps = {
    complaint: Complaint;
    canManage: boolean;
    assignees: Array<{ id: number; name: string }>;
    statuses: Array<{ value: string; label: string }>;
};

type ComplaintsProps =
    | ({ view: 'index' } & ComplaintsIndexProps)
    | ({ view: 'create' } & CreateComplaintProps)
    | ({ view: 'show' } & ComplaintShowProps);

const STATUSES = ['open', 'in_review', 'resolved', 'rejected'];

const createTextareaClass =
    'flex min-h-36 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50';
const createSelectClass =
    'h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

const showTextareaClass =
    'flex min-h-28 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50';
const showSelectClass =
    'h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

function ComplaintsIndex({ complaints, filters }: ComplaintsIndexProps) {
    const { t } = useTranslation();

    setLayoutProps({
        breadcrumbs: [{ title: t('nav.complaints'), href: '/complaints' }],
    });

    const applyFilters = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);

        router.get(
            '/complaints',
            {
                search: formString(form.get('search')),
                status: formString(form.get('status')),
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <>
            <Head title={t('nav.complaints')} />

            <PageContainer>
                <PageHeader
                    title={t('modules.complaints.title')}
                    description={t('modules.complaints.description')}
                    icon={MessageSquare}
                    actions={
                        <Button asChild size="sm">
                            <Link href="/complaints/create">
                                <Plus className="size-4" />
                                {t('modules.complaints.new')}
                            </Link>
                        </Button>
                    }
                />

                <form
                    onSubmit={applyFilters}
                    className="grid gap-3 rounded-xl border border-border/70 bg-card p-4 sm:grid-cols-3"
                >
                    <Input
                        name="search"
                        defaultValue={filters.search}
                        placeholder={t('common.search')}
                        aria-label={t('common.search')}
                    />
                    <select
                        name="status"
                        defaultValue={filters.status}
                        aria-label={t('common.status')}
                        className="h-10 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                        <option value="">{t('common.all')}</option>
                        {STATUSES.map((status) => (
                            <option key={status} value={status}>
                                {status.replaceAll('_', ' ')}
                            </option>
                        ))}
                    </select>
                    <Button type="submit" variant="secondary" size="sm">
                        {t('common.filter')}
                    </Button>
                </form>

                <div className="rounded-xl border border-border/70 bg-card p-4">
                    <DataTable
                        rows={complaints.data}
                        getRowKey={(complaint) => complaint.id}
                        columns={[
                            {
                                key: 'reference',
                                header: t('modules.complaints.reference'),
                                mobileLabel: t('modules.complaints.reference'),
                                render: (complaint) => (
                                    <span className="font-mono text-xs font-semibold">
                                        {complaint.reference}
                                    </span>
                                ),
                            },
                            {
                                key: 'subject',
                                header: t('modules.complaints.subject'),
                                mobileLabel: t('modules.complaints.subject'),
                                render: (complaint) => (
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium">
                                            {complaint.subject}
                                        </p>
                                        <p className="truncate text-xs text-muted-foreground">
                                            {complaint.group?.name ??
                                                t('modules.complaints.noGroup')}
                                        </p>
                                    </div>
                                ),
                            },
                            {
                                key: 'status',
                                header: t('common.status'),
                                mobileLabel: t('common.status'),
                                render: (complaint) => (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <StatusBadge
                                            status={complaint.status}
                                            showDot
                                        />
                                        <Badge
                                            variant="outline"
                                            className="text-[10px] uppercase"
                                        >
                                            {complaint.priority}
                                        </Badge>
                                    </div>
                                ),
                            },
                            {
                                key: 'submitter',
                                header: t('modules.complaints.submitter'),
                                mobileLabel: t('modules.complaints.submitter'),
                                hideOnMobile: true,
                                render: (complaint) =>
                                    complaint.submitter?.name ?? '—',
                            },
                            {
                                key: 'assignee',
                                header: t('modules.complaints.assignee'),
                                mobileLabel: t('modules.complaints.assignee'),
                                hideOnMobile: true,
                                render: (complaint) =>
                                    complaint.assignee?.name ?? '—',
                            },
                            {
                                key: 'updated',
                                header: t('common.date'),
                                mobileLabel: t('common.date'),
                                hideOnMobile: true,
                                render: (complaint) => (
                                    <span className="text-xs text-muted-foreground">
                                        {new Date(
                                            complaint.updated_at,
                                        ).toLocaleDateString()}
                                    </span>
                                ),
                            },
                            {
                                key: 'actions',
                                header: '',
                                className: 'text-right',
                                cellClassName: 'text-right',
                                render: (complaint) => (
                                    <Button
                                        asChild
                                        size="sm"
                                        variant="ghost"
                                        aria-label={t('common.view')}
                                    >
                                        <Link
                                            href={`/complaints/${complaint.id}`}
                                        >
                                            <Eye className="size-4" />
                                        </Link>
                                    </Button>
                                ),
                            },
                        ]}
                    />
                    <div className="mt-4">
                        <Pagination paginator={complaints} />
                    </div>
                </div>
            </PageContainer>
        </>
    );
}

function CreateComplaint({
    groups,
    categories,
    priorities,
}: CreateComplaintProps) {
    const { t } = useTranslation();
    const form = useForm({
        equb_group_id: '',
        subject: '',
        category: categories[0]?.value ?? 'other',
        priority:
            priorities.find((option) => option.value === 'normal')?.value ??
            priorities[0]?.value ??
            'normal',
        description: '',
        evidence_reference: '',
    });

    setLayoutProps({
        breadcrumbs: [
            { title: t('nav.complaints'), href: '/complaints' },
            { title: t('modules.complaints.new'), href: '/complaints/create' },
        ],
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post('/complaints', { preserveScroll: true });
    };

    return (
        <>
            <Head title={t('modules.complaints.createTitle')} />

            <PageContainer>
                <PageHeader
                    title={t('modules.complaints.createTitle')}
                    description={t('modules.complaints.createDescription')}
                    backHref="/complaints"
                    backLabel={t('nav.complaints')}
                />

                <form
                    onSubmit={submit}
                    className="max-w-3xl space-y-5 rounded-2xl border border-border/70 bg-card p-5 shadow-xs"
                >
                    <div className="grid gap-2">
                        <Label htmlFor="subject">
                            {t('modules.complaints.subject')}
                        </Label>
                        <Input
                            id="subject"
                            value={form.data.subject}
                            onChange={(event) =>
                                form.setData('subject', event.target.value)
                            }
                            required
                        />
                        <InputError message={form.errors.subject} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="space-y-2">
                            <Label htmlFor="equb_group_id">
                                {t('modules.complaints.group')}
                            </Label>
                            <select
                                id="equb_group_id"
                                className={createSelectClass}
                                value={form.data.equb_group_id}
                                onChange={(event) =>
                                    form.setData(
                                        'equb_group_id',
                                        event.target.value,
                                    )
                                }
                            >
                                <option value="">
                                    {t('modules.complaints.noGroup')}
                                </option>
                                {groups.map((group) => (
                                    <option key={group.id} value={group.id}>
                                        {group.name}
                                    </option>
                                ))}
                            </select>
                            <InputError message={form.errors.equb_group_id} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="category">
                                {t('modules.complaints.category')}
                            </Label>
                            <select
                                id="category"
                                className={createSelectClass}
                                value={form.data.category}
                                onChange={(event) =>
                                    form.setData('category', event.target.value)
                                }
                            >
                                {categories.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <InputError message={form.errors.category} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="priority">
                                {t('modules.complaints.priority')}
                            </Label>
                            <select
                                id="priority"
                                className={createSelectClass}
                                value={form.data.priority}
                                onChange={(event) =>
                                    form.setData('priority', event.target.value)
                                }
                            >
                                {priorities.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <InputError message={form.errors.priority} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="description">
                            {t('modules.complaints.descriptionLabel')}
                        </Label>
                        <textarea
                            id="description"
                            className={createTextareaClass}
                            value={form.data.description}
                            onChange={(event) =>
                                form.setData('description', event.target.value)
                            }
                            required
                        />
                        <InputError message={form.errors.description} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="evidence_reference">
                            {t('modules.complaints.evidence')}
                        </Label>
                        <Input
                            id="evidence_reference"
                            value={form.data.evidence_reference}
                            onChange={(event) =>
                                form.setData(
                                    'evidence_reference',
                                    event.target.value,
                                )
                            }
                            placeholder={t('modules.complaints.evidenceHint')}
                        />
                        <InputError message={form.errors.evidence_reference} />
                    </div>

                    <div className="flex items-center gap-2 border-t border-border/60 pt-4">
                        <Button
                            type="submit"
                            size="sm"
                            disabled={form.processing}
                            className="bg-brand-600 text-white hover:bg-brand-700"
                        >
                            <Send className="size-4" />
                            {t('common.submit')}
                        </Button>
                        <Button asChild variant="ghost" size="sm">
                            <Link href="/complaints">{t('common.cancel')}</Link>
                        </Button>
                    </div>
                </form>
            </PageContainer>
        </>
    );
}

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

function ComplaintShow({
    complaint,
    canManage,
    assignees,
}: ComplaintShowProps) {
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
                                            className={showSelectClass}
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
                                        className={showTextareaClass}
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

export default function Complaints(props: ComplaintsProps) {
    switch (props.view) {
        case 'index':
            return <ComplaintsIndex {...props} />;
        case 'create':
            return <CreateComplaint {...props} />;
        case 'show':
            return <ComplaintShow {...props} />;
    }
}
