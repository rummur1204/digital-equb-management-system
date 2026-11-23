import { Head, Link, router, setLayoutProps } from '@inertiajs/react';
import {
    CalendarDays,
    Mail,
    Pencil,
    Phone,
    ShieldCheck,
    Trash2,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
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
import type { ManagedUser } from '@/types/admin';

type Props = {
    managedUser: ManagedUser;
    canUpdate: boolean;
    canDelete: boolean;
};

function formatDateTime(value: string | null): string {
    if (!value) {
        return 'Never';
    }

    return new Date(value).toLocaleString();
}

function DetailRow({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) {
    return (
        <div className="flex items-start justify-between gap-4 border-b border-border/60 py-3 last:border-0 last:pb-0">
            <span className="text-sm text-muted-foreground">{label}</span>
            <div className="min-w-0 text-right text-sm font-medium">
                {children}
            </div>
        </div>
    );
}

export default function ShowUser({ managedUser, canUpdate, canDelete }: Props) {
    setLayoutProps({
        breadcrumbs: [
            { title: 'Users', href: '/admin/users' },
            { title: managedUser.name, href: `/admin/users/${managedUser.id}` },
        ],
    });

    return (
        <>
            <Head title={`${managedUser.name} — User profile`} />

            <PageContainer>
                <PageHeader
                    eyebrow="User profile"
                    title={managedUser.name}
                    description={managedUser.email}
                    backHref="/admin/users"
                    backLabel="Back to users"
                    actions={
                        <>
                            {canUpdate && (
                                <Button asChild variant="outline">
                                    <Link
                                        href={`/admin/users/${managedUser.id}/edit`}
                                    >
                                        <Pencil />
                                        Edit account
                                    </Link>
                                </Button>
                            )}
                            {canDelete && (
                                <ConfirmDialog
                                    trigger={
                                        <Button
                                            type="button"
                                            variant="destructive"
                                        >
                                            <Trash2 />
                                            Archive account
                                        </Button>
                                    }
                                    title={`Archive ${managedUser.name}?`}
                                    description="The account will be deactivated and hidden from active records. Audit and financial history are preserved, and an administrator can restore it later."
                                    confirmLabel="Archive account"
                                    onConfirm={() =>
                                        router.delete(
                                            `/admin/users/${managedUser.id}`,
                                            { preserveScroll: true },
                                        )
                                    }
                                />
                            )}
                        </>
                    }
                />

                <div className="grid gap-6 xl:grid-cols-3">
                    <div className="space-y-6 xl:col-span-2">
                        <Card className="border-border/70 shadow-xs">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    Identity
                                </CardTitle>
                                <CardDescription>
                                    Contact details used for account
                                    communication.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-1">
                                <DetailRow label="Full name">
                                    {managedUser.name}
                                </DetailRow>
                                <DetailRow label="Email address">
                                    <span className="inline-flex items-center gap-2">
                                        <Mail className="size-4 text-muted-foreground" />
                                        {managedUser.email}
                                    </span>
                                </DetailRow>
                                <DetailRow label="Phone">
                                    <span className="inline-flex items-center gap-2">
                                        <Phone className="size-4 text-muted-foreground" />
                                        {managedUser.phone ?? 'Not provided'}
                                    </span>
                                </DetailRow>
                                <DetailRow label="Member profile">
                                    {managedUser.is_auditor
                                        ? 'Auditor account'
                                        : 'Staff account'}
                                </DetailRow>
                            </CardContent>
                        </Card>

                        <Card className="border-border/70 shadow-xs">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    Access
                                </CardTitle>
                                <CardDescription>
                                    Roles grant the combined permissions for
                                    this account.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex flex-wrap gap-1.5">
                                    {managedUser.roles.length === 0 ? (
                                        <span className="text-sm text-muted-foreground">
                                            No roles assigned
                                        </span>
                                    ) : (
                                        managedUser.roles.map((role) => (
                                            <Badge
                                                key={role}
                                                variant="secondary"
                                                className="capitalize"
                                            >
                                                {role.replaceAll('-', ' ')}
                                            </Badge>
                                        ))
                                    )}
                                </div>
                                {managedUser.is_super_admin && (
                                    <div className="flex items-start gap-2 rounded-lg border border-brand-200 bg-brand-50 p-3 text-sm text-brand-800 dark:border-brand-500/20 dark:bg-brand-500/10 dark:text-brand-200">
                                        <ShieldCheck className="mt-0.5 size-4 shrink-0" />
                                        This account holds the unrestricted
                                        super-admin role.
                                    </div>
                                )}
                                {managedUser.is_self && (
                                    <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-100">
                                        This is your own account. Some access
                                        changes require another administrator.
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    <aside className="space-y-6">
                        <Card className="border-border/70 shadow-xs">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    Account state
                                </CardTitle>
                                <CardDescription>
                                    Lifecycle and sign-in information.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-1">
                                <DetailRow label="Status">
                                    {managedUser.trashed ? (
                                        <Badge variant="outline">
                                            Archived
                                        </Badge>
                                    ) : (
                                        <StatusBadge
                                            status={managedUser.status}
                                            label={managedUser.status_label}
                                        />
                                    )}
                                </DetailRow>
                                <DetailRow label="Email verified">
                                    {managedUser.email_verified_at
                                        ? 'Yes'
                                        : 'No'}
                                </DetailRow>
                                <DetailRow label="Password change">
                                    {managedUser.must_change_password
                                        ? 'Required'
                                        : 'Not required'}
                                </DetailRow>
                                <DetailRow label="Last sign-in">
                                    {formatDateTime(managedUser.last_login_at)}
                                </DetailRow>
                                <DetailRow label="Created">
                                    {formatDateTime(managedUser.created_at)}
                                </DetailRow>
                                {managedUser.deactivation_reason && (
                                    <DetailRow label="Deactivation reason">
                                        {managedUser.deactivation_reason}
                                    </DetailRow>
                                )}
                            </CardContent>
                        </Card>

                        <Card className="border-border/70 shadow-xs">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <CalendarDays className="size-4 text-brand-600" />
                                    Archive policy
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3 text-sm text-muted-foreground">
                                <p>
                                    Archiving deactivates the account and closes
                                    open sessions. The user row, roles, audit
                                    entries, and financial references are kept.
                                </p>
                                <p>
                                    Restored accounts remain inactive until an
                                    administrator explicitly reactivates them.
                                </p>
                                <Button asChild variant="ghost" size="sm">
                                    <Link href="/admin/users?trashed=archived">
                                        View archived accounts
                                    </Link>
                                </Button>
                            </CardContent>
                        </Card>
                    </aside>
                </div>
            </PageContainer>
        </>
    );
}
