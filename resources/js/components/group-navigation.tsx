import { Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    BookOpen,
    CircleDot,
    Coins,
    FileText,
    RotateCw,
    ShieldCheck,
    Shuffle,
    type LucideIcon,
} from 'lucide-react';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { usePermissions } from '@/hooks/use-permissions';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

type GroupNavigationProps = {
    groupId: number | string;
    permissions?: string[];
    manager?: boolean;
    className?: string;
};

type GroupNavItem = {
    href: string;
    label: string;
    icon: LucideIcon;
    exact?: boolean;
    visible: boolean;
};

export function GroupNavigation({
    groupId,
    permissions = [],
    manager = false,
    className,
}: GroupNavigationProps) {
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();
    const { can } = usePermissions();
    const { t } = useTranslation();
    const canGroup = (permission: string): boolean =>
        can(permission) || permissions.includes(permission);

    const { props } = usePage();
    const activeRule = (
        props.group as
            | {
                  active_rule?: {
                      initial_deposit_rounds?: number;
                      rotation_method?: string;
                  } | null;
              }
            | undefined
    )?.active_rule;
    const hasDeposits = (activeRule?.initial_deposit_rounds ?? 0) > 0;
    const isLottery = !activeRule || activeRule.rotation_method === 'lottery';

    const items: GroupNavItem[] = [
        {
            href: `/groups/${groupId}`,
            label: t('groups.groupDetails'),
            icon: CircleDot,
            exact: true,
            visible: true,
        },
        {
            href: `/groups/${groupId}/agreements`,
            label: t('nav.agreements'),
            icon: FileText,
            visible: canGroup('agreements.view'),
        },
        {
            href: `/groups/${groupId}/deposits`,
            label: t('nav.initialDeposits'),
            icon: ShieldCheck,
            visible: hasDeposits && canGroup('deposits.view'),
        },
        {
            href: `/groups/${groupId}/contributions`,
            label: t('nav.contributions'),
            icon: RotateCw,
            visible: canGroup('contributions.view'),
        },
        {
            href: `/groups/${groupId}/payouts`,
            label: t('nav.payoutSchedule'),
            icon: Coins,
            visible: canGroup('payouts.view'),
        },
        {
            href: `/groups/${groupId}/lottery`,
            label: t('nav.lotteryDraws'),
            icon: Shuffle,
            visible: isLottery && canGroup('payouts.view'),
        },
        {
            href: `/groups/${groupId}/finance`,
            label: t('nav.ledger'),
            icon: BookOpen,
            visible: manager && canGroup('ledger.view'),
        },
        {
            href: `/groups/${groupId}/penalties`,
            label: t('nav.penalties'),
            icon: AlertTriangle,
            visible: manager && canGroup('penalties.view'),
        },
    ].filter((item) => item.visible);

    return (
        <nav
            aria-label="Equb group sections"
            className={cn(
                '-mx-1 flex items-center gap-1 overflow-x-auto rounded-xl border border-border/60 bg-card p-1.5 shadow-none md:mx-0 md:flex-wrap md:overflow-visible',
                className,
            )}
        >
            {items.map((item) => {
                const active = item.exact
                    ? isCurrentUrl(item.href)
                    : isCurrentOrParentUrl(item.href);
                const Icon = item.icon;

                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                            'group inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors',
                            active
                                ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                        )}
                    >
                        <Icon
                            className={cn(
                                'size-4 shrink-0',
                                active
                                    ? 'text-brand-600 dark:text-brand-400'
                                    : 'text-muted-foreground group-hover:text-foreground',
                            )}
                        />
                        <span>{item.label}</span>
                    </Link>
                );
            })}
        </nav>
    );
}
