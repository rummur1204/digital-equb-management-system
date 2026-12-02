import { Head, Link, router, setLayoutProps, useForm } from '@inertiajs/react';
import {
    CircleDot,
    Compass,
    Filter,
    Hash,
    MapPin,
    Plus,
    Search,
    UserPlus,
    Users,
    X,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { EmptyState } from '@/components/empty-state';
import { Pagination } from '@/components/pagination';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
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
import { GROUP_STATUS_OPTIONS } from '@/constants/status';
import { usePermissions } from '@/hooks/use-permissions';
import { useTranslation } from '@/hooks/use-translation';
import type { EqubGroup, Paginated } from '@/types';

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

type GroupRecord = EqubGroup & {
    active_memberships_count: number;
    can_manage?: boolean;
};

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
    const isFull = slots <= 0;
    const managesThisGroup = group.can_manage ?? canManage;

    return (
        <Link
            href={`/groups/${group.id}`}
            className="group flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card transition-colors hover:border-brand-500/40"
        >
            <div className="flex flex-1 flex-col gap-3 p-5">
                <div className="min-w-0">
                    <h3 className="truncate text-base leading-snug font-semibold text-foreground transition-colors group-hover:text-brand-700 dark:group-hover:text-brand-300">
                        {group.name}
                    </h3>
                    <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                        {group.group_code}
                    </p>
                </div>

                <p className="text-sm font-semibold text-foreground">
                    {rule ? (
                        <>
                            {Number(rule.contribution_amount).toLocaleString()}{' '}
                            ETB
                            <span className="ml-1 text-xs font-normal text-muted-foreground">
                                /{' '}
                                {FREQ_LABEL[rule.contribution_frequency] ??
                                    rule.contribution_frequency}
                            </span>
                        </>
                    ) : (
                        <span className="text-sm font-normal text-muted-foreground">
                            Rules not configured
                        </span>
                    )}
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {group.location && (
                        <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3 shrink-0" />
                            <span className="truncate">{group.location}</span>
                        </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                        <Users className="size-3" />
                        {isFull
                            ? 'Group full'
                            : `${slots} slot${slots !== 1 ? 's' : ''} open`}
                    </span>
                </div>

                <div className="mt-auto pt-1">
                    <span className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-brand-600 px-3 text-xs font-medium text-white group-hover:bg-brand-700">
                        {managesThisGroup
                            ? 'Manage group'
                            : isFull
                              ? 'Group full'
                              : 'View group'}
                    </span>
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
                    {t('groups.discovery.joinByCode')}
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle>
                        {t('groups.discovery.joinByCode')}
                    </DialogTitle>
                    <DialogDescription>
                        {t('groups.discovery.joinByCodeDescription')}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-1">
                    <div className="space-y-1.5">
                        <Label htmlFor="invite_code">
                            {t('groups.discovery.code')}
                        </Label>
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
                        {processing
                            ? 'Requesting…'
                            : t('groups.discovery.submitJoin')}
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
    const { can, hasRole, isSuperAdmin } = usePermissions();
    const { t } = useTranslation();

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
    setLayoutProps({
        breadcrumbs: [
            { title: canManage ? 'Equb Groups' : 'Groups', href: '/groups' },
        ],
    });

    return (
        <>
            <Head
                title={
                    canManage ? t('groups.title') : t('groups.discovery.title')
                }
            />

            <PageContainer>
                <PageHeader
                    title={
                        canManage
                            ? t('groups.title')
                            : t('groups.discovery.title')
                    }
                    description={
                        canManage
                            ? t('groups.description')
                            : t('groups.discovery.description')
                    }
                    icon={canManage ? CircleDot : Compass}
                    actions={
                        isSuperAdmin || hasRole('organizer') ? (
                            <>
                                <JoinByCodeDialog />
                                {can('groups.create') && (
                                    <Button
                                        asChild
                                        className="bg-brand-600 text-white shadow-none hover:bg-brand-700"
                                    >
                                        <Link href="/groups/create">
                                            <Plus className="size-4" />
                                            {t('groups.createGroup')}
                                        </Link>
                                    </Button>
                                )}
                            </>
                        ) : !isAuthenticated ? (
                            <Button
                                asChild
                                variant="outline"
                                className="gap-2 border-border font-medium"
                            >
                                <Link href="/register">
                                    <UserPlus className="size-4" />
                                    Register to join
                                </Link>
                            </Button>
                        ) : undefined
                    }
                />

                <form
                    onSubmit={applyFilters}
                    className="space-y-3 rounded-2xl border border-border/70 bg-card p-4 shadow-none"
                >
                    <div className="flex flex-wrap gap-2">
                        <div className="relative min-w-56 flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder={t('groups.discovery.search')}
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
                        {canManage && (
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
                        )}
                        <Button
                            type="submit"
                            className="bg-brand-600 font-medium text-white hover:bg-brand-700"
                        >
                            {canManage
                                ? t('groups.discovery.applyFilters')
                                : 'Search'}
                        </Button>
                        {hasActiveFilters && (
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={clearFilters}
                                className="gap-1 text-muted-foreground"
                            >
                                <X className="size-4" />
                                {t('groups.discovery.clearFilters')}
                            </Button>
                        )}
                    </div>

                    {canManage && filtersOpen && (
                        <div className="grid gap-4 rounded-xl border border-border/70 bg-card p-4 shadow-none sm:grid-cols-2 lg:grid-cols-4">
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
                                <Label>{t('groups.discovery.frequency')}</Label>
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
                                                'groups.discovery.anyFrequency',
                                            )}
                                        />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="__any">
                                            {t('groups.discovery.anyFrequency')}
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
                                <Label>{t('groups.discovery.minAmount')}</Label>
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
                                <Label>{t('groups.discovery.maxAmount')}</Label>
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
                                <Label>{t('groups.discovery.location')}</Label>
                                <Input
                                    placeholder={t(
                                        'groups.discovery.locationPlaceholder',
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
                                <Label>{t('groups.discovery.maxSize')}</Label>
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
                                            placeholder={t(
                                                'groups.discovery.anySize',
                                            )}
                                        />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="__any">
                                            {t('groups.discovery.anySize')}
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
                                    {t('groups.discovery.hasSlots')}
                                </Label>
                            </div>
                        </div>
                    )}
                </form>

                <p className="text-sm text-muted-foreground">
                    {t('groups.discovery.groupsFound', {
                        count: groups.total,
                    })}
                </p>

                {groups.data.length === 0 ? (
                    <EmptyState
                        title={t('groups.discovery.noGroups')}
                        description={t('groups.discovery.noGroupsHint')}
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
