import { Head, Link, router, setLayoutProps, useForm } from '@inertiajs/react';
import {
    CircleDot,
    Coins,
    Compass,
    Filter,
    Hash,
    MapPin,
    Plus,
    RotateCw,
    Search,
    Users,
    X,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { EmptyState } from '@/components/empty-state';
import { Pagination } from '@/components/pagination';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { SummaryCard } from '@/components/summary-card';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { GROUP_STATUS_OPTIONS, statusDotClass } from '@/constants/status';
import { useFlashToast } from '@/hooks/use-flash-toast';
import { usePermissions } from '@/hooks/use-permissions';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import type { EqubGroup, GroupVisibility, Paginated } from '@/types';

type Filters = {
    search?: string;
    status?: string;
    frequency?: string;
    min_amount?: string;
    max_amount?: string;
    location?: string;
    max_size?: string;
    has_slots?: string;
};

type GroupRecord = EqubGroup & { active_memberships_count: number };

type Props = {
    groups: Paginated<GroupRecord>;
    filters: Filters;
    canManage: boolean;
    isAuthenticated: boolean;
};

const FREQ_LABEL: Record<string, string> = {
    daily: 'Daily',
    weekly: 'Weekly',
    biweekly: 'Bi-weekly',
    monthly: 'Monthly',
};

const VISIBILITY_BADGE: Record<GroupVisibility, string> = {
    public: 'border-brand-500/30 bg-brand-500/10 text-brand-700',
    private: 'border-border bg-muted text-muted-foreground',
    invite_only: 'border-border bg-muted text-muted-foreground',
};

const VISIBILITY_LABEL: Record<GroupVisibility, string> = {
    public: 'Public',
    private: 'Private',
    invite_only: 'Invite only',
};

function GroupCard({
    group,
    canManage,
}: {
    group: GroupRecord;
    canManage: boolean;
}) {
    const rule = group.active_rule;
    const memberCount = group.active_memberships_count ?? 0;
    const slots = group.max_members - memberCount;
    const fillPct = Math.min(
        100,
        (memberCount / (group.max_members || 1)) * 100,
    );
    const isFull = slots <= 0;

    return (
        <Link
            href={`/groups/${group.id}`}
            className="group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-xs transition-all duration-200 hover:border-brand-500/50 hover:shadow-md"
        >
            <div className={cn('h-1 w-full', statusDotClass(group.status))} />

            <div className="flex flex-1 flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <h3 className="truncate text-sm leading-snug font-semibold text-foreground transition-colors group-hover:text-brand-700 dark:group-hover:text-brand-300">
                            {group.name}
                        </h3>
                        <span className="font-mono text-[11px] text-muted-foreground">
                            {group.group_code}
                        </span>
                    </div>
                    <StatusBadge
                        status={group.status}
                        showDot
                        className="shrink-0"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <span
                        className={cn(
                            'rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase',
                            VISIBILITY_BADGE[group.visibility ?? 'public'],
                        )}
                    >
                        {VISIBILITY_LABEL[group.visibility ?? 'public']}
                    </span>
                    {group.category && (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                            {group.category}
                        </span>
                    )}
                </div>

                {rule ? (
                    <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
                            <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                                Contribution
                            </p>
                            <p className="mt-0.5 text-sm font-bold text-foreground">
                                {Number(
                                    rule.contribution_amount,
                                ).toLocaleString()}{' '}
                                ETB
                            </p>
                            <p className="text-[10px] text-muted-foreground capitalize">
                                {FREQ_LABEL[rule.contribution_frequency] ??
                                    rule.contribution_frequency}
                            </p>
                        </div>
                        <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
                            <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                                Deposit
                            </p>
                            <p className="mt-0.5 text-sm font-bold text-foreground">
                                {Number(
                                    rule.initial_deposit_amount,
                                ).toLocaleString()}{' '}
                                ETB
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                                × {rule.initial_deposit_rounds} round(s)
                            </p>
                        </div>
                    </div>
                ) : (
                    <p className="text-xs text-muted-foreground">
                        Rules not configured
                    </p>
                )}

                <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                            <Users className="size-3" />
                            {memberCount} / {group.max_members} members
                        </span>
                        {isFull ? (
                            <span className="font-medium">Full</span>
                        ) : (
                            <span className="font-medium text-brand-600">
                                {slots} slot{slots !== 1 ? 's' : ''} open
                            </span>
                        )}
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                                width: `${fillPct}%`,
                                backgroundColor: isFull
                                    ? '#9ca3af'
                                    : 'var(--color-brand-600)',
                            }}
                        />
                    </div>
                </div>

                {group.location && (
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="size-3 shrink-0" />
                        <span className="truncate">{group.location}</span>
                    </p>
                )}

                <div className="mt-auto pt-1">
                    <Button
                        size="sm"
                        className="w-full bg-brand-600 text-xs font-medium text-white hover:bg-brand-700"
                    >
                        {canManage
                            ? 'Manage group'
                            : isFull
                              ? 'Group full'
                              : 'View & request to join'}
                    </Button>
                </div>
            </div>
        </Link>
    );
}

