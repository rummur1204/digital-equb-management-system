import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Check,
    CheckCircle2,
    Copy,
    Crown,
    Plus,
    Sparkles,
    UserCheck,
    UserPlus,
    Users,
    Wallet,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { formatEtb } from '@/components/money';
import { PhoneNumberInput } from '@/components/public/phone-number-input';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';
import { setup as joinEqubSetup } from '@/routes/join-equb';
import type { EqubGroup } from '@/types/equb';
import { FREQUENCY_LABELS } from '@/types/equb';

interface ManagedGroupRef {
    id: number;
    name: string;
    group_code: string;
}

interface MemberRow {
    id: number;
    membership_number: string;
    role: string;
    status: string;
    share_units: string;
    full_name: string;
    phone: string;
    color: 'green' | 'red' | 'blue' | 'neutral';
    color_label: string;
    obligation_id: number | null;
    obligation_status: string | null;
    amount_due: string | null;
    amount_paid: string | null;
}

interface PendingReqRow {
    id: number;
    full_name: string;
    phone: string;
    preferred_amount: string | null;
    created_at: string;
}

interface MyEqubProps {
    group: EqubGroup | null;
    managedGroups: ManagedGroupRef[];
    canControl: boolean;
    openPeriod: {
        id: number;
        label: string;
        due_on: string | null;
        status: string;
    } | null;
    statusBoard: {
        green: number;
        red: number;
        blue: number;
        total_active: number;
    } | null;
    pendingRequests: PendingReqRow[];
    members: MemberRow[];
}

const COLOR_STYLES: Record<
    MemberRow['color'],
    { dot: string; badge: string }
> = {
    green: {
        dot: 'bg-emerald-500',
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300',
    },
    red: {
        dot: 'bg-red-500',
        badge: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300',
    },
    blue: {
        dot: 'bg-blue-500',
        badge: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300',
    },
    neutral: {
        dot: 'bg-slate-400',
        badge: 'bg-muted text-muted-foreground border-border',
    },
};

