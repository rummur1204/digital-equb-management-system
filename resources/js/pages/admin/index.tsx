import { Head, Link, setLayoutProps } from '@inertiajs/react';
import {
    ArrowUpRight,
    CircleDot,
    Coins,
    Crown,
    MessageSquare,
    Receipt,
    ScrollText,
    Settings2,
    Shield,
    ShieldCheck,
    UserCheck,
    Users,
} from 'lucide-react';
import { formatEtb } from '@/components/money';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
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
import { usePermissions } from '@/hooks/use-permissions';

interface AdminStats {
    total_groups: number;
    active_groups: number;
    total_members: number;
    active_users: number;
    pending_requests: number;
    open_complaints: number;
    pending_refunds: number;
    verified_payments_total: number;
}

interface EqubTypeBreakdown {
    item: number;
    company: number;
    work_type: number;
    custom: number;
}

interface AdminGroupRow {
    id: number;
    name: string;
    group_code: string;
    equb_type: string | null;
    equb_subtype: string | null;
    category: string | null;
    status: string;
    status_label: string;
    leader_name: string | null;
    leader_phone: string | null;
    leader_title: string | null;
    duration_value: number | null;
    duration_unit: string | null;
    max_members: number;
    active_memberships_count: number;
    contribution_amount: number;
    contribution_frequency: string;
    created_at: string | null;
}

interface AuditRow {
    id: number;
    event: string;
    actor_name: string;
    created_at: string;
}