function JoinByCodeDialog() {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm({
        invite_code: '',
    });

    function handleSubmit(event: FormEvent) {
        event.preventDefault();
        post('/groups/join-by-code', {
            preserveScroll: true,
            onSuccess: () => {
                setOpen(false);
                reset();
            },
        });
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    className="gap-2 border-border font-medium"
                >
                    <Hash className="size-4" />
                    {t('explore.joinByCode')}
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle>{t('explore.joinByCode')}</DialogTitle>
                    <DialogDescription>
                        {t('explore.joinByCodeDescription')}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-1">
                    <div className="space-y-1.5">
                        <Label htmlFor="invite_code">{t('explore.code')}</Label>
                        <Input
                            id="invite_code"
                            placeholder="e.g. EQB-ABCD1234"
                            value={data.invite_code}
                            onChange={(event) =>
                                setData(
                                    'invite_code',
                                    event.target.value.trim().toUpperCase(),
                                )
                            }
                            className="font-mono tracking-wide"
                            autoFocus
                        />
                        {errors.invite_code && (
                            <p className="text-xs text-destructive">
                                {errors.invite_code}
                            </p>
                        )}
                    </div>
                    <Button
                        type="submit"
                        className="w-full bg-brand-600 font-medium text-white hover:bg-brand-700"
                        disabled={processing || !data.invite_code}
                    >
                        {processing ? 'Requesting…' : t('explore.submitJoin')}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function GroupsIndex({
    groups,
    filters,
    canManage,
    isAuthenticated,
}: Props) {
    const { can } = usePermissions();
    const { t } = useTranslation();
    useFlashToast();

    const [localFilters, setLocalFilters] = useState<Filters>({ ...filters });
    const [filtersOpen, setFiltersOpen] = useState(false);

    function stripEmpty(values: Record<string, string | undefined>) {
        return Object.fromEntries(
            Object.entries(values).filter(
                ([, value]) => value !== undefined && value !== '',
            ),
        );
    }

    function applyFilters(event: FormEvent) {
        event.preventDefault();
        router.get('/groups', stripEmpty(localFilters), {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }

    function clearFilters() {
        setLocalFilters({});
        router.get('/groups', {}, { preserveState: false });
    }

    const hasActiveFilters = Object.values(filters).some(
        (value) => value !== undefined && value !== '',
    );
    const activeCount = groups.data.filter(
        (group) => group.status === 'active',
    ).length;

    setLayoutProps({
        breadcrumbs: [
            { title: canManage ? 'Equb Groups' : 'Groups', href: '/groups' },
        ],
    });

    return (
        <>
            <Head title={canManage ? t('groups.title') : t('explore.title')} />

            <PageContainer>
                <PageHeader
                    title={canManage ? t('groups.title') : t('explore.title')}
                    description={
                        canManage
                            ? t('groups.description')
                            : t('explore.description')
                    }
                    icon={canManage ? CircleDot : Compass}
                    actions={
                        <>
                            {isAuthenticated ? (
                                <JoinByCodeDialog />
                            ) : (
                                <Button
                                    asChild
                                    variant="outline"
                                    className="gap-2 border-border font-medium"
                                >
                                    <Link href="/login">
                                        <Hash className="size-4" />
                                        {t('explore.joinByCode')}
                                    </Link>
                                </Button>
                            )}
                            {can('groups.create') && (
                                <Button
                                    asChild
                                    className="bg-brand-600 text-white shadow-sm hover:bg-brand-700"
                                >
                                    <Link href="/groups/create">
                                        <Plus className="size-4" />
                                        {t('groups.createGroup')}
                                    </Link>
                                </Button>
                            )}
                        </>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-3">
                    <SummaryCard
                        label={t('groups.title')}
                        value={groups.total}
                        hint={
                            canManage
                                ? 'All configured groups'
                                : 'Groups open to joining'
                        }
                        icon={CircleDot}
                    />
                    <SummaryCard
                        label={t('common.active')}
                        value={activeCount}
                        hint="Currently collecting"
                        icon={RotateCw}
                    />
                    <SummaryCard
                        label={t('common.currency')}
                        value="ETB"
                        hint="Ethiopian Birr"
                        icon={Coins}
                    />
                </div>

                <form onSubmit={applyFilters} className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                        <div className="relative min-w-56 flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder={t('explore.search')}
                                value={localFilters.search ?? ''}
                                onChange={(event) =>
                                    setLocalFilters((previous) => ({
                                        ...previous,
                                        search: event.target.value,
                                    }))
                                }
                                className="pl-9"
                            />
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            className="gap-2 border-border"
                            onClick={() => setFiltersOpen((open) => !open)}
                        >
                            <Filter className="size-4" />
                            Filters
                            {hasActiveFilters && (
                                <span className="flex size-5 items-center justify-center rounded-full bg-brand-600 text-[10px] font-bold text-white">
                                    ✓
                                </span>
                            )}
                        </Button>
                        <Button
                            type="submit"
                            className="bg-brand-600 font-medium text-white hover:bg-brand-700"
                        >
                            {t('explore.applyFilters')}
                        </Button>
                        {hasActiveFilters && (
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={clearFilters}
                                className="gap-1 text-muted-foreground"
                            >
                                <X className="size-4" />
                                {t('explore.clearFilters')}
                            </Button>
                        )}
                    </div>

                    {filtersOpen && (
                        <div className="grid gap-4 rounded-xl border border-border/70 bg-card p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
                            {canManage && (
                                <div className="space-y-1.5">
                                    <Label>Status</Label>
                                    <Select
                                        value={localFilters.status ?? ''}
                                        onValueChange={(value) =>
                                            setLocalFilters((previous) => ({
                                                ...previous,
                                                status:
                                                    value === '__any'
                                                        ? undefined
                                                        : value,
                                            }))
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Any status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="__any">
                                                Any status
                                            </SelectItem>
                                            {GROUP_STATUS_OPTIONS.map(
                                                (option) => (
                                                    <SelectItem
                                                        key={option.value}
                                                        value={option.value}
                                                    >
                                                        {option.label}
                                                    </SelectItem>
                                                ),
                                            )}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <Label>{t('explore.frequency')}</Label>
                                <Select
                                    value={localFilters.frequency ?? ''}
                                    onValueChange={(value) =>
                                        setLocalFilters((previous) => ({
                                            ...previous,
                                            frequency:
                                                value === '__any'
                                                    ? undefined
                                                    : value,
                                        }))
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue
                                            placeholder={t(
                                                'explore.anyFrequency',
                                            )}
                                        />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="__any">
                                            {t('explore.anyFrequency')}
                                        </SelectItem>
                                        {Object.entries(FREQ_LABEL).map(
                                            ([value, label]) => (
                                                <SelectItem
                                                    key={value}
                                                    value={value}
                                                >
                                                    {label}
                                                </SelectItem>
                                            ),
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1.5">
                                <Label>{t('explore.minAmount')}</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    placeholder="0"
                                    value={localFilters.min_amount ?? ''}
                                    onChange={(event) =>
                                        setLocalFilters((previous) => ({
                                            ...previous,
                                            min_amount: event.target.value,
                                        }))
                                    }
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label>{t('explore.maxAmount')}</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    placeholder="Any"
                                    value={localFilters.max_amount ?? ''}
                                    onChange={(event) =>
                                        setLocalFilters((previous) => ({
                                            ...previous,
                                            max_amount: event.target.value,
                                        }))
                                    }
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label>{t('explore.location')}</Label>
                                <Input
                                    placeholder={t(
                                        'explore.locationPlaceholder',
                                    )}
                                    value={localFilters.location ?? ''}
                                    onChange={(event) =>
                                        setLocalFilters((previous) => ({
                                            ...previous,
                                            location: event.target.value,
                                        }))
                                    }
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label>{t('explore.maxSize')}</Label>
                                <Select
                                    value={localFilters.max_size ?? ''}
                                    onValueChange={(value) =>
                                        setLocalFilters((previous) => ({
                                            ...previous,
                                            max_size:
                                                value === '__any'
                                                    ? undefined
                                                    : value,
                                        }))
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue
                                            placeholder={t('explore.anySize')}
                                        />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="__any">
                                            {t('explore.anySize')}
                                        </SelectItem>
                                        {[10, 20, 30, 50].map((size) => (
                                            <SelectItem
                                                key={size}
                                                value={String(size)}
                                            >
                                                Up to {size}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="flex items-center gap-2 pt-5">
                                <input
                                    type="checkbox"
                                    id="has_slots"
                                    className="size-4 rounded accent-brand-600"
                                    checked={localFilters.has_slots === '1'}
                                    onChange={(event) =>
                                        setLocalFilters((previous) => ({
                                            ...previous,
                                            has_slots: event.target.checked
                                                ? '1'
                                                : undefined,
                                        }))
                                    }
                                />
                                <Label
                                    htmlFor="has_slots"
                                    className="cursor-pointer text-sm"
                                >
                                    {t('explore.hasSlots')}
                                </Label>
                            </div>
                        </div>
                    )}
                </form>

                <p className="text-sm text-muted-foreground">
                    {groups.total} group{groups.total !== 1 ? 's' : ''} found
                </p>

                {groups.data.length === 0 ? (
                    <EmptyState
                        title={t('explore.noGroups')}
                        description={t('explore.noGroupsHint')}
                        action={
                            hasActiveFilters ? (
                                <Button
                                    variant="outline"
                                    onClick={clearFilters}
                                    className="gap-1 font-medium"
                                >
                                    <X className="size-4" />
                                    Clear filters
                                </Button>
                            ) : can('groups.create') ? (
                                <Button
                                    asChild
                                    size="sm"
                                    className="bg-brand-600 text-white hover:bg-brand-700"
                                >
                                    <Link href="/groups/create">
                                        <Plus className="size-4" />
                                        {t('groups.createGroup')}
                                    </Link>
                                </Button>
                            ) : undefined
                        }
                    />
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {groups.data.map((group) => (
                            <GroupCard
                                key={group.id}
                                group={group}
                                canManage={canManage}
                            />
                        ))}
                    </div>
                )}

                <Pagination paginator={groups} />
            </PageContainer>
        </>
    );
}