export default function MyEqubPage({
    group,
    managedGroups,
    canControl,
    openPeriod,
    statusBoard,
    pendingRequests,
    members,
}: MyEqubProps) {
    const { t } = useTranslation();
    const [copiedCode, setCopiedCode] = useState(false);
    const [busyMemberId, setBusyMemberId] = useState<number | null>(null);
    const [paymentMethod, setPaymentMethod] = useState<
        'mobile_money' | 'bank_transfer' | 'cash'
    >('mobile_money');

    const addMemberForm = useForm({
        full_name: '',
        phone_digits: '',
    });

    if (!group) {
        return (
            <>
                <Head title={t('website.myEqubPageTitle')} />
                <section className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
                    <div className="rounded-3xl border border-border bg-white p-10 shadow-sm dark:bg-card">
                        <Users className="mx-auto size-12 text-brand-600 dark:text-brand-400" />
                        <h1 className="mt-4 text-2xl font-bold text-charcoal dark:text-foreground">
                            {t('website.myEqubNoGroupTitle')}
                        </h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            {t('website.myEqubNoGroupDesc')}
                        </p>
                        <Button
                            asChild
                            size="lg"
                            className="mt-6 rounded-full bg-brand-600 px-7 text-white hover:bg-brand-700"
                        >
                            <Link href={joinEqubSetup()}>
                                <Plus className="mr-1.5 size-4" />
                                {t('website.joinEqubSetupAction')}
                            </Link>
                        </Button>
                    </div>
                </section>
            </>
        );
    }

    const rule = group.active_rule;
    const freqLabel = rule?.contribution_frequency
        ? (FREQUENCY_LABELS[rule.contribution_frequency] ??
          rule.contribution_frequency)
        : '—';

    const copyInviteCode = () => {
        if (!group.invite_code || typeof navigator === 'undefined') {
            return;
        }
        void navigator.clipboard.writeText(group.invite_code);
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
    };

    const handleAddMember = (e: FormEvent) => {
        e.preventDefault();
        addMemberForm.post(`/my-equb/${group.id}/members`, {
            preserveScroll: true,
            onSuccess: () => addMemberForm.reset(),
        });
    };

    const handleMarkPaid = (memberId: number) => {
        setBusyMemberId(memberId);
        router.post(
            `/my-equb/${group.id}/memberships/${memberId}/pay`,
            { method: paymentMethod },
            {
                preserveScroll: true,
                onFinish: () => setBusyMemberId(null),
            },
        );
    };

    const handleToggleStatus = (memberId: number) => {
        setBusyMemberId(memberId);
        router.post(
            `/my-equb/${group.id}/memberships/${memberId}/toggle`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setBusyMemberId(null),
            },
        );
    };

    const handleReviewRequest = (
        requestId: number,
        action: 'approve' | 'reject',
    ) => {
        router.post(
            `/groups/${group.id}/requests/${requestId}/${action}`,
            {},
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title={`${group.name} — ${t('website.myEqubNav')}`} />

            {/* Leader Control Header */}
            <section className="bg-gradient-to-br from-[#042f2e] via-[#0b4f4a] to-[#0f172a] py-10 text-white">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wider text-teal-200 uppercase">
                                    <Crown className="size-3.5 text-amber-300" />
                                    {t('website.myEqubEyebrow')}
                                </span>
                                <StatusBadge status={group.status} showDot />
                            </div>
                            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                                {group.name}
                            </h1>
                            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-teal-100/90 sm:text-sm">
                                <span>
                                    {group.equb_subtype ||
                                        group.category ||
                                        'Equb'}
                                </span>
                                <span>
                                    {formatEtb(rule?.contribution_amount)} ·{' '}
                                    {freqLabel}
                                </span>
                                {group.duration_value && group.duration_unit && (
                                    <span>
                                        {group.duration_value}{' '}
                                        {group.duration_unit}
                                    </span>
                                )}
                                {group.leader_name && (
                                    <span>
                                        Leader: {group.leader_name}
                                        {group.leader_phone
                                            ? ` (${group.leader_phone})`
                                            : ''}
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            {canControl && group.invite_code && (
                                <button
                                    type="button"
                                    onClick={copyInviteCode}
                                    className="inline-flex h-10 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white backdrop-blur-sm hover:bg-white/20"
                                >
                                    <span>
                                        {t('website.myEqubInviteCodeLabel')}:{' '}
                                        <strong className="font-mono">
                                            {group.invite_code}
                                        </strong>
                                    </span>
                                    {copiedCode ? (
                                        <Check className="size-3.5 text-teal-300" />
                                    ) : (
                                        <Copy className="size-3.5" />
                                    )}
                                </button>
                            )}

                            {canControl && (
                                <Button
                                    asChild
                                    variant="outline"
                                    className="rounded-full border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                                >
                                    <Link href={`/groups/${group.id}/lottery`}>
                                        <Sparkles className="mr-1.5 size-4 text-amber-300" />
                                        {t('website.myEqubRunLotteryButton')}
                                    </Link>
                                </Button>
                            )}

                            <Button
                                asChild
                                className="rounded-full bg-white text-brand-900 hover:bg-teal-50"
                            >
                                <Link href={joinEqubSetup()}>
                                    <Plus className="mr-1.5 size-4" />
                                    {t('website.joinEqubSetupAction')}
                                </Link>
                            </Button>
                        </div>
                    </div>

                    {managedGroups.length > 1 && (
                        <div className="mt-6 flex flex-wrap gap-2 border-t border-white/15 pt-4">
                            {managedGroups.map((mg) => (
                                <Link
                                    key={mg.id}
                                    href={`/my-equb/${mg.id}`}
                                    className={cn(
                                        'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                                        mg.id === group.id
                                            ? 'bg-white text-brand-900'
                                            : 'bg-white/10 text-teal-100 hover:bg-white/20',
                                    )}
                                >
                                    {mg.name}
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* Control Content */}
            <section className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
                {/* Summary Strip */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <div className="rounded-2xl border border-border bg-white p-5 shadow-2xs dark:bg-card">
                        <div className="text-xs font-medium text-muted-foreground">
                            {t('website.setupTotalMembersLabel')}
                        </div>
                        <div className="mt-1 text-2xl font-bold tabular-nums">
                            {group.active_memberships_count ?? members.length} /{' '}
                            {group.max_members}
                        </div>
                    </div>
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                        <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                            {t('website.statusGreenTitle')}
                        </div>
                        <div className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
                            {statusBoard?.green ?? 0}
                        </div>
                    </div>
                    <div className="rounded-2xl border border-red-200 bg-red-50/50 p-5 dark:border-red-900/50 dark:bg-red-950/20">
                        <div className="text-xs font-medium text-red-700 dark:text-red-300">
                            {t('website.statusRedTitle')}
                        </div>
                        <div className="mt-1 text-2xl font-bold text-red-700 tabular-nums dark:text-red-300">
                            {statusBoard?.red ?? 0}
                        </div>
                    </div>
                    <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-5 dark:border-blue-900/50 dark:bg-blue-950/20">
                        <div className="text-xs font-medium text-blue-700 dark:text-blue-300">
                            {t('website.statusBlueTitle')}
                        </div>
                        <div className="mt-1 text-2xl font-bold text-blue-700 tabular-nums dark:text-blue-300">
                            {statusBoard?.blue ?? 0}
                        </div>
                    </div>
                </div>

                {/* Pending Join Requests */}
                {canControl && pendingRequests.length > 0 && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-6 dark:border-amber-900/50 dark:bg-amber-950/20">
                        <h2 className="text-base font-bold text-charcoal dark:text-foreground">
                            {t('website.myEqubPendingTitle')} (
                            {pendingRequests.length})
                        </h2>
                        <div className="mt-4 divide-y divide-border/70 rounded-xl border border-border bg-white dark:bg-card">
                            {pendingRequests.map((req) => (
                                <div
                                    key={req.id}
                                    className="flex flex-wrap items-center justify-between gap-4 p-4"
                                >
                                    <div>
                                        <div className="text-sm font-semibold">
                                            {req.full_name}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {req.phone} · {req.created_at}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={() =>
                                                handleReviewRequest(
                                                    req.id,
                                                    'approve',
                                                )
                                            }
                                            className="rounded-xl bg-brand-600 text-white hover:bg-brand-700"
                                        >
                                            <UserCheck className="mr-1.5 size-3.5" />
                                            {t('website.myEqubApproveButton')}
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                handleReviewRequest(
                                                    req.id,
                                                    'reject',
                                                )
                                            }
                                            className="rounded-xl"
                                        >
                                            {t('website.myEqubRejectButton')}
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Register New Member Under You */}
                {canControl && (
                    <form
                        onSubmit={handleAddMember}
                        className="rounded-2xl border border-border bg-white p-6 shadow-xs dark:bg-card"
                    >
                        <div className="flex items-center gap-2 text-base font-bold text-charcoal dark:text-foreground">
                            <UserPlus className="size-5 text-brand-600 dark:text-brand-400" />
                            <h2>{t('website.myEqubAddMemberTitle')}</h2>
                        </div>

                        <div className="mt-4 grid items-end gap-4 sm:grid-cols-12">
                            <div className="grid gap-1.5 sm:col-span-5">
                                <Label htmlFor="add-member-name">
                                    {t('website.setupMemberNameLabel')}
                                </Label>
                                <Input
                                    id="add-member-name"
                                    required
                                    placeholder={t(
                                        'website.joinEqubFullNamePlaceholder',
                                    )}
                                    value={addMemberForm.data.full_name}
                                    onChange={(e) =>
                                        addMemberForm.setData(
                                            'full_name',
                                            e.target.value,
                                        )
                                    }
                                    className="h-11"
                                />
                                <InputError
                                    message={addMemberForm.errors.full_name}
                                />
                            </div>

                            <div className="sm:col-span-5">
                                <PhoneNumberInput
                                    id="add-member-phone"
                                    label={t('website.setupMemberPhoneLabel')}
                                    value={addMemberForm.data.phone_digits}
                                    onChange={(digits) =>
                                        addMemberForm.setData(
                                            'phone_digits',
                                            digits,
                                        )
                                    }
                                    error={addMemberForm.errors.phone_digits}
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <Button
                                    type="submit"
                                    disabled={addMemberForm.processing}
                                    className="h-11 w-full rounded-xl bg-brand-600 text-white hover:bg-brand-700"
                                >
                                    {addMemberForm.processing ? (
                                        <Spinner className="mr-1.5" />
                                    ) : (
                                        <Plus className="mr-1.5 size-4" />
                                    )}
                                    {t('website.myEqubAddMemberButton')}
                                </Button>
                            </div>
                        </div>
                    </form>
                )}

                {/* Members Control Table */}
                <div className="rounded-2xl border border-border bg-white p-6 shadow-xs dark:bg-card">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                        <div>
                            <h2 className="text-base font-bold text-charcoal dark:text-foreground">
                                {t('website.myEqubMembersTitle')}
                            </h2>
                            {openPeriod && (
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    {openPeriod.label}
                                    {openPeriod.due_on
                                        ? ` · Due ${openPeriod.due_on}`
                                        : ''}
                                </p>
                            )}
                        </div>

                        {canControl && (
                            <div className="flex items-center gap-2 text-xs">
                                <span className="text-muted-foreground">
                                    Payment method:
                                </span>
                                <select
                                    value={paymentMethod}
                                    onChange={(e) =>
                                        setPaymentMethod(
                                            e.target.value as
                                                | 'mobile_money'
                                                | 'bank_transfer'
                                                | 'cash',
                                        )
                                    }
                                    className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
                                >
                                    <option value="mobile_money">
                                        Telebirr / CBE Birr
                                    </option>
                                    <option value="bank_transfer">
                                        Bank Transfer
                                    </option>
                                    <option value="cash">Cash</option>
                                </select>
                            </div>
                        )}
                    </div>

                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b border-border text-xs text-muted-foreground">
                                    <th className="py-2.5 pr-4 font-medium">
                                        Member
                                    </th>
                                    <th className="py-2.5 pr-4 font-medium">
                                        Phone
                                    </th>
                                    <th className="py-2.5 pr-4 font-medium">
                                        Standing
                                    </th>
                                    <th className="py-2.5 pr-4 font-medium">
                                        Round Status
                                    </th>
                                    {canControl && (
                                        <th className="py-2.5 text-right font-medium">
                                            Control Actions
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/70">
                                {members.map((member) => {
                                    const colorStyle =
                                        COLOR_STYLES[member.color] ??
                                        COLOR_STYLES.neutral;
                                    const isPaid =
                                        member.obligation_status === 'verified';

                                    return (
                                        <tr key={member.id}>
                                            <td className="py-3 pr-4">
                                                <div className="flex items-center gap-2 font-semibold text-charcoal dark:text-foreground">
                                                    <span>
                                                        {member.full_name}
                                                    </span>
                                                    {member.role ===
                                                        'organizer' && (
                                                        <Badge
                                                            variant="outline"
                                                            className="text-[10px]"
                                                        >
                                                            Leader
                                                        </Badge>
                                                    )}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {member.membership_number}
                                                </div>
                                            </td>
                                            <td className="py-3 pr-4 font-mono text-xs text-muted-foreground">
                                                {member.phone}
                                            </td>
                                            <td className="py-3 pr-4">
                                                <StatusBadge
                                                    status={member.status}
                                                    showDot
                                                />
                                            </td>
                                            <td className="py-3 pr-4">
                                                <span
                                                    className={cn(
                                                        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                                                        colorStyle.badge,
                                                    )}
                                                >
                                                    <span
                                                        className={cn(
                                                            'size-2 rounded-full',
                                                            colorStyle.dot,
                                                        )}
                                                    />
                                                    {member.color_label}
                                                </span>
                                            </td>
                                            {canControl && (
                                                <td className="py-3 text-right">
                                                    <div className="inline-flex items-center gap-2">
                                                        {member.status ===
                                                            'active' &&
                                                            (isPaid ? (
                                                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                                                    <CheckCircle2 className="size-3.5" />
                                                                    {t(
                                                                        'website.myEqubPaidLabel',
                                                                    )}
                                                                </span>
                                                            ) : (
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    disabled={
                                                                        busyMemberId ===
                                                                        member.id
                                                                    }
                                                                    onClick={() =>
                                                                        handleMarkPaid(
                                                                            member.id,
                                                                        )
                                                                    }
                                                                    className="h-8 rounded-lg bg-brand-600 text-xs text-white hover:bg-brand-700"
                                                                >
                                                                    <Wallet className="mr-1 size-3.5" />
                                                                    {t(
                                                                        'website.myEqubMarkPaidButton',
                                                                    )}
                                                                </Button>
                                                            ))}

                                                        {member.role !==
                                                            'organizer' && (
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="outline"
                                                                disabled={
                                                                    busyMemberId ===
                                                                    member.id
                                                                }
                                                                onClick={() =>
                                                                    handleToggleStatus(
                                                                        member.id,
                                                                    )
                                                                }
                                                                className="h-8 rounded-lg text-xs"
                                                            >
                                                                {member.status ===
                                                                'active'
                                                                    ? t(
                                                                          'website.myEqubSuspendButton',
                                                                      )
                                                                    : t(
                                                                          'website.myEqubReinstateButton',
                                                                      )}
                                                            </Button>
                                                        )}
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>
        </>
    );
}
