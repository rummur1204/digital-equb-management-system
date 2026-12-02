import { Head, Link, router, setLayoutProps } from '@inertiajs/react';
import { Eye, MessageSquare, Plus } from 'lucide-react';
import type { FormEvent } from 'react';
import { DataTable } from '@/components/data-table';
import { formString } from '@/lib/form-data';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/use-translation';
import type { Paginated } from '@/types';
import type { Complaint } from '@/types/equb';

type Props = {
    complaints: Paginated<Complaint>;
    filters: { search: string; status: string };
    canManage: boolean;
};

const STATUSES = ['open', 'in_review', 'resolved', 'rejected'];

export default function ComplaintsIndex({ complaints, filters }: Props) {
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
