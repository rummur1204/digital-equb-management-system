import { router } from '@inertiajs/react';
import {
    CirclePause,
    KeyRound,
    Play,
    ShieldCheck,
    UserCog,
} from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { formatEtb } from '@/components/money';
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
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/use-translation';
import type { EqubGroup, EqubGroupRule, EqubMembership } from '@/types/equb';

const inputClass =
    'flex min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50';
const selectClass =
    'h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

function isClosed(group: EqubGroup): boolean {
    return group.status === 'completed' || group.status === 'cancelled';
}

export function ReasonActionDialog({
    trigger,
    title,
    description,
    label,
    placeholder,
    confirmLabel,
    destructive = false,
    required = false,
    onConfirm,
}: {
    trigger: ReactNode;
    title: string;
    description: string;
    label: string;
    placeholder: string;
    confirmLabel: string;
    destructive?: boolean;
    required?: boolean;
    onConfirm: (reason: string | null) => void;
}) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const [reason, setReason] = useState('');
    const [busy, setBusy] = useState(false);

    const confirm = () => {
        if (busy || (required && reason.trim() === '')) {
            return;
        }

        setBusy(true);
        onConfirm(reason.trim() === '' ? null : reason.trim());
        setOpen(false);
        setReason('');
        setBusy(false);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="text-base">{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                <div className="grid gap-2">
                    <Label>{label}</Label>
                    <textarea
                        className={inputClass}
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        placeholder={placeholder}
                        required={required}
                    />
                </div>
                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={() => setOpen(false)}
                    >
                        {t('common.cancel')}
                    </Button>
                    <Button
                        type="button"
                        variant={destructive ? 'destructive' : 'default'}
                        disabled={busy}
                        onClick={confirm}
                        className={
                            destructive
                                ? undefined
                                : 'bg-brand-600 text-white hover:bg-brand-700'
                        }
                    >
                        {confirmLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export function GroupLifecyclePanel({
    group,
    canUpdate,
    canClose,
}: {
    group: EqubGroup;
    canUpdate: boolean;
    canClose: boolean;
}) {
    const { t } = useTranslation();
    const closed = isClosed(group);
    const suspended = group.status === 'suspended';
    const canOperate = canUpdate && !closed;
    const canCloseNow =
        canClose &&
        (group.status === 'deposit_stage' || group.status === 'active');
    const totals = group.settlement_snapshot?.totals as
        | Record<string, string>
        | undefined;

    if (!canOperate && !canCloseNow && !totals) {
        return null;
    }

    return (
        <Card className="rounded-2xl border-border/70 shadow-xs">
            <CardHeader>
                <CardTitle className="text-base">
                    {t('modules.lifecycle.manage')}
                </CardTitle>
                <CardDescription>
                    {t('modules.lifecycle.suspendDescription')}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {(canOperate || canCloseNow) && (
                    <div className="flex flex-wrap gap-2">
                        {canOperate && !suspended && (
                            <ReasonActionDialog
                                trigger={
                                    <Button size="sm" variant="outline">
                                        <CirclePause className="size-4" />
                                        {t('modules.lifecycle.suspend')}
                                    </Button>
                                }
                                title={t('modules.lifecycle.suspend')}
                                description={t(
                                    'modules.lifecycle.suspendDescription',
                                )}
                                label={t('modules.lifecycle.reasonLabel')}
                                placeholder={t(
                                    'modules.lifecycle.reasonPlaceholder',
                                )}
                                confirmLabel={t('modules.lifecycle.suspend')}
                                onConfirm={(reason) =>
                                    router.post(
                                        `/groups/${group.id}/suspend`,
                                        { reason },
                                        { preserveScroll: true },
                                    )
                                }
                            />
                        )}
                        {canOperate && suspended && (
                            <ConfirmDialog
                                trigger={
                                    <Button size="sm" variant="outline">
                                        <Play className="size-4" />
                                        {t('modules.lifecycle.resume')}
                                    </Button>
                                }
                                title={t('modules.lifecycle.resume')}
                                description={t(
                                    'modules.lifecycle.resumeDescription',
                                )}
                                destructive={false}
                                confirmLabel={t('modules.lifecycle.resume')}
                                onConfirm={() =>
                                    router.post(
                                        `/groups/${group.id}/resume`,
                                        {},
                                        { preserveScroll: true },
                                    )
                                }
                            />
                        )}
                        {canCloseNow && (
                            <ReasonActionDialog
                                destructive
                                trigger={
                                    <Button size="sm" variant="destructive">
                                        {t('modules.lifecycle.close')}
                                    </Button>
                                }
                                title={t('modules.lifecycle.close')}
                                description={t(
                                    'modules.lifecycle.closeDescription',
                                )}
                                label={t('modules.lifecycle.noteLabel')}
                                placeholder={t(
                                    'modules.lifecycle.notePlaceholder',
                                )}
                                confirmLabel={t('modules.lifecycle.close')}
                                onConfirm={(note) =>
                                    router.post(
                                        `/groups/${group.id}/close`,
                                        { note },
                                        { preserveScroll: true },
                                    )
                                }
                            />
                        )}
                    </div>
                )}

                {group.status_reason && (
                    <p className="text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                            {t('common.reason')}:{' '}
                        </span>
                        {group.status_reason}
                    </p>
                )}

                {totals && (
                    <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-3 text-xs">
                        <p className="font-semibold text-foreground">
                            {t('modules.lifecycle.settlement')}
                        </p>
                        <p className="text-muted-foreground">
                            {t('modules.lifecycle.settlementHint')}
                        </p>
                        <div className="grid gap-1.5 sm:grid-cols-2">
                            {Object.entries(totals).map(([key, value]) => (
                                <div
                                    key={key}
                                    className="flex justify-between gap-2"
                                >
                                    <span className="text-muted-foreground capitalize">
                                        {key.replaceAll('_', ' ')}
                                    </span>
                                    <span className="font-mono font-semibold text-foreground">
                                        {formatEtb(value)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

export function InviteCodePanel({
    group,
    canUpdate,
}: {
    group: EqubGroup;
    canUpdate: boolean;
}) {
    const { t } = useTranslation();

    if (!canUpdate || isClosed(group)) {
        return null;
    }

    return (
        <Card className="rounded-2xl border-border/70 shadow-xs">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <KeyRound className="size-4 text-brand-600" />
                    {t('modules.lifecycle.inviteCode')}
                </CardTitle>
                <CardDescription>
                    {group.invite_code ??
                        t('modules.lifecycle.revokeDescription')}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
                {group.invite_code && (
                    <p className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2 font-mono text-sm font-semibold tracking-wider">
                        {group.invite_code}
                    </p>
                )}
                <div className="flex flex-wrap gap-2">
                    <ConfirmDialog
                        trigger={
                            <Button size="sm" variant="outline">
                                {t('modules.lifecycle.rotateInvite')}
                            </Button>
                        }
                        title={t('modules.lifecycle.rotateInvite')}
                        description={t('modules.lifecycle.rotateDescription')}
                        destructive={false}
                        confirmLabel={t('modules.lifecycle.rotateInvite')}
                        onConfirm={() =>
                            router.post(
                                `/groups/${group.id}/invite-code/rotate`,
                                {},
                                { preserveScroll: true },
                            )
                        }
                    />
                    {group.invite_code && (
                        <ConfirmDialog
                            trigger={
                                <Button size="sm" variant="destructive">
                                    {t('modules.lifecycle.revokeInvite')}
                                </Button>
                            }
                            title={t('modules.lifecycle.revokeInvite')}
                            description={t(
                                'modules.lifecycle.revokeDescription',
                            )}
                            confirmLabel={t('modules.lifecycle.revokeInvite')}
                            onConfirm={() =>
                                router.post(
                                    `/groups/${group.id}/invite-code/revoke`,
                                    {},
                                    { preserveScroll: true },
                                )
                            }
                        />
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

export function GroupStaffPanel({
    group,
    canAssign,
}: {
    group: EqubGroup;
    canAssign: boolean;
}) {
    const { t } = useTranslation();
    const [userId, setUserId] = useState('');
    const [role, setRole] = useState('treasurer');
    const staff = group.staff_users ?? [];
    const staffIds = staff.map((member) => member.id);
    const candidates = (group.memberships ?? []).filter(
        (membership) =>
            membership.status === 'active' &&
            membership.member_profile?.user &&
            !staffIds.includes(membership.member_profile.user.id),
    );

    if (!canAssign || isClosed(group)) {
        return null;
    }

    return (
        <Card className="rounded-2xl border-border/70 shadow-xs">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <UserCog className="size-4 text-brand-600" />
                    {t('modules.lifecycle.staff')}
                </CardTitle>
                <CardDescription>
                    {t('modules.lifecycle.staffDescription')}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    {staff.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            {t('modules.lifecycle.noStaff')}
                        </p>
                    ) : (
                        <ul className="space-y-2">
                            {staff.map((member) => (
                                <li
                                    key={member.id}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 p-2.5"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium">
                                            {member.name}
                                        </p>
                                        <p className="text-xs text-muted-foreground capitalize">
                                            {member.pivot.role}
                                        </p>
                                    </div>
                                    {group.created_by?.id !== member.id && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() =>
                                                router.delete(
                                                    `/groups/${group.id}/staff/${member.id}`,
                                                    { preserveScroll: true },
                                                )
                                            }
                                        >
                                            {t('modules.lifecycle.removeStaff')}
                                        </Button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {candidates.length > 0 && (
                    <div className="grid gap-2 border-t border-border/60 pt-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                        <div className="space-y-1.5">
                            <Label>{t('modules.complaints.submitter')}</Label>
                            <select
                                className={selectClass}
                                value={userId}
                                onChange={(event) =>
                                    setUserId(event.target.value)
                                }
                            >
                                <option value="">—</option>
                                {candidates.map((membership) => (
                                    <option
                                        key={membership.id}
                                        value={
                                            membership.member_profile?.user?.id
                                        }
                                    >
                                        {membership.member_profile?.full_name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <Label>{t('nav.roles')}</Label>
                            <select
                                className={selectClass}
                                value={role}
                                onChange={(event) =>
                                    setRole(event.target.value)
                                }
                            >
                                <option value="organizer">Organizer</option>
                                <option value="treasurer">Treasurer</option>
                                <option value="auditor">Auditor</option>
                            </select>
                        </div>
                        <Button
                            size="sm"
                            disabled={!userId}
                            onClick={() =>
                                router.post(
                                    `/groups/${group.id}/staff`,
                                    { user_id: userId, role },
                                    { preserveScroll: true },
                                )
                            }
                            className="bg-brand-600 text-white hover:bg-brand-700"
                        >
                            {t('modules.lifecycle.assignStaff')}
                        </Button>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

export function RuleChangesPanel({
    group,
    canApprove,
    canActivate,
}: {
    group: EqubGroup;
    canApprove: boolean;
    canActivate: boolean;
}) {
    const { t } = useTranslation();
    const changes = (group.rules ?? []).filter((rule) =>
        ['pending', 'approved', 'rejected'].includes(rule.approval_status),
    );

    if (!canApprove && !canActivate) {
        return null;
    }

    return (
        <Card className="rounded-2xl border-border/70 shadow-xs">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <ShieldCheck className="size-4 text-brand-600" />
                    {t('modules.lifecycle.ruleApprovals')}
                </CardTitle>
                <CardDescription>
                    {t('modules.lifecycle.ruleApprovalsDescription')}
                </CardDescription>
            </CardHeader>
            <CardContent>
                {changes.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        {t('modules.lifecycle.noRuleChanges')}
                    </p>
                ) : (
                    <ul className="space-y-2.5">
                        {changes.map((rule: EqubGroupRule) => (
                            <li
                                key={rule.id}
                                className="space-y-2 rounded-xl border border-border/60 p-3"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-sm font-semibold">
                                            v{rule.version}
                                        </span>
                                        <StatusBadge
                                            status={rule.approval_status}
                                            showDot
                                        />
                                        <Badge
                                            variant="outline"
                                            className="text-[10px]"
                                        >
                                            {formatEtb(
                                                rule.contribution_amount,
                                            )}
                                        </Badge>
                                    </div>
                                    <span className="text-xs text-muted-foreground">
                                        {rule.configured_by?.name ?? '—'}
                                    </span>
                                </div>
                                {rule.change_note && (
                                    <p className="text-xs text-muted-foreground">
                                        {rule.change_note}
                                    </p>
                                )}
                                {rule.approver && (
                                    <p className="text-xs text-muted-foreground">
                                        {t('common.approved')}:{' '}
                                        {rule.approver.name}
                                    </p>
                                )}
                                <div className="flex flex-wrap gap-2">
                                    {canApprove &&
                                        rule.approval_status === 'pending' && (
                                            <ConfirmDialog
                                                trigger={
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                    >
                                                        {t(
                                                            'modules.lifecycle.approve',
                                                        )}
                                                    </Button>
                                                }
                                                title={t(
                                                    'modules.lifecycle.approve',
                                                )}
                                                description={t(
                                                    'modules.lifecycle.ruleApprovalsDescription',
                                                )}
                                                destructive={false}
                                                confirmLabel={t(
                                                    'modules.lifecycle.approve',
                                                )}
                                                onConfirm={() =>
                                                    router.post(
                                                        `/groups/${group.id}/rules/${rule.id}/approve`,
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            />
                                        )}
                                    {canApprove &&
                                        ['pending', 'approved'].includes(
                                            rule.approval_status,
                                        ) && (
                                            <ReasonActionDialog
                                                trigger={
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                    >
                                                        {t(
                                                            'modules.lifecycle.reject',
                                                        )}
                                                    </Button>
                                                }
                                                title={t(
                                                    'modules.lifecycle.reject',
                                                )}
                                                description={t(
                                                    'modules.lifecycle.ruleApprovalsDescription',
                                                )}
                                                label={t(
                                                    'modules.lifecycle.changeNote',
                                                )}
                                                placeholder={t(
                                                    'modules.lifecycle.reasonPlaceholder',
                                                )}
                                                confirmLabel={t(
                                                    'modules.lifecycle.reject',
                                                )}
                                                onConfirm={(reason) =>
                                                    router.post(
                                                        `/groups/${group.id}/rules/${rule.id}/reject`,
                                                        { reason },
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            />
                                        )}
                                    {canActivate &&
                                        rule.approval_status === 'approved' && (
                                            <ConfirmDialog
                                                trigger={
                                                    <Button
                                                        size="sm"
                                                        className="bg-brand-600 text-white hover:bg-brand-700"
                                                    >
                                                        {t(
                                                            'modules.lifecycle.activate',
                                                        )}
                                                    </Button>
                                                }
                                                title={t(
                                                    'modules.lifecycle.activate',
                                                )}
                                                description={t(
                                                    'modules.lifecycle.ruleApprovalsDescription',
                                                )}
                                                destructive={false}
                                                confirmLabel={t(
                                                    'modules.lifecycle.activate',
                                                )}
                                                onConfirm={() =>
                                                    router.post(
                                                        `/groups/${group.id}/rules/${rule.id}/activate`,
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            />
                                        )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}

export function MembershipActions({
    group,
    membership,
    canManage,
}: {
    group: EqubGroup;
    membership: EqubMembership;
    canManage: boolean;
}) {
    const { t } = useTranslation();

    if (!canManage) {
        return null;
    }

    const canSuspend =
        membership.status === 'active' && membership.role !== 'organizer';
    const canReinstate =
        membership.status === 'suspended' || membership.status === 'expired';
    const canExpire =
        membership.status === 'active' || membership.status === 'suspended';

    if (!canSuspend && !canReinstate && !canExpire) {
        return null;
    }

    return (
        <div className="flex flex-wrap justify-end gap-1">
            {canSuspend && (
                <ReasonActionDialog
                    trigger={
                        <Button size="sm" variant="ghost" className="text-xs">
                            {t('modules.lifecycle.suspendMember')}
                        </Button>
                    }
                    title={t('modules.lifecycle.suspendMember')}
                    description={t('modules.lifecycle.suspendDescription')}
                    label={t('modules.lifecycle.reasonLabel')}
                    placeholder={t('modules.lifecycle.reasonPlaceholder')}
                    confirmLabel={t('modules.lifecycle.suspendMember')}
                    onConfirm={(reason) =>
                        router.post(
                            `/groups/${group.id}/memberships/${membership.id}/suspend`,
                            { reason },
                            { preserveScroll: true },
                        )
                    }
                />
            )}
            {canReinstate && (
                <ConfirmDialog
                    trigger={
                        <Button size="sm" variant="ghost" className="text-xs">
                            {t('modules.lifecycle.reinstateMember')}
                        </Button>
                    }
                    title={t('modules.lifecycle.reinstateMember')}
                    description={t('modules.lifecycle.resumeDescription')}
                    destructive={false}
                    confirmLabel={t('modules.lifecycle.reinstateMember')}
                    onConfirm={() =>
                        router.post(
                            `/groups/${group.id}/memberships/${membership.id}/reinstate`,
                            {},
                            { preserveScroll: true },
                        )
                    }
                />
            )}
            {canExpire && (
                <ReasonActionDialog
                    trigger={
                        <Button size="sm" variant="ghost" className="text-xs">
                            {t('modules.lifecycle.expireMember')}
                        </Button>
                    }
                    title={t('modules.lifecycle.expireMember')}
                    description={t('modules.lifecycle.suspendDescription')}
                    label={t('modules.lifecycle.reasonLabel')}
                    placeholder={t('modules.lifecycle.reasonPlaceholder')}
                    confirmLabel={t('modules.lifecycle.expireMember')}
                    onConfirm={(reason) =>
                        router.post(
                            `/groups/${group.id}/memberships/${membership.id}/expire`,
                            { reason },
                            { preserveScroll: true },
                        )
                    }
                />
            )}
        </div>
    );
}