export default function AdminDashboardPage({
    stats,
    equbTypeBreakdown,
    groups,
    recentAudits,
}: {
    stats: AdminStats;
    equbTypeBreakdown: EqubTypeBreakdown;
    groups: AdminGroupRow[];
    recentAudits: AuditRow[];
}) {
    const { can, canAny } = usePermissions();

    setLayoutProps({
        breadcrumbs: [{ title: 'Admin Control Center', href: '/admin' }],
    });

    const controlModules = [
        can('users.view') && {
            title: 'Users & Staff',
            description: 'Provision accounts, assign roles, lock or deactivate users.',
            href: '/admin/users',
            icon: Users,
        },
        can('members.manage_shares') && {
            title: 'Member Share Management',
            description: 'Manage member shares and fractional contribution units.',
            href: '/admin/member-shares',
            icon: UserCheck,
        },
        canAny('roles.view', 'permissions.manage') && {
            title: 'Roles & Permissions',
            description: 'Inspect and configure role capabilities across the system.',
            href: '/admin/roles',
            icon: Shield,
        },
        can('settings.view') && {
            title: 'Platform Settings',
            description: 'Configure platform defaults, support details, and policies.',
            href: '/admin/settings',
            icon: Settings2,
        },
        can('audit.view') && {
            title: 'System Audit Logs',
            description: 'Inspect immutable financial, role, and access audit trails.',
            href: '/admin/audit',
            icon: ScrollText,
        },
        can('groups.view_any') && {
            title: 'Equb Groups Control',
            description: 'Oversee all Equb circles, rules, deposits, draws, and payouts.',
            href: '/groups',
            icon: CircleDot,
        },
        can('complaints.view') && {
            title: 'Complaints Queue',
            description: `${stats.open_complaints} open complaint(s) needing review.`,
            href: '/complaints',
            icon: MessageSquare,
        },
        can('ledger.view') && {
            title: 'Refunds & Ledger',
            description: `${stats.pending_refunds} pending refund(s) awaiting review.`,
            href: '/refunds',
            icon: Receipt,
        },
    ].filter(Boolean) as Array<{
        title: string;
        description: string;
        href: string;
        icon: typeof Users;
    }>;

    return (
        <>
            <Head title="Admin Control Center — Abren Enedeg Equb" />

            <PageContainer>
                <PageHeader
                    eyebrow="ADMIN CONTROL PORTAL · /ADMIN"
                    title="System Administration & Equb Control"
                    description="Central control hub for Equb circles, registered members, leaders, RBAC permissions, audit logs, and platform settings."
                    icon={ShieldCheck}
                    actions={
                        can('users.view') ? (
                            <Button asChild size="sm">
                                <Link href="/admin/users">Manage Users</Link>
                            </Button>
                        ) : undefined
                    }
                />

                {/* Top KPIs */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <SummaryCard
                        title="Total Equb Groups"
                        value={String(stats.total_groups)}
                        hint={`${stats.active_groups} active · ${stats.pending_requests} pending join reqs`}
                        icon={CircleDot}
                    />
                    <SummaryCard
                        title="Registered Members"
                        value={String(stats.total_members)}
                        hint={`${stats.active_users} active login accounts`}
                        icon={Users}
                    />
                    <SummaryCard
                        title="Verified Payments"
                        value={formatEtb(stats.verified_payments_total)}
                        hint="Across all Equb circles"
                        icon={Coins}
                    />
                    <SummaryCard
                        title="Complaints & Refunds"
                        value={`${stats.open_complaints} / ${stats.pending_refunds}`}
                        hint="Open complaints / pending refunds"
                        icon={MessageSquare}
                    />
                </div>

                {/* Equb Type Breakdown */}
                <Card className="border-border/70">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base">
                            Equb Groups by Type
                        </CardTitle>
                        <CardDescription>
                            Counts of Equbs created across Item, Company, Work
                            Type, and Custom categories.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-3">
                        <Badge variant="outline" className="px-3 py-1.5 text-xs">
                            Item Equbs: <strong className="ml-1">{equbTypeBreakdown.item}</strong>
                        </Badge>
                        <Badge variant="outline" className="px-3 py-1.5 text-xs">
                            Company Equbs: <strong className="ml-1">{equbTypeBreakdown.company}</strong>
                        </Badge>
                        <Badge variant="outline" className="px-3 py-1.5 text-xs">
                            Work Type Equbs: <strong className="ml-1">{equbTypeBreakdown.work_type}</strong>
                        </Badge>
                        <Badge variant="outline" className="px-3 py-1.5 text-xs">
                            Custom Types: <strong className="ml-1">{equbTypeBreakdown.custom}</strong>
                        </Badge>
                    </CardContent>
                </Card>

                {/* Control Modules Grid */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {controlModules.map(({ title, description, href, icon: Icon }) => (
                        <Link
                            key={href}
                            href={href}
                            className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-5 transition-colors hover:border-brand-600/40"
                        >
                            <div>
                                <div className="flex items-center justify-between">
                                    <div className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                                        <Icon className="size-5" />
                                    </div>
                                    <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-600" />
                                </div>
                                <h3 className="mt-4 text-sm font-semibold text-foreground">
                                    {title}
                                </h3>
                                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    {description}
                                </p>
                            </div>
                        </Link>
                    ))}
                </div>

                {/* Equb Groups Table */}
                <Card className="border-border/70">
                    <CardHeader>
                        <CardTitle className="text-base">
                            Recent Equb Circles & Leaders
                        </CardTitle>
                        <CardDescription>
                            Monitor every Equb, its type, assigned leader,
                            contribution amount, duration, and enrolled members.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="overflow-x-auto">
                        {groups.length === 0 ? (
                            <p className="py-6 text-center text-sm text-muted-foreground">
                                No Equb groups have been created yet.
                            </p>
                        ) : (
                            <table className="w-full text-left text-sm">
                                <thead>
                                    <tr className="border-b border-border text-xs text-muted-foreground">
                                        <th className="py-2.5 pr-4 font-medium">Equb</th>
                                        <th className="py-2.5 pr-4 font-medium">Type</th>
                                        <th className="py-2.5 pr-4 font-medium">Leader</th>
                                        <th className="py-2.5 pr-4 font-medium">Amount / Duration</th>
                                        <th className="py-2.5 pr-4 font-medium">Members</th>
                                        <th className="py-2.5 pr-4 font-medium">Status</th>
                                        <th className="py-2.5 text-right font-medium">Control</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/70">
                                    {groups.map((group) => (
                                        <tr key={group.id}>
                                            <td className="py-3 pr-4">
                                                <div className="font-semibold text-foreground">
                                                    {group.name}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {group.group_code}
                                                </div>
                                            </td>
                                            <td className="py-3 pr-4 text-xs">
                                                {group.equb_subtype ||
                                                    group.category ||
                                                    'General'}
                                            </td>
                                            <td className="py-3 pr-4 text-xs">
                                                {group.leader_name ? (
                                                    <div className="flex items-center gap-1.5">
                                                        <Crown className="size-3.5 text-brand-600 dark:text-brand-400" />
                                                        <div>
                                                            <div className="font-medium text-foreground">
                                                                {group.leader_name}
                                                            </div>
                                                            {group.leader_phone && (
                                                                <div className="text-muted-foreground">
                                                                    {group.leader_phone}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="text-muted-foreground">
                                                        —
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3 pr-4 text-xs">
                                                <div className="font-medium tabular-nums">
                                                    {formatEtb(
                                                        group.contribution_amount,
                                                    )}{' '}
                                                    / {group.contribution_frequency}
                                                </div>
                                                {group.duration_value &&
                                                    group.duration_unit && (
                                                        <div className="text-muted-foreground">
                                                            {group.duration_value}{' '}
                                                            {group.duration_unit}
                                                        </div>
                                                    )}
                                            </td>
                                            <td className="py-3 pr-4 text-xs tabular-nums">
                                                {group.active_memberships_count}{' '}
                                                / {group.max_members}
                                            </td>
                                            <td className="py-3 pr-4">
                                                <StatusBadge
                                                    status={group.status}
                                                    showDot
                                                />
                                            </td>
                                            <td className="py-3 text-right">
                                                <Button
                                                    asChild
                                                    size="sm"
                                                    variant="outline"
                                                >
                                                    <Link
                                                        href={`/groups/${group.id}`}
                                                    >
                                                        Manage
                                                    </Link>
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </CardContent>
                </Card>

                {/* Recent Audit Logs */}
                {recentAudits.length > 0 && (
                    <Card className="border-border/70">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle className="text-base">
                                    Recent Audit Activity
                                </CardTitle>
                                <CardDescription>
                                    Latest security and operational events.
                                </CardDescription>
                            </div>
                            <Button asChild size="sm" variant="outline">
                                <Link href="/admin/audit">View all logs</Link>
                            </Button>
                        </CardHeader>
                        <CardContent className="divide-y divide-border/70">
                            {recentAudits.map((log) => (
                                <div
                                    key={log.id}
                                    className="flex items-center justify-between py-2.5 text-sm"
                                >
                                    <div>
                                        <span className="font-mono text-xs font-semibold text-foreground">
                                            {log.event}
                                        </span>
                                        <span className="ml-2 text-xs text-muted-foreground">
                                            by {log.actor_name}
                                        </span>
                                    </div>
                                    <span className="text-xs text-muted-foreground">
                                        {log.created_at}
                                    </span>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                )}
            </PageContainer>
        </>
    );
}
