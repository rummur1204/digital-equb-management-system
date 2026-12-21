import { Head, Link, router, setLayoutProps, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    CircleDot,
    Coins,
    Compass,
    Edit3,
    FileText,
    Filter,
    Hash,
    MapPin,
    Plus,
    RotateCw,
    Search,
    Send,
    ShieldCheck,
    UserPlus,
    Users,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { MembershipActions } from '@/components/group-management-panels';
import InputError from '@/components/input-error';
import { formatEtb } from '@/components/money';
import { RulesAgreementModal } from '@/components/public/rules-agreement-modal';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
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
import { Checkbox } from '@/components/ui/checkbox';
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
import type {
    EqubGroup,
    EqubMembership,
    MemberProfile,
    Paginated,
} from '@/types';
import type { GroupAgreement } from '@/types/equb';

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

type GroupsIndexProps = {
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

function GroupsIndexView({
    groups,
    filters,
    canManage,
    isAuthenticated,
}: GroupsIndexProps) {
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

type GroupFormData = {
    name: string;
    description: string;
    category: string;
    location: string;
    visibility: string;
    max_members: string;
    contribution_amount: string;
    contribution_frequency: string;
    round_length_days: string;
    share_based: boolean;
    min_share_units: string;
    max_share_units: string;
    expected_members: string;
    membership_mode: string;
    initial_deposit_rounds: string;
    initial_deposit_amount: string;
    initial_deposit_treatment: string;
    payout_commencement_rule: string;
    payout_commencement_date: string;
    rotation_method: string;
    allow_partial_contributions: boolean;
    late_penalty_enabled: boolean;
    late_penalty_fixed_amount: string;
    late_penalty_daily_rate: string;
    late_penalty_grace_days: string;
    terms_and_conditions: string;
};

function GroupsCreateView() {
    const { data, setData, post, processing, errors } = useForm<GroupFormData>({
        name: '',
        description: '',
        category: 'General',
        location: '',
        visibility: 'public',
        max_members: '20',
        contribution_amount: '',
        contribution_frequency: 'monthly',
        round_length_days: '',
        share_based: false,
        min_share_units: '0.25',
        max_share_units: '5',
        expected_members: '20',
        membership_mode: 'approval_required',
        // Confirmed: initial deposits are accumulated and retained by the group.
        initial_deposit_rounds: '0',
        initial_deposit_amount: '0',
        initial_deposit_treatment: 'retained',
        payout_commencement_rule: 'deposit_completion_and_date',
        payout_commencement_date: '',
        // D-06 default: predetermined order
        rotation_method: 'predetermined',
        // D-05 default: no partial contributions
        allow_partial_contributions: false,
        // D-07 default: penalties enabled
        late_penalty_enabled: true,
        late_penalty_fixed_amount: '0',
        late_penalty_daily_rate: '0',
        late_penalty_grace_days: '3',
        terms_and_conditions: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/groups');
    };

    const hasInitialDeposit = parseInt(data.initial_deposit_rounds) > 0;

    setLayoutProps({
        breadcrumbs: [
            { title: 'Equb Groups', href: '/groups' },
            { title: 'New Group', href: '/groups/create' },
        ],
    });

    return (
        <>
            <Head title="New Equb Group" />

            <PageContainer>
                <PageHeader
                    eyebrow="Equb Groups"
                    title="Create New Equb Group"
                    description="Set up your Equb group and its rules. The group activates automatically so members can join and contribute."
                    icon={CircleDot}
                    backHref="/groups"
                    backLabel="Equb Groups"
                />

                <form onSubmit={submit} className="grid gap-6 lg:grid-cols-3">
                    {/* Group Info */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Group Information</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="name">Group Name *</Label>
                                <Input
                                    id="name"
                                    value={data.name}
                                    onChange={(e) =>
                                        setData('name', e.target.value)
                                    }
                                    placeholder="e.g. Bole Ladies Monthly Equb"
                                    required
                                />
                                {errors.name && (
                                    <p className="text-xs text-destructive">
                                        {errors.name}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="category">Category</Label>
                                <Input
                                    id="category"
                                    value={data.category}
                                    onChange={(e) =>
                                        setData('category', e.target.value)
                                    }
                                    placeholder="e.g. Family, Workplace, Community"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="location">Location</Label>
                                <Input
                                    id="location"
                                    value={data.location}
                                    onChange={(e) =>
                                        setData('location', e.target.value)
                                    }
                                    placeholder="e.g. Addis Ababa, Bole"
                                />
                                {errors.location && (
                                    <p className="text-xs text-destructive">
                                        {errors.location}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="visibility">Visibility *</Label>
                                <select
                                    id="visibility"
                                    value={data.visibility}
                                    onChange={(e) =>
                                        setData('visibility', e.target.value)
                                    }
                                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-none outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                >
                                    <option value="public">
                                        Public — listed on Discover Groups
                                    </option>
                                    <option value="private">
                                        Private — joinable by invite code only
                                    </option>
                                    <option value="invite_only">
                                        Invite Only — hidden, invite code only
                                    </option>
                                </select>
                                {errors.visibility && (
                                    <p className="text-xs text-destructive">
                                        {errors.visibility}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="max_members">
                                    Maximum Members *
                                </Label>
                                <Input
                                    id="max_members"
                                    type="number"
                                    min={2}
                                    value={data.max_members}
                                    onChange={(e) =>
                                        setData('max_members', e.target.value)
                                    }
                                    required
                                />
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="description">Description</Label>
                                <textarea
                                    id="description"
                                    value={data.description}
                                    onChange={(e) =>
                                        setData('description', e.target.value)
                                    }
                                    className="w-full rounded-md border border-input bg-background p-2 text-sm"
                                    rows={3}
                                    placeholder="Optional group description…"
                                />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Contribution Rules */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Contribution Rules</CardTitle>
                            <CardDescription>
                                How much and how often members contribute
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="contribution_amount">
                                    Amount per Period (ETB) *
                                </Label>
                                <Input
                                    id="contribution_amount"
                                    type="number"
                                    min={1}
                                    step="0.01"
                                    value={data.contribution_amount}
                                    onChange={(e) =>
                                        setData(
                                            'contribution_amount',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                                {errors.contribution_amount && (
                                    <p className="text-xs text-destructive">
                                        {errors.contribution_amount}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="contribution_frequency">
                                    Frequency *
                                </Label>
                                <select
                                    id="contribution_frequency"
                                    value={data.contribution_frequency}
                                    onChange={(e) =>
                                        setData(
                                            'contribution_frequency',
                                            e.target.value,
                                        )
                                    }
                                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-none outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                >
                                    <option value="daily">Daily (በየቀኑ)</option>
                                    <option value="weekly">
                                        Weekly (በሳምንት)
                                    </option>
                                    <option value="fifteen_days">
                                        Every 15 days (በየ15 ቀኑ)
                                    </option>
                                    <option value="biweekly">
                                        Bi-Weekly (በሁለት ሳምንት)
                                    </option>
                                    <option value="monthly">
                                        Monthly (በወር)
                                    </option>
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="round_length_days">
                                    Round length (days)
                                </Label>
                                <Input
                                    id="round_length_days"
                                    type="number"
                                    min={1}
                                    max={90}
                                    placeholder="Use frequency preset"
                                    value={data.round_length_days}
                                    onChange={(e) =>
                                        setData(
                                            'round_length_days',
                                            e.target.value,
                                        )
                                    }
                                />
                                <p className="text-xs text-muted-foreground">
                                    Leave blank to follow the frequency. Set 15
                                    for Abren Enedeg style rounds.
                                </p>
                            </div>

                            <div className="space-y-1.5">
                                <Label>Share model</Label>
                                <label
                                    htmlFor="share_based"
                                    className="flex cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm"
                                >
                                    <input
                                        id="share_based"
                                        type="checkbox"
                                        checked={data.share_based}
                                        onChange={(e) =>
                                            setData(
                                                'share_based',
                                                e.target.checked,
                                            )
                                        }
                                        className="size-4 rounded border"
                                    />
                                    Members may buy fractional shares
                                </label>
                                {data.share_based && (
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="min_share_units">
                                                Minimum shares
                                            </Label>
                                            <Input
                                                id="min_share_units"
                                                type="number"
                                                min={0.25}
                                                step={0.25}
                                                value={data.min_share_units}
                                                onChange={(e) =>
                                                    setData(
                                                        'min_share_units',
                                                        e.target.value,
                                                    )
                                                }
                                                className="font-mono"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label htmlFor="max_share_units">
                                                Maximum shares
                                            </Label>
                                            <Input
                                                id="max_share_units"
                                                type="number"
                                                min={0.25}
                                                step={0.25}
                                                value={data.max_share_units}
                                                onChange={(e) =>
                                                    setData(
                                                        'max_share_units',
                                                        e.target.value,
                                                    )
                                                }
                                                className="font-mono"
                                            />
                                        </div>
                                        <p className="text-xs text-muted-foreground sm:col-span-2">
                                            The amount above is the value of one
                                            full share. A member&apos;s round
                                            payment and payout both scale with
                                            their shares.
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="expected_members">
                                    Expected Members
                                </Label>
                                <Input
                                    id="expected_members"
                                    type="number"
                                    min={2}
                                    value={data.expected_members}
                                    onChange={(e) =>
                                        setData(
                                            'expected_members',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="rotation_method">
                                    Payout Rotation *
                                </Label>
                                <select
                                    id="rotation_method"
                                    value={data.rotation_method}
                                    onChange={(e) =>
                                        setData(
                                            'rotation_method',
                                            e.target.value,
                                        )
                                    }
                                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-none outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                >
                                    <option value="lottery">
                                        Lottery Draw (ዕጣ)
                                    </option>
                                    <option value="predetermined">
                                        Predetermined Fixed Order
                                    </option>
                                    <option value="committee">
                                        Committee Selection
                                    </option>
                                </select>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Initial Deposit Rounds */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Initial Deposit (Optional)</CardTitle>
                            <CardDescription>
                                Optional deposit rounds before regular contributions begin. Set 0 to start immediately.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="initial_deposit_rounds">
                                    Number of Initial Deposit Rounds
                                </Label>
                                <Input
                                    id="initial_deposit_rounds"
                                    type="number"
                                    min={0}
                                    max={12}
                                    value={data.initial_deposit_rounds}
                                    onChange={(e) =>
                                        setData(
                                            'initial_deposit_rounds',
                                            e.target.value,
                                        )
                                    }
                                />
                                <p className="text-xs text-muted-foreground">
                                    0 = no initial deposit stage
                                </p>
                            </div>

                            {hasInitialDeposit && (
                                <>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="initial_deposit_amount">
                                            Amount per Round (ETB)
                                        </Label>
                                        <Input
                                            id="initial_deposit_amount"
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            value={data.initial_deposit_amount}
                                            onChange={(e) =>
                                                setData(
                                                    'initial_deposit_amount',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="initial_deposit_treatment">
                                            Deposit treatment
                                        </Label>
                                        <select
                                            id="initial_deposit_treatment"
                                            value={
                                                data.initial_deposit_treatment
                                            }
                                            onChange={(e) =>
                                                setData(
                                                    'initial_deposit_treatment',
                                                    e.target.value,
                                                )
                                            }
                                            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-none outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                        >
                                            <option value="retained">
                                                Retained by the group
                                            </option>
                                            <option value="reserve_fund">
                                                Reserve fund
                                            </option>
                                            <option value="pooled_first_payout">
                                                Pooled into first payout
                                            </option>
                                            <option value="refund_at_end">
                                                Refunded at cycle end
                                            </option>
                                        </select>
                                    </div>

                                    <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-sm sm:col-span-2 dark:border-blue-900 dark:bg-blue-950/30">
                                        <p className="font-medium">
                                            Retained Deposits
                                        </p>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            Every active member must satisfy the
                                            configured deposit obligations
                                            before the regular payout stage
                                            begins. Verified deposits are
                                            recorded in a separate ledger
                                            account and are not treated as
                                            contributions.
                                        </p>
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>

                    {/* Schedule Start */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Schedule</CardTitle>
                            <CardDescription>
                                Optional start date for the first round
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="payout_commencement_date">
                                    Start Date
                                </Label>
                                <Input
                                    id="payout_commencement_date"
                                    type="date"
                                    value={data.payout_commencement_date}
                                    onChange={(e) =>
                                        setData(
                                            'payout_commencement_date',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Penalty Rules */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Late Payment Penalties</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-4 sm:grid-cols-2">
                            <div className="flex items-center gap-3 sm:col-span-2">
                                <input
                                    id="late_penalty_enabled"
                                    type="checkbox"
                                    checked={data.late_penalty_enabled}
                                    onChange={(e) =>
                                        setData(
                                            'late_penalty_enabled',
                                            e.target.checked,
                                        )
                                    }
                                    className="size-4 rounded border"
                                />
                                <Label htmlFor="late_penalty_enabled">
                                    Enable late payment penalties
                                </Label>
                            </div>

                            {data.late_penalty_enabled && (
                                <>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="late_penalty_fixed_amount">
                                            Fixed Penalty Amount (ETB)
                                        </Label>
                                        <Input
                                            id="late_penalty_fixed_amount"
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            value={
                                                data.late_penalty_fixed_amount
                                            }
                                            onChange={(e) =>
                                                setData(
                                                    'late_penalty_fixed_amount',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="late_penalty_daily_rate">
                                            Daily Penalty Rate (%)
                                        </Label>
                                        <Input
                                            id="late_penalty_daily_rate"
                                            type="number"
                                            min={0}
                                            max={100}
                                            step="0.01"
                                            value={data.late_penalty_daily_rate}
                                            onChange={(e) =>
                                                setData(
                                                    'late_penalty_daily_rate',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="late_penalty_grace_days">
                                            Grace Period (days)
                                        </Label>
                                        <Input
                                            id="late_penalty_grace_days"
                                            type="number"
                                            min={0}
                                            max={30}
                                            value={data.late_penalty_grace_days}
                                            onChange={(e) =>
                                                setData(
                                                    'late_penalty_grace_days',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>

                    <div className="flex justify-end gap-3 lg:col-span-3">
                        <Button asChild variant="outline">
                            <Link href="/groups">Cancel</Link>
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Creating…' : 'Create Equb Group'}
                        </Button>
                    </div>
                </form>
            </PageContainer>
        </>
    );
}

type SimpleMember = Pick<
    MemberProfile,
    | 'id'
    | 'member_number'
    | 'first_name'
    | 'middle_name'
    | 'last_name'
    | 'phone'
>;

type GroupsShowProps = {
    group: EqubGroup;
    availableMembers: SimpleMember[];
    myMembershipStatus?: 'active' | 'pending' | null;
    groupPermissions?: string[];
    canManage: boolean;
    isAuthenticated: boolean;
    canJoin: boolean;
};

function getShareOptions(min = 0.25, max = 5, step = 0.25): string[] {
    const minVal = Math.max(0.25, Number(min) || 0.25);
    const maxVal = Math.max(minVal, Number(max) || 5);
    const options: string[] = [];
    for (let s = minVal; s <= maxVal + 0.0001; s += step) {
        options.push(Number(s.toFixed(2)).toString());
    }
    return options;
}

function EnrollDialog({
    group,
    availableMembers,
}: {
    group: EqubGroup;
    availableMembers: SimpleMember[];
}) {
    const [open, setOpen] = useState(false);
    const shareBased = group.active_rule?.share_based ?? false;
    const minShares = Number(group.active_rule?.min_share_units ?? 0.25);
    const maxShares = Number(group.active_rule?.max_share_units ?? 5);
    const defaultShareUnits =
        minShares <= 1 && maxShares >= 1 ? '1' : String(minShares);

    const { data, setData, post, processing, errors, reset } = useForm({
        member_profile_id: '',
        role: 'member',
        payout_order_number: '1',
        share_units: defaultShareUnits,
    });

    const fullShareAmount = Number(group.active_rule?.contribution_amount ?? 0);
    const selectedShareUnits = Number(data.share_units || 0);
    const shareOptions = useMemo(
        () => getShareOptions(minShares, maxShares),
        [minShares, maxShares],
    );

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post(`/groups/${group.id}/enroll`, {
            onSuccess: () => {
                setOpen(false);
                reset();
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    size="sm"
                    className="bg-brand-600 text-white shadow-none hover:bg-brand-700"
                >
                    <UserPlus className="size-4" />
                    Enroll member
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-base">
                        <Users className="size-5 text-emerald-600" />
                        Enroll member into {group.name}
                    </DialogTitle>
                    <DialogDescription>
                        Select a registered member to join this Equb circle.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="grid gap-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="member_profile_id">Member</Label>
                        <select
                            id="member_profile_id"
                            value={data.member_profile_id}
                            onChange={(e) =>
                                setData('member_profile_id', e.target.value)
                            }
                            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-none outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            required
                        >
                            <option value="">
                                Choose member from central registry...
                            </option>
                            {availableMembers.map((m) => (
                                <option key={m.id} value={m.id}>
                                    {m.first_name} {m.middle_name} (
                                    {m.member_number}) -- {m.phone}
                                </option>
                            ))}
                        </select>
                        {errors.member_profile_id && (
                            <p className="text-xs text-destructive">
                                {errors.member_profile_id}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="role">Group role</Label>
                        <select
                            id="role"
                            value={data.role}
                            onChange={(e) => setData('role', e.target.value)}
                            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-none outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        >
                            <option value="member">
                                Regular member (áŠ á‰£áˆ)
                            </option>
                            <option value="organizer">
                                Equb organizer (á‹³áŠ›)
                            </option>
                            <option value="treasurer">
                                Treasurer (áŒˆáŠ•á‹˜á‰¥ á‹«á‹¥)
                            </option>
                            <option value="auditor">
                                Auditor (á‰°á‰†áŒ£áŒ£áˆª)
                            </option>
                        </select>
                    </div>

                    {shareBased && (
                        <div className="space-y-1.5">
                            <Label htmlFor="share_units">Shares</Label>
                            <select
                                id="share_units"
                                value={data.share_units}
                                onChange={(e) =>
                                    setData('share_units', e.target.value)
                                }
                                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-none outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            >
                                {shareOptions.map((value) => (
                                    <option key={value} value={value}>
                                        {value} share
                                        {value === '1' ? '' : 's'} —{' '}
                                        {formatEtb(
                                            fullShareAmount * Number(value),
                                        )}
                                    </option>
                                ))}
                            </select>
                            <p className="text-xs text-muted-foreground">
                                Each share is {formatEtb(fullShareAmount)} per
                                round. The member pays{' '}
                                {formatEtb(
                                    fullShareAmount * selectedShareUnits,
                                )}{' '}
                                per round and their lottery chance grows with
                                their shares.
                            </p>
                            {errors.share_units && (
                                <p className="text-xs text-destructive">
                                    {errors.share_units}
                                </p>
                            )}
                        </div>
                    )}

                    {group.active_rule?.rotation_method === 'predetermined' &&
                        data.role === 'member' && (
                            <div className="space-y-1.5">
                                <Label htmlFor="payout_order_number">
                                    Payout rotation number
                                </Label>
                                <Input
                                    id="payout_order_number"
                                    type="number"
                                    min={1}
                                    value={data.payout_order_number}
                                    onChange={(e) =>
                                        setData(
                                            'payout_order_number',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="1 = receives the first pot"
                                    className="font-mono"
                                />
                                <p className="text-xs text-muted-foreground">
                                    Fixed payout order agreed for predetermined
                                    rotation.
                                </p>
                            </div>
                        )}

                    {data.role === 'organizer' &&
                        (group.active_rule?.initial_deposit_rounds ?? 0) >
                            0 && (
                            <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-3 text-xs text-blue-800 dark:text-blue-300">
                                Organizers are active members and must satisfy
                                the same initial deposit obligations as everyone
                                else.
                            </div>
                        )}

                    <div className="flex justify-end gap-2 border-t pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            size="sm"
                            className="bg-brand-600 text-white hover:bg-brand-700"
                            disabled={processing}
                        >
                            {processing ? 'Enrolling...' : 'Enroll in circle'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function ConfigureRulesDialog({ group }: { group: EqubGroup }) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const rule = group.active_rule;

    const { data, setData, post, processing, errors, reset } = useForm({
        contribution_amount: rule ? String(rule.contribution_amount) : '1000',
        contribution_frequency: rule ? rule.contribution_frequency : 'monthly',
        round_length_days: rule?.round_length_days
            ? String(rule.round_length_days)
            : '',
        share_based: rule ? rule.share_based : false,
        min_share_units: rule ? String(rule.min_share_units) : '0.25',
        max_share_units: rule ? String(rule.max_share_units) : '5',
        expected_members: rule
            ? String(rule.expected_members)
            : String(group.max_members),
        initial_deposit_rounds: rule
            ? String(rule.initial_deposit_rounds)
            : '2',
        initial_deposit_amount: rule
            ? String(rule.initial_deposit_amount)
            : '500',
        initial_deposit_treatment: rule
            ? rule.initial_deposit_treatment
            : 'retained',
        payout_commencement_rule: rule
            ? rule.payout_commencement_rule
            : 'deposit_completion_and_date',
        payout_commencement_date: rule?.payout_commencement_date ?? '',
        rotation_method: rule ? rule.rotation_method : 'predetermined',
        allow_partial_contributions: rule
            ? rule.allow_partial_contributions
            : false,
        late_penalty_enabled: rule ? rule.late_penalty_enabled : true,
        late_penalty_fixed_amount: rule
            ? String(rule.late_penalty_fixed_amount)
            : '50',
        late_penalty_daily_rate: rule
            ? String(rule.late_penalty_daily_rate)
            : '0',
        late_penalty_grace_days: rule ? rule.late_penalty_grace_days : 3,
        terms_and_conditions: rule?.terms_and_conditions ?? '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post(`/groups/${group.id}/rules`, {
            onSuccess: () => {
                setOpen(false);
                reset();
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                    <Edit3 className="size-4" />
                    Configure rules
                </Button>
            </DialogTrigger>

            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-base">
                        <Edit3 className="size-4 text-brand-600" />
                        Configure financial rules — {group.name}
                    </DialogTitle>
                    <DialogDescription>
                        Changes apply immediately as the new active version. No
                        approval step is required.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="cfr-amt">
                                Contribution amount (ETB)
                            </Label>
                            <Input
                                id="cfr-amt"
                                type="number"
                                min={1}
                                step="0.01"
                                value={data.contribution_amount}
                                onChange={(e) =>
                                    setData(
                                        'contribution_amount',
                                        e.target.value,
                                    )
                                }
                                required
                                className="font-mono"
                            />
                            {errors.contribution_amount && (
                                <p className="text-xs text-destructive">
                                    {errors.contribution_amount}
                                </p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="cfr-freq">Frequency</Label>
                            <select
                                id="cfr-freq"
                                value={data.contribution_frequency}
                                onChange={(e) =>
                                    setData(
                                        'contribution_frequency',
                                        e.target
                                            .value as typeof data.contribution_frequency,
                                    )
                                }
                                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-none outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            >
                                <option value="monthly">
                                    Monthly (á‰ á‹ˆáˆ­)
                                </option>
                                <option value="fifteen_days">
                                    Every 15 days (á‰ á‹¨15 á‰€áŠ‘)
                                </option>
                                <option value="biweekly">
                                    Bi-weekly (á‰ áˆáˆˆá‰µ áˆ³áˆáŠ•á‰µ)
                                </option>
                                <option value="weekly">
                                    Weekly (á‰ áˆ³áˆáŠ•á‰µ)
                                </option>
                                <option value="daily">
                                    Daily (á‰ á‹¨á‰€áŠ‘)
                                </option>
                            </select>
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="cfr-round-days">
                                Round length (days)
                            </Label>
                            <Input
                                id="cfr-round-days"
                                type="number"
                                min={1}
                                max={90}
                                placeholder="15"
                                value={data.round_length_days}
                                onChange={(e) =>
                                    setData('round_length_days', e.target.value)
                                }
                            />
                            <p className="text-xs text-muted-foreground">
                                Leave blank to use the frequency preset. Set 15
                                for Abren Enedeg style rounds.
                            </p>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="cfr-share-based">
                                Share-based contributions
                            </Label>
                            <label
                                htmlFor="cfr-share-based"
                                className="flex h-10 cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-3 text-sm"
                            >
                                <input
                                    id="cfr-share-based"
                                    type="checkbox"
                                    checked={data.share_based}
                                    onChange={(e) =>
                                        setData('share_based', e.target.checked)
                                    }
                                />
                                Members may buy 0.25–5 shares
                            </label>
                        </div>
                    </div>

                    {data.share_based && (
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="cfr-min-shares">
                                    Minimum shares per member
                                </Label>
                                <Input
                                    id="cfr-min-shares"
                                    type="number"
                                    min={0.25}
                                    step={0.25}
                                    value={data.min_share_units}
                                    onChange={(e) =>
                                        setData(
                                            'min_share_units',
                                            e.target.value,
                                        )
                                    }
                                    className="font-mono"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="cfr-max-shares">
                                    Maximum shares per member
                                </Label>
                                <Input
                                    id="cfr-max-shares"
                                    type="number"
                                    min={0.25}
                                    step={0.25}
                                    value={data.max_share_units}
                                    onChange={(e) =>
                                        setData(
                                            'max_share_units',
                                            e.target.value,
                                        )
                                    }
                                    className="font-mono"
                                />
                            </div>
                            <p className="text-xs text-muted-foreground sm:col-span-2">
                                The contribution amount above is the value of
                                one full share. Each member’s round payment is
                                their shares × that amount.
                            </p>
                        </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="cfr-dep-rounds">
                                Deposit rounds
                            </Label>
                            <Input
                                id="cfr-dep-rounds"
                                type="number"
                                min={0}
                                max={12}
                                value={data.initial_deposit_rounds}
                                onChange={(e) =>
                                    setData(
                                        'initial_deposit_rounds',
                                        e.target.value,
                                    )
                                }
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="cfr-dep-amt">
                                Deposit amount per round (ETB)
                            </Label>
                            <Input
                                id="cfr-dep-amt"
                                type="number"
                                min={0}
                                step="0.01"
                                value={data.initial_deposit_amount}
                                onChange={(e) =>
                                    setData(
                                        'initial_deposit_amount',
                                        e.target.value,
                                    )
                                }
                                className="font-mono"
                            />
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="cfr-rot">Rotation method</Label>
                            <select
                                id="cfr-rot"
                                value={data.rotation_method}
                                onChange={(e) =>
                                    setData(
                                        'rotation_method',
                                        e.target
                                            .value as typeof data.rotation_method,
                                    )
                                }
                                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-none outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            >
                                <option value="predetermined">
                                    Predetermined fixed order
                                </option>
                                <option value="lottery">
                                    Lottery draw (á‹•áŒ£)
                                </option>
                                <option value="committee">
                                    Committee selection
                                </option>
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="cfr-grace">
                                Late penalty grace (days)
                            </Label>
                            <Input
                                id="cfr-grace"
                                type="number"
                                min={0}
                                max={30}
                                value={data.late_penalty_grace_days}
                                onChange={(e) =>
                                    setData(
                                        'late_penalty_grace_days',
                                        Number(e.target.value),
                                    )
                                }
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 border-t pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setOpen(false)}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            type="submit"
                            size="sm"
                            className="bg-brand-600 text-white hover:bg-brand-700"
                            disabled={processing}
                        >
                            {processing ? t('common.loading') : 'Save rules'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function RuleRow({ label, value }: { label: string; value: ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-4 border-b border-border/60 py-2 last:border-b-0">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-right text-xs font-semibold capitalize">
                {value}
            </dd>
        </div>
    );
}

function JoinRequestsPanel({ group }: { group: EqubGroup }) {
    const pendingRequests = (group.requests ?? []).filter(
        (r) => r.status === 'pending',
    );

    if (pendingRequests.length === 0) {
        return null;
    }

    return (
        <Card className="rounded-2xl border border-emerald-500/30 shadow-none">
            <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <UserPlus className="size-4 text-emerald-600" />
                        Pending join requests
                        <Badge className="bg-emerald-600 text-white">
                            {pendingRequests.length}
                        </Badge>
                    </CardTitle>
                    <CardDescription>
                        People who asked to join this circle. Approving enrolls
                        them as active members.
                    </CardDescription>
                </div>
            </CardHeader>
            <CardContent>
                <ul className="space-y-2.5">
                    {pendingRequests.map((r) => (
                        <li
                            key={r.id}
                            className="flex flex-col gap-2 rounded-xl border border-border/60 bg-muted/20 p-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                            <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-foreground">
                                    {r.member_profile?.full_name ??
                                        r.member_profile?.first_name ??
                                        `Request #${r.id}`}
                                    <span className="ml-2 font-mono text-[11px] text-muted-foreground">
                                        {r.member_profile?.member_number}
                                    </span>
                                </p>
                                {r.notes && (
                                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                        "{r.notes}â€
                                    </p>
                                )}
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                                <Button
                                    size="sm"
                                    className="bg-brand-600 text-white hover:bg-brand-700"
                                    onClick={() =>
                                        router.post(
                                            `/groups/${group.id}/requests/${r.id}/approve`,
                                            {},
                                            { preserveScroll: true },
                                        )
                                    }
                                >
                                    Approve
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="border-red-200 text-red-600 hover:bg-red-50"
                                    onClick={() =>
                                        router.post(
                                            `/groups/${group.id}/requests/${r.id}/reject`,
                                            {},
                                            { preserveScroll: true },
                                        )
                                    }
                                >
                                    Reject
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            </CardContent>
        </Card>
    );
}

function GroupsShowView({
    group,
    availableMembers,
    myMembershipStatus,
    groupPermissions = [],
    canManage,
    isAuthenticated,
    canJoin,
}: GroupsShowProps) {
    const { can } = usePermissions();
    const { t } = useTranslation();
    // Global permission OR group-scoped staff permission for this group.
    // Management controls are only rendered when the server also marked this
    // visit as manageable, so public viewers never see staff-only actions.
    const canGroup = (permission: string): boolean =>
        canManage && (can(permission) || groupPermissions.includes(permission));
    const rule = group.active_rule;
    const memberships = group.memberships ?? [];
    const activeCount = group.active_memberships_count ?? 0;
    const isFull = activeCount >= group.max_members;
    const totalShareUnits = memberships.reduce(
        (sum, membership) => sum + Number(membership.share_units ?? 1),
        0,
    );
    const pot = rule
        ? Number(rule.contribution_amount) *
          (rule.share_based
              ? totalShareUnits || rule.expected_members
              : rule.expected_members)
        : null;
    const [joining, setJoining] = useState(false);
    const [rulesModalOpen, setRulesModalOpen] = useState(false);
    const [joinError, setJoinError] = useState<string | null>(null);
    const baseContribution = Number(rule?.contribution_amount ?? 0);
    const [preferredAmount, setPreferredAmount] = useState(
        baseContribution > 0 ? String(baseContribution) : '1000',
    );
    const [schedulePref, setSchedulePref] = useState('');

    function requestToJoin() {
        setJoinError(null);
        setRulesModalOpen(true);
    }

    function confirmRequestToJoin() {
        setJoinError(null);
        setJoining(true);
        router.post(
            `/groups/${group.id}/join`,
            {
                preferred_contribution_amount: preferredAmount,
                schedule_preference: schedulePref || undefined,
                accepted_rules: true,
            },
            {
                preserveScroll: true,
                onSuccess: () => setRulesModalOpen(false),
                onError: (errors) => {
                    setRulesModalOpen(false);
                    const message = errors.group ?? errors.preferred_contribution_amount ?? errors.accepted_rules ?? errors.message;
                    setJoinError(
                        typeof message === 'string'
                            ? message
                            : 'Unable to join this group. Please try again.',
                    );
                },
                onFinish: () => setJoining(false),
            },
        );
    }

    const ruleRows: Array<[string, ReactNode]> = rule
        ? [
              ...(group.equb_subtype
                  ? [
                        [
                            'Equb type',
                            `${group.equb_type ? `${group.equb_type.replace('_', ' ')} · ` : ''}${group.equb_subtype}`,
                        ] as [string, ReactNode],
                    ]
                  : []),
              ...(group.duration_value && group.duration_unit
                  ? [
                        [
                            'Duration',
                            `${group.duration_value} ${group.duration_unit}`,
                        ] as [string, ReactNode],
                    ]
                  : []),
              ...(group.leader_name
                  ? [
                        [
                            'Equb leader',
                            `${group.leader_name}${group.leader_title ? ` (${group.leader_title})` : ''}${group.leader_phone ? ` · ${group.leader_phone}` : ''}`,
                        ] as [string, ReactNode],
                    ]
                  : []),
              [
                  'Contribution flexibility',
                  'Any preferred amount per round (partial, full, or multiple)',
              ],
              [
                  'Lottery priority',
                  'Full contributors first; 1/4 & 1/2 receive Equb at the end',
              ],
              [
                  'Late payment penalty',
                  rule.late_penalty_enabled
                      ? `Enabled · ${rule.late_penalty_grace_days} day grace`
                      : 'Disabled',
              ],
          ]
        : [];

    setLayoutProps({
        breadcrumbs: [
            {
                title: canManage
                    ? t('nav.equbGroups')
                    : t('groups.discovery.title'),
                href: '/groups',
            },
            { title: group.name, href: `/groups/${group.id}` },
        ],
    });

    return (
        <>
            <Head title={`${group.name} -- ${t('groups.circleDetail')}`} />

            <PageContainer>
                <PageHeader
                    eyebrow={`${t('groups.groupCode')}: ${group.group_code}`}
                    title={group.name}
                    description={
                        group.description ||
                        group.category ||
                        group.location ? (
                            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                {group.description && (
                                    <span>{group.description}</span>
                                )}
                                {group.category && (
                                    <span>
                                        {t('groups.category')}: {group.category}
                                    </span>
                                )}
                                {group.location && (
                                    <span className="inline-flex items-center gap-1">
                                        <MapPin className="size-3.5" />
                                        {group.location}
                                    </span>
                                )}
                            </span>
                        ) : undefined
                    }
                    icon={CircleDot}
                    backHref="/groups"
                    backLabel={
                        canManage
                            ? t('nav.equbGroups')
                            : t('groups.discovery.title')
                    }
                    actions={
                        <>
                            <StatusBadge status={group.status} showDot />
                            {canGroup('memberships.approve') &&
                                group.status !== 'completed' &&
                                group.status !== 'cancelled' && (
                                    <EnrollDialog
                                        group={group}
                                        availableMembers={availableMembers}
                                    />
                                )}

                            {!canManage && !isAuthenticated && (
                                <Button asChild size="sm">
                                    <Link href="/join-equb">
                                        {t('website.joinEqubAction')}
                                    </Link>
                                </Button>
                            )}

                            {!canManage && isAuthenticated && (
                                <>
                                    {myMembershipStatus === 'pending' && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            disabled
                                            className="border-emerald-500/40 text-emerald-700 dark:text-emerald-400"
                                        >
                                            Join request pending
                                        </Button>
                                    )}
                                    {myMembershipStatus === 'active' && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            disabled
                                            className="border-emerald-500/40 text-emerald-700 dark:text-emerald-400"
                                        >
                                            You are a member
                                        </Button>
                                    )}
                                    {!myMembershipStatus && (
                                        <div className="space-y-2.5 rounded-xl border border-border/70 bg-card p-3">
                                            <div className="space-y-1">
                                                <Label
                                                    htmlFor="join-preferred-amt"
                                                    className="text-xs"
                                                >
                                                    Preferred contribution / round (ETB)
                                                </Label>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {baseContribution > 0 &&
                                                        [
                                                            { label: '1/4', val: baseContribution * 0.25 },
                                                            { label: '1/2', val: baseContribution * 0.5 },
                                                            { label: 'Full', val: baseContribution },
                                                            { label: '2x', val: baseContribution * 2 },
                                                        ].map((preset) => (
                                                            <Button
                                                                key={preset.label}
                                                                type="button"
                                                                size="sm"
                                                                variant={
                                                                    Number(preferredAmount) === preset.val
                                                                        ? 'default'
                                                                        : 'outline'
                                                                }
                                                                className="h-7 px-2 text-xs"
                                                                onClick={() =>
                                                                    setPreferredAmount(String(preset.val))
                                                                }
                                                            >
                                                                {preset.label}
                                                            </Button>
                                                        ))}
                                                </div>
                                                <Input
                                                    id="join-preferred-amt"
                                                    type="number"
                                                    min={1}
                                                    step="0.01"
                                                    value={preferredAmount}
                                                    onChange={(e) =>
                                                        setPreferredAmount(e.target.value)
                                                    }
                                                    className="h-9 font-mono text-sm"
                                                />
                                                <Input
                                                    type="text"
                                                    placeholder="Schedule preference (optional)"
                                                    value={schedulePref}
                                                    onChange={(e) =>
                                                        setSchedulePref(e.target.value)
                                                    }
                                                    className="h-8 text-xs"
                                                />
                                            </div>
                                            <Button
                                                size="sm"
                                                onClick={requestToJoin}
                                                disabled={joining || !canJoin}
                                                className="w-full bg-brand-600 text-white shadow-none hover:bg-brand-700 disabled:bg-muted disabled:text-muted-foreground"
                                            >
                                                <UserPlus className="size-4" />
                                                {canJoin
                                                    ? joining
                                                        ? 'Joining…'
                                                        : 'Join group'
                                                    : isFull
                                                      ? 'Group full'
                                                      : 'Unavailable'}
                                            </Button>
                                            {joinError && (
                                                <p
                                                    className="text-xs text-destructive"
                                                    role="alert"
                                                >
                                                    {joinError}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </>
                            )}
                        </>
                    }
                />

                <RulesAgreementModal
                    open={rulesModalOpen}
                    onOpenChange={setRulesModalOpen}
                    group={group}
                    submitting={joining}
                    onConfirm={confirmRequestToJoin}
                />

                {canGroup('memberships.approve') && (
                    <JoinRequestsPanel group={group} />
                )}

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <SummaryCard
                        label={t('groups.activeMembers')}
                        value={`${activeCount} / ${group.max_members}`}
                        hint={t('groups.maxMembers')}
                        icon={Users}
                        tone="brand"
                    />
                    <SummaryCard
                        label={t('groups.contributionAmount')}
                        value={
                            rule ? formatEtb(rule.contribution_amount) : '--'
                        }
                        hint={
                            rule
                                ? `${t('groups.contributionFrequency')}: ${rule.contribution_frequency}`
                                : 'Pending rule'
                        }
                        icon={Coins}
                        tone="neutral"
                    />
                    <SummaryCard
                        label={t('groups.depositRounds')}
                        value={rule ? `${rule.initial_deposit_rounds}` : '--'}
                        hint={
                            rule && rule.initial_deposit_rounds > 0
                                ? `${formatEtb(rule.initial_deposit_amount)} per round`
                                : 'No initial deposit'
                        }
                        icon={ShieldCheck}
                        tone="brand"
                    />
                    <SummaryCard
                        label={t('groups.rotationMethod')}
                        value={
                            rule?.rotation_method === 'predetermined'
                                ? 'Fixed order'
                                : (rule?.rotation_method ?? '--')
                        }
                        hint={
                            pot !== null
                                ? `Pot: ${formatEtb(pot)}`
                                : t('groups.rotationMethod')
                        }
                        icon={RotateCw}
                        tone="neutral"
                    />
                </div>

                <div className="grid gap-5">
                    {rule ? (
                        <Card className="rounded-2xl border border-border/70 shadow-none">
                            <CardHeader className="flex flex-row items-start justify-between gap-3">
                                <div>
                                    <CardTitle className="text-base font-semibold">
                                        {t('groups.activeRules')}
                                    </CardTitle>
                                    <CardDescription>
                                        Version {rule.version}
                                        {canManage &&
                                            ` · ${rule.configured_by?.name ?? 'System administrator'}`}
                                    </CardDescription>
                                </div>
                                {pot !== null && (
                                    <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                        {formatEtb(pot)}
                                    </span>
                                )}
                            </CardHeader>
                            <CardContent>
                                <dl className="grid gap-x-8 sm:grid-cols-2">
                                    {ruleRows.map(([label, value]) => (
                                        <RuleRow
                                            key={label}
                                            label={label}
                                            value={value}
                                        />
                                    ))}
                                </dl>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card className="rounded-2xl border border-border/70 shadow-none">
                            <CardContent className="py-4">
                                <EmptyState
                                    title="No active rules"
                                    description="Configure contribution and deposit rules to start operating this circle."
                                />
                            </CardContent>
                        </Card>
                    )}
                </div>

                {canManage && (
                    <Card className="rounded-2xl border border-border/70 shadow-none">
                        <CardHeader className="flex flex-row items-start justify-between gap-3">
                            <div>
                                <CardTitle className="text-base">
                                    Enrolled members &amp; payout rotation
                                </CardTitle>
                                <CardDescription>
                                    {activeCount} active members of{' '}
                                    {group.max_members} maximum capacity
                                </CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <DataTable
                                rows={memberships}
                                getRowKey={(m: EqubMembership) => m.id}
                                empty={
                                    <EmptyState
                                        title="No members enrolled"
                                        description="Use Enroll Member above to add registered members to this Equb circle."
                                    />
                                }
                                columns={[
                                    {
                                        key: 'name',
                                        header: 'Member',
                                        mobileLabel: 'Member',
                                        render: (m) => (
                                            <div>
                                                <div className="text-sm font-semibold">
                                                    {m.member_profile
                                                        ?.full_name ?? '--'}
                                                </div>
                                                <div className="font-mono text-xs text-muted-foreground">
                                                    {m.membership_number} ·{' '}
                                                    {m.member_profile?.phone}
                                                </div>
                                            </div>
                                        ),
                                    },
                                    {
                                        key: 'role',
                                        header: 'Role',
                                        mobileLabel: 'Role',
                                        render: (m) => (
                                            <Badge
                                                variant={
                                                    m.role === 'organizer'
                                                        ? 'default'
                                                        : 'secondary'
                                                }
                                                className="text-xs capitalize"
                                            >
                                                {m.role}
                                            </Badge>
                                        ),
                                    },
                                    ...(rule?.share_based
                                        ? [
                                              {
                                                  key: 'shares',
                                                  header: 'Shares',
                                                  mobileLabel: 'Shares',
                                                  render: (
                                                      m: EqubMembership,
                                                  ) => (
                                                      <div>
                                                          <span className="font-mono text-sm font-semibold">
                                                              {m.share_units}
                                                          </span>
                                                          <div className="text-[11px] text-muted-foreground">
                                                              {formatEtb(
                                                                  Number(
                                                                      m.share_units,
                                                                  ) *
                                                                      Number(
                                                                          rule.contribution_amount,
                                                                      ),
                                                              )}{' '}
                                                              / round
                                                          </div>
                                                      </div>
                                                  ),
                                              },
                                          ]
                                        : []),
                                    {
                                        key: 'order',
                                        header: 'Payout order',
                                        mobileLabel: 'Payout order',
                                        render: (m) => {
                                            if (canGroup('groups.update')) {
                                                return (
                                                    <input
                                                        type="number"
                                                        min={1}
                                                        defaultValue={m.payout_order_number ?? ''}
                                                        placeholder="--"
                                                        aria-label={`Payout order for ${m.member_profile?.full_name ?? m.membership_number}`}
                                                        className="h-8 w-20 rounded-md border border-input bg-background px-2 font-mono text-xs"
                                                        onBlur={(e) => {
                                                            const val = e.target.value.trim();
                                                            const next = val === '' ? null : Number(val);
                                                            if (next !== (m.payout_order_number ?? null)) {
                                                                router.post(
                                                                    `/groups/${group.id}/schedule`,
                                                                    {
                                                                        member_orders: [
                                                                            {
                                                                                membership_id: m.id,
                                                                                payout_order_number: next,
                                                                            },
                                                                        ],
                                                                    },
                                                                    { preserveScroll: true },
                                                                );
                                                            }
                                                        }}
                                                    />
                                                );
                                            }

                                            return (
                                                <span className="font-mono text-sm font-semibold">
                                                    {m.payout_order_number
                                                        ? `#${m.payout_order_number}`
                                                        : '--'}
                                                </span>
                                            );
                                        },
                                    },
                                    {
                                        key: 'status',
                                        header: 'Enrollment',
                                        mobileLabel: 'Enrollment',
                                        render: (m) => (
                                            <StatusBadge status={m.status} />
                                        ),
                                    },
                                    {
                                        key: 'joined',
                                        header: 'Joined',
                                        mobileLabel: 'Joined',
                                        hideOnMobile: true,
                                        render: (m) => (
                                            <span className="text-xs text-muted-foreground">
                                                {new Date(
                                                    m.joined_at,
                                                ).toLocaleDateString()}
                                            </span>
                                        ),
                                    },
                                    {
                                        key: 'actions',
                                        header: '',
                                        className: 'text-right',
                                        cellClassName: 'text-right',
                                        render: (m) => (
                                            <div className="flex flex-wrap items-center justify-end gap-1">
                                                <MembershipActions
                                                    group={group}
                                                    membership={m}
                                                    canManage={canGroup(
                                                        'memberships.suspend',
                                                    )}
                                                />
                                                {m.member_profile &&
                                                    canGroup(
                                                        'members.view',
                                                    ) && (
                                                        <Button
                                                            asChild
                                                            size="sm"
                                                            variant="ghost"
                                                        >
                                                            <Link
                                                                href={`/members/${m.member_profile_id}`}
                                                            >
                                                                Profile
                                                            </Link>
                                                        </Button>
                                                    )}
                                            </div>
                                        ),
                                    },
                                ]}
                            />
                        </CardContent>
                    </Card>
                )}
            </PageContainer>
        </>
    );
}

type GroupsAgreementsProps = {
    group: {
        id: number;
        name: string;
        group_code: string;
        status: string;
    };
    agreements: GroupAgreement[];
    activeAgreement: Pick<
        GroupAgreement,
        'id' | 'title' | 'version' | 'terms'
    > | null;
    canManage: boolean;
    canAccept: boolean;
};

const textareaClass =
    'flex min-h-32 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-none outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50';

function GroupsAgreementsView({
    group,
    agreements,
    activeAgreement,
    canManage,
    canAccept,
}: GroupsAgreementsProps) {
    const { t } = useTranslation();
    const [confirmed, setConfirmed] = useState(false);
    const [accepting, setAccepting] = useState(false);

    const publish = useForm({ title: '', terms: '' });

    setLayoutProps({
        breadcrumbs: [
            { title: t('nav.equbGroups'), href: '/groups' },
            { title: group.name, href: `/groups/${group.id}` },
            {
                title: t('nav.agreements'),
                href: `/groups/${group.id}/agreements`,
            },
        ],
    });

    const submitPublish = (event: FormEvent) => {
        event.preventDefault();
        publish.post(`/groups/${group.id}/agreements`, {
            preserveScroll: true,
            onSuccess: () => publish.reset(),
        });
    };

    const accept = () => {
        if (!activeAgreement || !confirmed) {
            return;
        }

        setAccepting(true);
        router.post(
            `/groups/${group.id}/agreements/${activeAgreement.id}/accept`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setAccepting(false),
            },
        );
    };

    return (
        <>
            <Head title={`${t('nav.agreements')} — ${group.name}`} />

            <PageContainer>
                <PageHeader
                    eyebrow={`${t('groups.groupCode')}: ${group.group_code}`}
                    title={t('modules.agreements.title')}
                    description={t('modules.agreements.description')}
                    icon={FileText}
                    backHref={`/groups/${group.id}`}
                    backLabel={t('groups.groupDetails')}
                    actions={<StatusBadge status={group.status} showDot />}
                />

                <div className="grid gap-5 lg:grid-cols-3">
                    <div className="space-y-5 lg:col-span-2">
                        <Card className="rounded-2xl border-border/70 shadow-none">
                            <CardHeader>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <CardTitle className="text-base">
                                        {t('modules.agreements.active')}
                                    </CardTitle>
                                    {activeAgreement && (
                                        <Badge
                                            variant="outline"
                                            className="font-mono"
                                        >
                                            v{activeAgreement.version}
                                        </Badge>
                                    )}
                                </div>
                                <CardDescription>
                                    {activeAgreement?.title ??
                                        t('modules.agreements.noActive')}
                                </CardDescription>
                            </CardHeader>
                            {activeAgreement && (
                                <CardContent className="space-y-4">
                                    <div className="max-h-96 overflow-y-auto rounded-xl border border-border/60 bg-muted/20 p-4 text-sm whitespace-pre-wrap text-foreground/90">
                                        {activeAgreement.terms}
                                    </div>
                                    {canAccept && (
                                        <div className="space-y-3 rounded-xl border border-brand-500/30 bg-brand-500/5 p-4">
                                            <label className="flex items-start gap-2 text-sm">
                                                <Checkbox
                                                    checked={confirmed}
                                                    onCheckedChange={(
                                                        checked,
                                                    ) =>
                                                        setConfirmed(
                                                            checked === true,
                                                        )
                                                    }
                                                    className="mt-0.5"
                                                />
                                                <span>
                                                    {t(
                                                        'modules.agreements.acceptConfirmation',
                                                    )}
                                                </span>
                                            </label>
                                            <Button
                                                size="sm"
                                                disabled={
                                                    !confirmed || accepting
                                                }
                                                onClick={accept}
                                                className="bg-brand-600 text-white hover:bg-brand-700"
                                            >
                                                <CheckCircle2 className="size-4" />
                                                {t('modules.agreements.accept')}
                                            </Button>
                                        </div>
                                    )}
                                </CardContent>
                            )}
                        </Card>

                        <Card className="rounded-2xl border-border/70 shadow-none">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {t('modules.agreements.history')}
                                </CardTitle>
                                <CardDescription>
                                    {t('modules.agreements.publishDescription')}
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {agreements.length === 0 ? (
                                    <p className="py-6 text-center text-sm text-muted-foreground">
                                        {t('modules.agreements.noActive')}
                                    </p>
                                ) : (
                                    <ul className="space-y-2.5">
                                        {agreements.map((agreement) => (
                                            <li
                                                key={agreement.id}
                                                className="flex flex-col gap-2 rounded-xl border border-border/60 p-3 sm:flex-row sm:items-center sm:justify-between"
                                            >
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-sm font-semibold">
                                                            {agreement.title}
                                                        </span>
                                                        <Badge
                                                            variant="outline"
                                                            className="font-mono"
                                                        >
                                                            v{agreement.version}
                                                        </Badge>
                                                        {agreement.is_active && (
                                                            <StatusBadge status="active" />
                                                        )}
                                                    </div>
                                                    {canManage && (
                                                        <p className="mt-1 text-xs text-muted-foreground">
                                                            {agreement
                                                                .published_by
                                                                ?.name ??
                                                                '—'}{' '}
                                                            ·{' '}
                                                            {agreement.published_at
                                                                ? new Date(
                                                                      agreement.published_at,
                                                                  ).toLocaleString()
                                                                : '—'}{' '}
                                                            ·{' '}
                                                            {
                                                                agreement.accepted_count
                                                            }{' '}
                                                            {t(
                                                                'modules.agreements.acceptedCount',
                                                            ).toLowerCase()}
                                                        </p>
                                                    )}
                                                </div>
                                                {canManage &&
                                                    !agreement.is_active && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() =>
                                                                router.post(
                                                                    `/groups/${group.id}/agreements/${agreement.id}/publish`,
                                                                    {},
                                                                    {
                                                                        preserveScroll: true,
                                                                    },
                                                                )
                                                            }
                                                        >
                                                            {t(
                                                                'modules.lifecycle.activate',
                                                            )}
                                                        </Button>
                                                    )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {canManage && (
                        <Card className="h-fit rounded-2xl border-border/70 shadow-none">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {t('modules.agreements.publish')}
                                </CardTitle>
                                <CardDescription>
                                    {t('modules.agreements.manageHint')}
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <form
                                    onSubmit={submitPublish}
                                    className="space-y-4"
                                >
                                    <div className="space-y-1.5">
                                        <Label htmlFor="agreement-title">
                                            {t('modules.agreements.titleLabel')}
                                        </Label>
                                        <Input
                                            id="agreement-title"
                                            value={publish.data.title}
                                            onChange={(event) =>
                                                publish.setData(
                                                    'title',
                                                    event.target.value,
                                                )
                                            }
                                            required
                                        />
                                        <InputError
                                            message={publish.errors.title}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="agreement-terms">
                                            {t('modules.agreements.termsLabel')}
                                        </Label>
                                        <textarea
                                            id="agreement-terms"
                                            className={textareaClass}
                                            value={publish.data.terms}
                                            onChange={(event) =>
                                                publish.setData(
                                                    'terms',
                                                    event.target.value,
                                                )
                                            }
                                            required
                                        />
                                        <InputError
                                            message={publish.errors.terms}
                                        />
                                    </div>
                                    <Button
                                        type="submit"
                                        size="sm"
                                        disabled={publish.processing}
                                        className="w-full bg-brand-600 text-white hover:bg-brand-700"
                                    >
                                        <Send className="size-4" />
                                        {publish.processing
                                            ? t('common.loading')
                                            : t('modules.agreements.publish')}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    )}

                    {!canManage && (
                        <Card className="h-fit rounded-2xl border-border/70 shadow-none">
                            <CardContent className="py-5 text-sm text-muted-foreground">
                                <Link
                                    href={`/groups/${group.id}`}
                                    className="font-medium text-brand-700 hover:underline dark:text-brand-300"
                                >
                                    {t('groups.groupDetails')}
                                </Link>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </PageContainer>
        </>
    );
}


type GroupsPageProps =
    | ({ view: 'index' } & GroupsIndexProps)
    | { view: 'create' }
    | ({ view: 'show' } & GroupsShowProps)
    | ({ view: 'agreements' } & GroupsAgreementsProps);

export default function Groups(props: GroupsPageProps) {
    switch (props.view) {
        case 'create':
            return <GroupsCreateView />;
        case 'show':
            return <GroupsShowView {...props} />;
        case 'agreements':
            return <GroupsAgreementsView {...props} />;
        case 'index':
        default:
            return <GroupsIndexView {...(props as GroupsIndexProps)} />;
    }
}
