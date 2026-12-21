import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Briefcase,
    Building2,
    CheckCircle2,
    Crown,
    KeyRound,
    MapPin,
    Package,
    Plus,
    Sparkles,
    Trash2,
    Users,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { formatEtb } from '@/components/money';
import { GroupInfoModal } from '@/components/public/group-info-modal';
import { PhoneNumberInput } from '@/components/public/phone-number-input';
import { RulesAgreementModal } from '@/components/public/rules-agreement-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import { store as joinEqubStore } from '@/routes/join-equb';
import type { EqubGroup, EqubTypeOption } from '@/types/equb';
import { FREQUENCY_LABELS } from '@/types/equb';

interface MemberDraft {
    full_name: string;
    phone_digits: string;
}

interface JoinEqubSetupProps {
    user: {
        name: string;
        phone_digits: string;
    };
    selectedType?: EqubTypeOption;
    discoverableGroups?: EqubGroup[];
}

const PRESETS: Record<Exclude<EqubTypeOption, 'custom'>, string[]> = {
    item: [
        'Refrigerator',
        'TV & Home Electronics',
        'Furniture',
        'Kitchen Appliances',
        'Motorcycle / Vehicle',
        'Smartphone / Laptop',
    ],
    company: [
        'Company Staff Equb',
        'Business Working Capital',
        'Shop & Retail Inventory',
        'SME Partners Equb',
    ],
    work_type: [
        'Driver (Taxi / Ride / Truck)',
        'Construction / Daily Worker',
        'Teacher / Educator',
        'Merchant / Trader',
        'Health Worker',
        'Tailor / Artisan',
        'Office / Tech Worker',
    ],
};

const SELECT_CLASS =
    'border-input bg-background flex h-11 w-full rounded-lg border px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]';

