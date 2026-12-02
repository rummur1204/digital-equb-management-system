import { Head, Link, router, setLayoutProps } from '@inertiajs/react';
import { Eye, Plus, Receipt } from 'lucide-react';
import type { FormEvent } from 'react';
import { DataTable } from '@/components/data-table';
import { formString } from '@/lib/form-data';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { StatusBadge } from '@/components/status-badge';
import { formatEtb } from '@/components/money';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/use-translation';
import type { Paginated } from '@/types';
import type { Refund } from '@/types/equb';

type Props = {
    refunds: Paginated<Refund>;
    filters: { search: string; status: string };
    canProcess: boolean;
};

const STATUSES = ['pending', 'approved', 'processed', 'rejected'];

export default function RefundsIndex({ refunds, filters, canProcess }: Props) {
    const { t } = useTranslation();

    setLayoutProps({
        breadcrumbs: [{ title: t('nav.refunds'), href: '/refunds' }],
    });

    const applyFilters = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);

        router.get(
            '/refunds',
            {
                search: formString(form.get('search')),
                status: formString(form.get('status')),
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <>
            <Head title={t('nav.refunds')} />

            <PageContainer>
                <PageHeader
                    title={t('modules.refunds.title')}
                    description={t('modules.refunds.description')}
                    icon={Receipt}
                    actions={
                        canProcess ? (
                            <Button asChild size="sm">
                                <Link href="/refunds/create">
                                    <Plus className="size-4" />
                                    {t('modules.refunds.new')}
                                </Link>
                            </Button>
                        ) : undefined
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
                        rows={refunds.data}
                        getRowKey={(refund) => refund.id}
                        columns={[
                            {
                                key: 'reference',
                                header: t('modules.refunds.reference'),
                                mobileLabel: t('modules.refunds.reference'),
                                render: (refund) => (
                                    <span className="font-mono text-xs font-semibold">
                                        {refund.reference}
                                    </span>
                                ),
                            },
                            {
                                key: 'member',
                                header: t('modules.refunds.member'),
                                mobileLabel: t('modules.refunds.member'),
                                render: (refund) =>
                                    refund.member_profile?.full_name ?? '—',
                            },
                            {
                                key: 'group',
                                header: t('modules.refunds.group'),
                                mobileLabel: t('modules.refunds.group'),
                                hideOnMobile: true,
                                render: (refund) => refund.group?.name ?? '—',
                            },
                            {
                                key: 'amount',
                                header: t('modules.refunds.amount'),
                                mobileLabel: t('modules.refunds.amount'),
                                render: (refund) => (
                                    <span className="font-semibold tabular-nums">
                                        {formatEtb(refund.amount)}
                                    </span>
                                ),
                            },
                            {
                                key: 'status',
                                header: t('common.status'),
                                mobileLabel: t('common.status'),
                                render: (refund) => (
                                    <StatusBadge
                                        status={refund.status}
                                        showDot
                                    />
                                ),
                            },
                            {
                                key: 'date',
                                header: t('common.date'),
                                mobileLabel: t('common.date'),
                                hideOnMobile: true,
                                render: (refund) => (
                                    <span className="text-xs text-muted-foreground">
                                        {new Date(
                                            refund.created_at,
                                        ).toLocaleDateString()}
                                    </span>
                                ),
                            },
                            {
                                key: 'actions',
                                header: '',
                                className: 'text-right',
                                cellClassName: 'text-right',
                                render: (refund) => (
                                    <Button
                                        asChild
                                        size="sm"
                                        variant="ghost"
                                        aria-label={t('common.view')}
                                    >
                                        <Link href={`/refunds/${refund.id}`}>
                                            <Eye className="size-4" />
                                        </Link>
                                    </Button>
                                ),
                            },
                        ]}
                    />
                    <div className="mt-4">
                        <Pagination paginator={refunds} />
                    </div>
                </div>
            </PageContainer>
        </>
    );
}
