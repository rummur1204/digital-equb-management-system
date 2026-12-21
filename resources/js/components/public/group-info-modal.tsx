import {
    CalendarClock,
    CircleDot,
    Crown,
    Layers,
    MapPin,
    ShieldCheck,
    Sparkles,
    Users,
    Wallet,
} from 'lucide-react';
import { formatEtb } from '@/components/money';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { useTranslation } from '@/hooks/use-translation';
import type { EqubGroup } from '@/types/equb';
import { FREQUENCY_LABELS } from '@/types/equb';

interface GroupInfoModalProps {
    group: EqubGroup | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onJoinGroup?: (group: EqubGroup) => void;
    joining?: boolean;
}

export function GroupInfoModal({
    group,
    open,
    onOpenChange,
    onJoinGroup,
    joining = false,
}: GroupInfoModalProps) {
    const { t } = useTranslation();

    if (!group) {
        return null;
    }

    const rule = group.active_rule;
    const frequencyLabel = rule?.contribution_frequency
        ? (FREQUENCY_LABELS[rule.contribution_frequency] ??
          rule.contribution_frequency)
        : '—';
    const activeMembers = group.active_memberships_count ?? 0;
    const availableSlots = Math.max(0, group.max_members - activeMembers);

    const rotationLabel =
        rule?.rotation_method === 'predetermined'
            ? 'Predetermined Order'
            : rule?.rotation_method === 'committee'
              ? 'Committee'
              : 'Lottery Draw';

    const infoRows = [
        {
            icon: Wallet,
            label: t('website.setupAmountLabel'),
            value: `${formatEtb(rule?.contribution_amount)} · ${frequencyLabel}`,
        },
        {
            icon: CalendarClock,
            label: t('website.setupDurationValueLabel'),
            value:
                group.duration_value && group.duration_unit
                    ? `${group.duration_value} ${group.duration_unit}`
                    : `${group.max_members} rounds`,
        },
        {
            icon: Users,
            label: t('website.groupsMembersLabel'),
            value: `${activeMembers} / ${group.max_members} (${availableSlots} open)`,
        },
        {
            icon: Sparkles,
            label: t('website.setupRotationLabel'),
            value: rotationLabel,
        },
        {
            icon: Crown,
            label: t('website.setupLeaderNameLabel'),
            value: group.leader_name
                ? `${group.leader_name}${group.leader_title ? ` (${group.leader_title})` : ''}`
                : 'Group Organizer',
        },
        {
            icon: Layers,
            label: t('website.setupStepTypeTitle').replace(/^\d+\.\s*/, ''),
            value: group.equb_subtype || group.category || 'Standard Equb',
        },
        {
            icon: ShieldCheck,
            label: 'Late Penalty',
            value: rule?.late_penalty_enabled
                ? `Enabled (${rule.late_penalty_grace_days} days grace)`
                : 'No automatic penalty',
        },
        {
            icon: CircleDot,
            label: 'Group Code',
            value: group.group_code,
        },
    ];

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="overflow-hidden border-border/80 p-0 shadow-2xl sm:max-w-[540px]">
                <DialogHeader className="bg-gradient-to-r from-[#042f2e] via-[#0f766e] to-[#0b4f4a] px-6 py-5 text-left text-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
                        <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-teal-100 uppercase">
                            {group.equb_subtype || group.category || 'Equb'}
                        </span>
                        <StatusBadge status={group.status} showDot />
                    </div>
                    <DialogTitle className="mt-2 text-xl font-bold text-white">
                        {group.name}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-teal-100/90">
                        {group.description ||
                            (group.location ? group.location : group.group_code)}
                    </DialogDescription>
                </DialogHeader>

                <div className="max-h-[70vh] space-y-4 overflow-y-auto p-6">
                    {group.location && (
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted-foreground dark:bg-muted/40">
                            <MapPin className="size-3.5 text-brand-600 dark:text-brand-400" />
                            <span>{group.location}</span>
                        </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2">
                        {infoRows.map(({ icon: Icon, label, value }) => (
                            <div
                                key={label}
                                className="rounded-xl border border-border/80 bg-[#f7faf9] p-3.5 dark:bg-muted/30"
                            >
                                <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                                    <Icon className="size-3.5 text-brand-600 dark:text-brand-400" />
                                    <span>{label}</span>
                                </div>
                                <div className="mt-1 text-sm font-semibold text-charcoal dark:text-foreground">
                                    {value}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            className="rounded-xl"
                        >
                            {t('common.close')}
                        </Button>
                        {onJoinGroup && availableSlots > 0 && (
                            <Button
                                type="button"
                                disabled={joining}
                                onClick={() => onJoinGroup(group)}
                                className="rounded-xl bg-brand-600 text-white hover:bg-brand-700"
                            >
                                {t('website.setupJoinNowButton')}
                            </Button>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