export default function JoinEqubSetupPage({
    user,
    selectedType = 'item',
    discoverableGroups = [],
}: JoinEqubSetupProps) {
    const { t } = useTranslation();

    // Two primary modes after registering: Join an existing Equb OR Create your own Equb
    const [mode, setMode] = useState<'existing' | 'create'>('existing');
    const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
    const [filterType, setFilterType] = useState<'all' | EqubTypeOption>('all');
    const [joiningGroupId, setJoiningGroupId] = useState<number | null>(null);
    const [viewingGroup, setViewingGroup] = useState<EqubGroup | null>(null);
    const [pendingJoinGroup, setPendingJoinGroup] = useState<EqubGroup | null>(
        null,
    );
    const [pendingInviteSubmit, setPendingInviteSubmit] = useState(false);

    const inviteForm = useForm({
        invite_code: '',
    });

    const form = useForm<{
        equb_type: EqubTypeOption;
        equb_subtype: string;
        name: string;
        description: string;
        location: string;
        visibility: 'public' | 'invite_only' | 'private';
        contribution_amount: string;
        contribution_frequency:
            | 'daily'
            | 'weekly'
            | 'fifteen_days'
            | 'biweekly'
            | 'monthly';
        duration_value: string;
        duration_unit: 'days' | 'weeks' | 'months' | 'rounds';
        rotation_method: 'lottery' | 'predetermined';
        leader_name: string;
        leader_phone_digits: string;
        leader_title: string;
        leader_address: string;
        leader_id_number: string;
        members: MemberDraft[];
    }>({
        equb_type: selectedType,
        equb_subtype:
            selectedType === 'custom' ? '' : (PRESETS[selectedType][0] ?? ''),
        name: '',
        description: '',
        location: 'Addis Ababa',
        visibility: 'public',
        contribution_amount: '5000',
        contribution_frequency: 'monthly',
        duration_value: '12',
        duration_unit: 'months',
        rotation_method: 'lottery',
        leader_name: user.name || '',
        leader_phone_digits: user.phone_digits || '',
        leader_title: 'Equb Leader',
        leader_address: '',
        leader_id_number: '',
        members: [
            {
                full_name: user.name || '',
                phone_digits: user.phone_digits || '',
            },
            {
                full_name: '',
                phone_digits: '',
            },
        ],
    });

    const equbTypes = [
        {
            key: 'item' as const,
            icon: Package,
            title: t('website.setupTypeItemTitle'),
            description: t('website.setupTypeItemDesc'),
        },
        {
            key: 'company' as const,
            icon: Building2,
            title: t('website.setupTypeCompanyTitle'),
            description: t('website.setupTypeCompanyDesc'),
        },
        {
            key: 'work_type' as const,
            icon: Briefcase,
            title: t('website.setupTypeWorkTitle'),
            description: t('website.setupTypeWorkDesc'),
        },
        {
            key: 'custom' as const,
            icon: Sparkles,
            title: t('website.setupTypeCustomTitle'),
            description: t('website.setupTypeCustomDesc'),
        },
    ];

    const selectType = (typeKey: EqubTypeOption) => {
        form.setData((prev) => ({
            ...prev,
            equb_type: typeKey,
            equb_subtype:
                typeKey === 'custom' ? '' : (PRESETS[typeKey][0] ?? ''),
        }));
    };

    const updateMember = (
        index: number,
        field: keyof MemberDraft,
        value: string,
    ) => {
        const next = form.data.members.map((member, idx) =>
            idx === index ? { ...member, [field]: value } : member,
        );
        form.setData('members', next);
    };

    const addMemberRow = () => {
        form.setData('members', [
            ...form.data.members,
            { full_name: '', phone_digits: '' },
        ]);
    };

    const removeMemberRow = (index: number) => {
        if (form.data.members.length <= 2) {
            return;
        }
        form.setData(
            'members',
            form.data.members.filter((_, idx) => idx !== index),
        );
    };

    const handleJoinExisting = (group: EqubGroup) => {
        setPendingJoinGroup(group);
    };

    const confirmJoinExisting = () => {
        if (!pendingJoinGroup) {
            return;
        }
        const target = pendingJoinGroup;
        setJoiningGroupId(target.id);
        router.post(
            `/groups/${target.id}/join`,
            {
                preferred_contribution_amount:
                    target.active_rule?.contribution_amount ?? undefined,
                accepted_rules: true,
            },
            {
                onSuccess: () => setPendingJoinGroup(null),
                onFinish: () => setJoiningGroupId(null),
            },
        );
    };

    const handleJoinByCode = (e: FormEvent) => {
        e.preventDefault();
        if (!inviteForm.data.invite_code.trim()) {
            return;
        }
        setPendingInviteSubmit(true);
    };

    const confirmJoinByCode = () => {
        inviteForm.transform((data) => ({
            ...data,
            accepted_rules: true,
        }));
        inviteForm.post('/groups/join-by-code', {
            onSuccess: () => setPendingInviteSubmit(false),
        });
    };

    const handleCreateSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.post(joinEqubStore.url());
    };

    const filteredGroups =
        filterType === 'all'
            ? discoverableGroups
            : discoverableGroups.filter((g) => g.equb_type === filterType);

    const amountNumeric = Number(form.data.contribution_amount) || 0;
    const estimatedPot = amountNumeric * form.data.members.length;
    const formErrors = form.errors as Record<string, string | undefined>;

    const canAdvanceFromStep = (step: 1 | 2 | 3): boolean => {
        if (step === 1) {
            return (
                form.data.equb_subtype.trim().length >= 2 &&
                form.data.name.trim().length >= 2
            );
        }
        if (step === 2) {
            return (
                Number(form.data.contribution_amount) >= 1 &&
                Number(form.data.duration_value) >= 1
            );
        }
        return (
            form.data.leader_name.trim().length >= 2 &&
            form.data.leader_phone_digits.length === 9
        );
    };

    return (
        <>
            <Head title={t('website.setupPageTitle')} />

            {/* Top Emerald Header */}
            <section className="bg-gradient-to-br from-[#042f2e] via-[#0b4f4a] to-[#0f172a] py-10 text-white sm:py-12">
                <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-end sm:px-6 lg:px-8">
                    <div>
                        <p className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-teal-200 uppercase">
                            <Sparkles className="size-3 text-amber-300" />
                            {t('website.setupEyebrow')}
                        </p>
                        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                            {t('website.setupTitle')}
                        </h1>
                    </div>
                    <Button
                        asChild
                        variant="outline"
                        className="rounded-full border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                    >
                        <Link href="/my-equb">
                            {t('website.myEqubNav')}
                            <ArrowRight className="size-4" />
                        </Link>
                    </Button>
                </div>
            </section>

            {/* Step 2 Choice Cards: Insert into Existing Equb OR Create Own Equb */}
            <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                <div className="grid gap-4 md:grid-cols-2">
                    <button
                        type="button"
                        onClick={() => setMode('existing')}
                        className={cn(
                            'flex items-start gap-4 rounded-2xl border p-5 text-left transition-all',
                            mode === 'existing'
                                ? 'border-brand-600 bg-brand-50/70 ring-2 ring-brand-600/20 dark:border-brand-400 dark:bg-brand-950/30'
                                : 'border-border bg-white hover:border-brand-600/40 dark:bg-card',
                        )}
                    >
                        <div
                            className={cn(
                                'flex size-11 shrink-0 items-center justify-center rounded-xl',
                                mode === 'existing'
                                    ? 'bg-brand-600 text-white'
                                    : 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400',
                            )}
                        >
                            <Users className="size-5" />
                        </div>
                        <div>
                            <div className="text-base font-bold text-charcoal dark:text-foreground">
                                {t('website.setupChoiceExistingTitle')}
                            </div>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {t('website.setupChoiceExistingDesc')}
                            </p>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => setMode('create')}
                        className={cn(
                            'flex items-start gap-4 rounded-2xl border p-5 text-left transition-all',
                            mode === 'create'
                                ? 'border-brand-600 bg-brand-50/70 ring-2 ring-brand-600/20 dark:border-brand-400 dark:bg-brand-950/30'
                                : 'border-border bg-white hover:border-brand-600/40 dark:bg-card',
                        )}
                    >
                        <div
                            className={cn(
                                'flex size-11 shrink-0 items-center justify-center rounded-xl',
                                mode === 'create'
                                    ? 'bg-brand-600 text-white'
                                    : 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400',
                            )}
                        >
                            <Plus className="size-5" />
                        </div>
                        <div>
                            <div className="text-base font-bold text-charcoal dark:text-foreground">
                                {t('website.setupChoiceCreateTitle')}
                            </div>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {t('website.setupChoiceCreateDesc')}
                            </p>
                        </div>
                    </button>
                </div>

                {/* MODE A: INSERT INTO EXISTING EQUB */}
                {mode === 'existing' && (
                    <div className="mt-8 space-y-6">
                        {/* Invite Code Bar */}
                        <form
                            onSubmit={handleJoinByCode}
                            className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-5 shadow-xs sm:flex-row sm:items-end dark:bg-card"
                        >
                            <div className="flex-1 space-y-1.5">
                                <Label htmlFor="invite-code">
                                    {t('website.setupInviteCodeLabel')}
                                </Label>
                                <div className="relative">
                                    <KeyRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        id="invite-code"
                                        required
                                        placeholder={t(
                                            'website.setupInviteCodePlaceholder',
                                        )}
                                        value={inviteForm.data.invite_code}
                                        onChange={(e) =>
                                            inviteForm.setData(
                                                'invite_code',
                                                e.target.value,
                                            )
                                        }
                                        className="h-11 pl-9"
                                    />
                                </div>
                                <InputError
                                    message={inviteForm.errors.invite_code}
                                />
                            </div>
                            <Button
                                type="submit"
                                disabled={inviteForm.processing}
                                className="h-11 rounded-xl bg-brand-600 px-6 text-white hover:bg-brand-700"
                            >
                                {t('website.setupInviteCodeButton')}
                            </Button>
                        </form>

                        {/* Type Filter Pills */}
                        <div className="flex flex-wrap gap-2">
                            {(
                                [
                                    { key: 'all', label: t('website.setupFilterAll') },
                                    { key: 'item', label: t('website.setupTypeItemTitle') },
                                    { key: 'company', label: t('website.setupTypeCompanyTitle') },
                                    { key: 'work_type', label: t('website.setupTypeWorkTitle') },
                                    { key: 'custom', label: t('website.setupTypeCustomTitle') },
                                ] as const
                            ).map((chip) => (
                                <button
                                    key={chip.key}
                                    type="button"
                                    onClick={() => setFilterType(chip.key)}
                                    className={cn(
                                        'rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors',
                                        filterType === chip.key
                                            ? 'border-brand-600 bg-brand-600 text-white'
                                            : 'border-border bg-white text-muted-foreground hover:text-foreground dark:bg-card',
                                    )}
                                >
                                    {chip.label}
                                </button>
                            ))}
                        </div>

                        {filteredGroups.length > 0 ? (
                            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                                {filteredGroups.map((group) => {
                                    const rule = group.active_rule;
                                    const freq = rule?.contribution_frequency
                                        ? (FREQUENCY_LABELS[
                                              rule.contribution_frequency
                                          ] ?? rule.contribution_frequency)
                                        : '—';

                                    return (
                                        <div
                                            key={group.id}
                                            className="flex flex-col justify-between rounded-2xl border border-border bg-white p-6 shadow-xs dark:bg-card"
                                        >
                                            <div>
                                                <span className="text-[11px] font-semibold tracking-wider text-brand-600 uppercase dark:text-brand-400">
                                                    {group.equb_subtype ||
                                                        group.category ||
                                                        'Equb'}
                                                </span>
                                                <h3 className="mt-1 text-lg font-bold text-charcoal dark:text-foreground">
                                                    {group.name}
                                                </h3>

                                                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#f5f9f8] p-3 dark:bg-muted/60">
                                                    <div>
                                                        <div className="text-[11px] text-muted-foreground">
                                                            {t(
                                                                'website.groupsPerRound',
                                                            )}
                                                        </div>
                                                        <div className="text-sm font-bold tabular-nums">
                                                            {formatEtb(
                                                                rule?.contribution_amount,
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div className="text-[11px] text-muted-foreground">
                                                            {freq}
                                                        </div>
                                                        <div className="text-sm font-bold tabular-nums">
                                                            {group.active_memberships_count ??
                                                                0}{' '}
                                                            / {group.max_members}{' '}
                                                            {t(
                                                                'website.groupsMembersLabel',
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {group.location && (
                                                    <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                                                        <MapPin className="size-3.5 text-brand-600" />
                                                        <span>
                                                            {group.location}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="mt-5 flex gap-2">
                                                <Button
                                                    type="button"
                                                    disabled={
                                                        joiningGroupId ===
                                                        group.id
                                                    }
                                                    onClick={() =>
                                                        handleJoinExisting(
                                                            group,
                                                        )
                                                    }
                                                    className="flex-1 rounded-xl bg-brand-600 text-white hover:bg-brand-700"
                                                >
                                                    {joiningGroupId ===
                                                        group.id && (
                                                        <Spinner className="mr-1.5" />
                                                    )}
                                                    {t(
                                                        'website.setupJoinNowButton',
                                                    )}
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() =>
                                                        setViewingGroup(group)
                                                    }
                                                    className="rounded-xl"
                                                >
                                                    {t(
                                                        'website.groupsViewDetails',
                                                    )}
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="rounded-2xl border border-dashed border-border bg-white p-8 text-center dark:bg-card">
                                <p className="text-sm text-muted-foreground">
                                    {t('website.groupsEmptyDesc')}
                                </p>
                                <Button
                                    type="button"
                                    onClick={() => setMode('create')}
                                    className="mt-4 rounded-xl bg-brand-600 text-white hover:bg-brand-700"
                                >
                                    {t('website.setupChoiceCreateTitle')}
                                </Button>
                            </div>
                        )}
                    </div>
                )}

                {/* MODE B: CREATE YOUR OWN EQUB (STEP-BY-STEP WIZARD) */}
                {mode === 'create' && (
                    <form
                        onSubmit={handleCreateSubmit}
                        className="mt-8 rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8 dark:bg-card"
                    >
                        {/* Stepper Progress Header */}
                        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
                            <div className="text-xs font-semibold tracking-wider text-brand-700 uppercase dark:text-brand-300">
                                {t('website.setupStepOf')} {wizardStep} / 4
                            </div>
                            <div className="flex items-center gap-2">
                                {([1, 2, 3, 4] as const).map((stepNum) => (
                                    <button
                                        key={stepNum}
                                        type="button"
                                        onClick={() => setWizardStep(stepNum)}
                                        className={cn(
                                            'flex size-8 items-center justify-center rounded-full text-xs font-bold transition-all',
                                            wizardStep === stepNum
                                                ? 'bg-brand-600 text-white shadow-sm'
                                                : wizardStep > stepNum
                                                  ? 'bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300'
                                                  : 'bg-muted text-muted-foreground',
                                        )}
                                    >
                                        {wizardStep > stepNum ? (
                                            <CheckCircle2 className="size-4" />
                                        ) : (
                                            stepNum
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* WIZARD STEP 1: EQUB TYPE & NAME */}
                        {wizardStep === 1 && (
                            <div className="space-y-6">
                                <h2 className="text-lg font-bold text-charcoal dark:text-foreground">
                                    {t('website.setupStepTypeTitle')}
                                </h2>

                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                    {equbTypes.map(
                                        ({
                                            key,
                                            icon: Icon,
                                            title,
                                            description,
                                        }) => {
                                            const active =
                                                form.data.equb_type === key;
                                            return (
                                                <button
                                                    key={key}
                                                    type="button"
                                                    onClick={() =>
                                                        selectType(key)
                                                    }
                                                    className={cn(
                                                        'flex flex-col items-start rounded-2xl border p-4 text-left transition-all',
                                                        active
                                                            ? 'border-brand-600 bg-brand-50/70 ring-2 ring-brand-600/20 dark:border-brand-400 dark:bg-brand-950/30'
                                                            : 'border-border bg-white hover:border-brand-600/35 dark:bg-card',
                                                    )}
                                                >
                                                    <div
                                                        className={cn(
                                                            'flex size-10 items-center justify-center rounded-xl',
                                                            active
                                                                ? 'bg-brand-600 text-white'
                                                                : 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400',
                                                        )}
                                                    >
                                                        <Icon className="size-5" />
                                                    </div>
                                                    <div className="mt-3 text-sm font-bold">
                                                        {title}
                                                    </div>
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        {description}
                                                    </p>
                                                </button>
                                            );
                                        },
                                    )}
                                </div>

                                <div className="rounded-2xl border border-border/80 bg-[#f5f9f8] p-5 dark:bg-muted/30">
                                    {form.data.equb_type !== 'custom' && (
                                        <div className="mb-4 flex flex-wrap gap-2">
                                            {PRESETS[form.data.equb_type].map(
                                                (preset) => (
                                                    <button
                                                        key={preset}
                                                        type="button"
                                                        onClick={() =>
                                                            form.setData(
                                                                'equb_subtype',
                                                                preset,
                                                            )
                                                        }
                                                        className={cn(
                                                            'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                                                            form.data
                                                                .equb_subtype ===
                                                                preset
                                                                ? 'border-brand-600 bg-brand-600 text-white'
                                                                : 'border-border bg-white text-foreground hover:border-brand-600/40 dark:bg-card',
                                                        )}
                                                    >
                                                        {preset}
                                                    </button>
                                                ),
                                            )}
                                        </div>
                                    )}

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="grid gap-1.5">
                                            <Label htmlFor="equb-subtype">
                                                {t(
                                                    'website.setupCustomTypeLabel',
                                                )}
                                            </Label>
                                            <Input
                                                id="equb-subtype"
                                                required
                                                placeholder={t(
                                                    'website.setupCustomTypePlaceholder',
                                                )}
                                                value={form.data.equb_subtype}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'equb_subtype',
                                                        e.target.value,
                                                    )
                                                }
                                                className="h-11 bg-white dark:bg-card"
                                            />
                                            <InputError
                                                message={
                                                    form.errors.equb_subtype
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-1.5">
                                            <Label htmlFor="equb-name">
                                                {t('website.setupEqubNameLabel')}
                                            </Label>
                                            <Input
                                                id="equb-name"
                                                required
                                                placeholder={t(
                                                    'website.setupEqubNamePlaceholder',
                                                )}
                                                value={form.data.name}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'name',
                                                        e.target.value,
                                                    )
                                                }
                                                className="h-11 bg-white dark:bg-card"
                                            />
                                            <InputError
                                                message={form.errors.name}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* WIZARD STEP 2: MONEY AMOUNT & DURATION */}
                        {wizardStep === 2 && (
                            <div className="space-y-6">
                                <h2 className="text-lg font-bold text-charcoal dark:text-foreground">
                                    {t('website.setupStepDetailsTitle')}
                                </h2>

                                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="equb-amount">
                                            {t('website.setupAmountLabel')}
                                        </Label>
                                        <Input
                                            id="equb-amount"
                                            type="number"
                                            min={1}
                                            step="0.01"
                                            required
                                            value={
                                                form.data.contribution_amount
                                            }
                                            onChange={(e) =>
                                                form.setData(
                                                    'contribution_amount',
                                                    e.target.value,
                                                )
                                            }
                                            className="h-11"
                                        />
                                        <InputError
                                            message={
                                                form.errors.contribution_amount
                                            }
                                        />
                                    </div>

                                    <div className="grid gap-1.5">
                                        <Label htmlFor="equb-frequency">
                                            {t('website.setupFrequencyLabel')}
                                        </Label>
                                        <select
                                            id="equb-frequency"
                                            value={
                                                form.data.contribution_frequency
                                            }
                                            onChange={(e) =>
                                                form.setData(
                                                    'contribution_frequency',
                                                    e.target.value as
                                                        | 'daily'
                                                        | 'weekly'
                                                        | 'fifteen_days'
                                                        | 'biweekly'
                                                        | 'monthly',
                                                )
                                            }
                                            className={SELECT_CLASS}
                                        >
                                            <option value="daily">Daily</option>
                                            <option value="weekly">
                                                Weekly
                                            </option>
                                            <option value="fifteen_days">
                                                Every 15 days
                                            </option>
                                            <option value="biweekly">
                                                Bi-Weekly
                                            </option>
                                            <option value="monthly">
                                                Monthly
                                            </option>
                                        </select>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="grid gap-1.5">
                                            <Label htmlFor="equb-duration-val">
                                                {t(
                                                    'website.setupDurationValueLabel',
                                                )}
                                            </Label>
                                            <Input
                                                id="equb-duration-val"
                                                type="number"
                                                min={1}
                                                max={365}
                                                required
                                                value={form.data.duration_value}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'duration_value',
                                                        e.target.value,
                                                    )
                                                }
                                                className="h-11"
                                            />
                                        </div>
                                        <div className="grid gap-1.5">
                                            <Label htmlFor="equb-duration-unit">
                                                {t(
                                                    'website.setupDurationUnitLabel',
                                                )}
                                            </Label>
                                            <select
                                                id="equb-duration-unit"
                                                value={form.data.duration_unit}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'duration_unit',
                                                        e.target.value as
                                                            | 'days'
                                                            | 'weeks'
                                                            | 'months'
                                                            | 'rounds',
                                                    )
                                                }
                                                className={SELECT_CLASS}
                                            >
                                                <option value="days">
                                                    Days
                                                </option>
                                                <option value="weeks">
                                                    Weeks
                                                </option>
                                                <option value="months">
                                                    Months
                                                </option>
                                                <option value="rounds">
                                                    Rounds
                                                </option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="grid gap-1.5">
                                        <Label htmlFor="equb-rotation">
                                            {t('website.setupRotationLabel')}
                                        </Label>
                                        <select
                                            id="equb-rotation"
                                            value={form.data.rotation_method}
                                            onChange={(e) =>
                                                form.setData(
                                                    'rotation_method',
                                                    e.target.value as
                                                        | 'lottery'
                                                        | 'predetermined',
                                                )
                                            }
                                            className={SELECT_CLASS}
                                        >
                                            <option value="lottery">
                                                Lottery Draw
                                            </option>
                                            <option value="predetermined">
                                                Predetermined Order
                                            </option>
                                        </select>
                                    </div>

                                    <div className="grid gap-1.5">
                                        <Label htmlFor="equb-location">
                                            {t('website.setupLocationLabel')}
                                        </Label>
                                        <Input
                                            id="equb-location"
                                            value={form.data.location}
                                            onChange={(e) =>
                                                form.setData(
                                                    'location',
                                                    e.target.value,
                                                )
                                            }
                                            className="h-11"
                                        />
                                    </div>

                                    <div className="grid gap-1.5">
                                        <Label htmlFor="equb-desc">
                                            {t('website.setupDescriptionLabel')}
                                        </Label>
                                        <Input
                                            id="equb-desc"
                                            value={form.data.description}
                                            onChange={(e) =>
                                                form.setData(
                                                    'description',
                                                    e.target.value,
                                                )
                                            }
                                            className="h-11"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* WIZARD STEP 3: ONE LEADER INFORMATION */}
                        {wizardStep === 3 && (
                            <div className="space-y-6">
                                <div className="flex items-start gap-3">
                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                                        <Crown className="size-5" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-bold text-charcoal dark:text-foreground">
                                            {t('website.setupStepLeaderTitle')}
                                        </h2>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {t(
                                                'website.setupStepLeaderSubtitle',
                                            )}
                                        </p>
                                    </div>
                                </div>

                                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="leader-name">
                                            {t(
                                                'website.setupLeaderNameLabel',
                                            )}
                                        </Label>
                                        <Input
                                            id="leader-name"
                                            required
                                            value={form.data.leader_name}
                                            onChange={(e) =>
                                                form.setData(
                                                    'leader_name',
                                                    e.target.value,
                                                )
                                            }
                                            className="h-11"
                                        />
                                        <InputError
                                            message={form.errors.leader_name}
                                        />
                                    </div>

                                    <PhoneNumberInput
                                        id="leader-phone"
                                        label={t(
                                            'website.setupLeaderPhoneLabel',
                                        )}
                                        value={form.data.leader_phone_digits}
                                        onChange={(digits) =>
                                            form.setData(
                                                'leader_phone_digits',
                                                digits,
                                            )
                                        }
                                        error={form.errors.leader_phone_digits}
                                    />

                                    <div className="grid gap-1.5">
                                        <Label htmlFor="leader-title">
                                            {t(
                                                'website.setupLeaderTitleLabel',
                                            )}
                                        </Label>
                                        <Input
                                            id="leader-title"
                                            value={form.data.leader_title}
                                            onChange={(e) =>
                                                form.setData(
                                                    'leader_title',
                                                    e.target.value,
                                                )
                                            }
                                            className="h-11"
                                        />
                                    </div>

                                    <div className="grid gap-1.5">
                                        <Label htmlFor="leader-address">
                                            {t(
                                                'website.setupLeaderAddressLabel',
                                            )}
                                        </Label>
                                        <Input
                                            id="leader-address"
                                            value={form.data.leader_address}
                                            onChange={(e) =>
                                                form.setData(
                                                    'leader_address',
                                                    e.target.value,
                                                )
                                            }
                                            className="h-11"
                                        />
                                    </div>

                                    <div className="grid gap-1.5">
                                        <Label htmlFor="leader-id">
                                            {t('website.setupLeaderIdLabel')}
                                        </Label>
                                        <Input
                                            id="leader-id"
                                            value={form.data.leader_id_number}
                                            onChange={(e) =>
                                                form.setData(
                                                    'leader_id_number',
                                                    e.target.value,
                                                )
                                            }
                                            className="h-11"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* WIZARD STEP 4: REGISTER MEMBERS BY PHONE */}
                        {wizardStep === 4 && (
                            <div className="space-y-6">
                                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                    <div>
                                        <h2 className="text-lg font-bold text-charcoal dark:text-foreground">
                                            {t(
                                                'website.setupStepMembersTitle',
                                            )}
                                        </h2>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {t(
                                                'website.setupStepMembersSubtitle',
                                            )}
                                        </p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={addMemberRow}
                                        className="shrink-0 rounded-xl border-brand-600/35 text-brand-700 hover:bg-brand-50 dark:text-brand-300"
                                    >
                                        <Plus className="mr-1.5 size-4" />
                                        {t('website.setupAddMemberButton')}
                                    </Button>
                                </div>

                                <InputError message={form.errors.members} />

                                <div className="space-y-4">
                                    {form.data.members.map((member, index) => (
                                        <div
                                            key={index}
                                            className="grid items-end gap-4 rounded-2xl border border-border/80 bg-[#f5f9f8] p-4 sm:grid-cols-12 dark:bg-muted/20"
                                        >
                                            <div className="grid gap-1.5 sm:col-span-5">
                                                <Label
                                                    htmlFor={`member-name-${index}`}
                                                >
                                                    #{index + 1}{' '}
                                                    {t(
                                                        'website.setupMemberNameLabel',
                                                    )}
                                                </Label>
                                                <Input
                                                    id={`member-name-${index}`}
                                                    required
                                                    placeholder={t(
                                                        'website.joinEqubFullNamePlaceholder',
                                                    )}
                                                    value={member.full_name}
                                                    onChange={(e) =>
                                                        updateMember(
                                                            index,
                                                            'full_name',
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="h-11 bg-white dark:bg-card"
                                                />
                                                <InputError
                                                    message={
                                                        formErrors[
                                                            `members.${index}.full_name`
                                                        ]
                                                    }
                                                />
                                            </div>

                                            <div className="sm:col-span-6">
                                                <PhoneNumberInput
                                                    id={`member-phone-${index}`}
                                                    label={t(
                                                        'website.setupMemberPhoneLabel',
                                                    )}
                                                    value={member.phone_digits}
                                                    onChange={(digits) =>
                                                        updateMember(
                                                            index,
                                                            'phone_digits',
                                                            digits,
                                                        )
                                                    }
                                                    error={
                                                        formErrors[
                                                            `members.${index}.phone_digits`
                                                        ]
                                                    }
                                                />
                                            </div>

                                            <div className="flex justify-end sm:col-span-1">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    disabled={
                                                        form.data.members
                                                            .length <= 2
                                                    }
                                                    onClick={() =>
                                                        removeMemberRow(index)
                                                    }
                                                    aria-label="Remove member"
                                                    className="size-11 text-muted-foreground hover:text-destructive"
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="flex flex-wrap gap-8 rounded-2xl border border-brand-600/20 bg-brand-50/70 p-5 dark:border-brand-500/30 dark:bg-brand-950/30">
                                    <div>
                                        <div className="text-xs font-medium text-muted-foreground">
                                            {t(
                                                'website.setupTotalMembersLabel',
                                            )}
                                        </div>
                                        <div className="mt-1 text-2xl font-bold tabular-nums">
                                            {form.data.members.length}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-xs font-medium text-muted-foreground">
                                            {t(
                                                'website.setupEstimatedPotLabel',
                                            )}
                                        </div>
                                        <div className="mt-1 text-2xl font-bold text-brand-700 tabular-nums dark:text-brand-300">
                                            {formatEtb(estimatedPot)}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Wizard Footer Navigation */}
                        <div className="mt-8 flex items-center justify-between border-t border-border pt-6">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={wizardStep === 1}
                                onClick={() =>
                                    setWizardStep(
                                        (prev) =>
                                            Math.max(1, prev - 1) as
                                                | 1
                                                | 2
                                                | 3
                                                | 4,
                                    )
                                }
                                className="rounded-xl"
                            >
                                <ArrowLeft className="mr-1.5 size-4" />
                                {t('website.setupPrevStep')}
                            </Button>

                            {wizardStep < 4 ? (
                                <Button
                                    type="button"
                                    disabled={
                                        !canAdvanceFromStep(
                                            wizardStep as 1 | 2 | 3,
                                        )
                                    }
                                    onClick={() =>
                                        setWizardStep(
                                            (prev) =>
                                                Math.min(4, prev + 1) as
                                                    | 1
                                                    | 2
                                                    | 3
                                                    | 4,
                                        )
                                    }
                                    className="rounded-xl bg-brand-600 px-6 text-white hover:bg-brand-700"
                                >
                                    {t('website.setupNextStep')}
                                    <ArrowRight className="ml-1.5 size-4" />
                                </Button>
                            ) : (
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                    className="rounded-xl bg-gradient-to-r from-brand-600 to-teal-700 px-7 text-white shadow-md hover:from-brand-700 hover:to-teal-800"
                                >
                                    {form.processing ? (
                                        <Spinner className="mr-2" />
                                    ) : (
                                        <ArrowRight className="mr-2 size-4" />
                                    )}
                                    {t('website.setupSubmitButton')}
                                </Button>
                            )}
                        </div>
                    </form>
                )}
            </section>

            <GroupInfoModal
                group={viewingGroup}
                open={viewingGroup !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setViewingGroup(null);
                    }
                }}
                onJoinGroup={(group) => {
                    setViewingGroup(null);
                    handleJoinExisting(group);
                }}
                joining={
                    viewingGroup !== null && joiningGroupId === viewingGroup.id
                }
            />

            <RulesAgreementModal
                open={pendingJoinGroup !== null || pendingInviteSubmit}
                onOpenChange={(open) => {
                    if (!open) {
                        setPendingJoinGroup(null);
                        setPendingInviteSubmit(false);
                    }
                }}
                group={pendingJoinGroup}
                targetLabel={
                    pendingInviteSubmit
                        ? `Invite Code: ${inviteForm.data.invite_code}`
                        : undefined
                }
                submitting={
                    (pendingJoinGroup !== null &&
                        joiningGroupId === pendingJoinGroup.id) ||
                    inviteForm.processing
                }
                onConfirm={() => {
                    if (pendingJoinGroup) {
                        confirmJoinExisting();
                    } else if (pendingInviteSubmit) {
                        confirmJoinByCode();
                    }
                }}
            />
        </>
    );
}
