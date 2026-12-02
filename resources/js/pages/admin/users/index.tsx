import { Head, Link, router, setLayoutProps } from '@inertiajs/react';
import { Eye, Pencil, RotateCcw, Trash2, UserPlus } from 'lucide-react';
import type { FormEvent } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formString } from '@/lib/form-data';
import type { Paginated } from '@/types';
import type { ManagedUser } from '@/types/admin';

type Props = {
    users: Paginated<ManagedUser>;
    filters: {
        search: string;
        status: string;
        role: string;
        trashed: string;
    };
    roles: string[];
    statuses: { value: string; label: string }[];
    canCreate: boolean;
    canRestore: boolean;
};

function formatDateTime(value: string | null): string {
    if (!value) {
        return 'Never';
    }

    return new Date(value).toLocaleString();
}

export default function UsersIndex({
    users,
    filters,
    roles,
    statuses,
    canCreate,
    canRestore,
}: Props) {
    const applyFilters = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);

        router.get(
            '/admin/users',
            {
                search: formString(form.get('search')),
                status: formString(form.get('status')),
                role: formString(form.get('role')),
                trashed: formString(form.get('trashed')),
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    setLayoutProps({
        breadcrumbs: [{ title: 'Users', href: '/admin/users' }],
    });

    return (
        <>
            <Head title="Users" />

            <PageContainer>
                <PageHeader
                    title="Users"
                    description="Create, review, update, and archive staff accounts. Archived accounts keep their audit and financial history."
                    actions={
                        canCreate ? (
                            <Button asChild>
                                <Link href="/admin/users/create">
                                    <UserPlus />
                                    Invite user
                                </Link>
                            </Button>
                        ) : undefined
                    }
                />

                <form
                    onSubmit={applyFilters}
                    className="grid gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-5"
                >
                    <Input
                        name="search"
                        defaultValue={filters.search}
                        placeholder="Search name, email, phone"
                        aria-label="Search users"
                    />
                    <select
                        name="status"
                        defaultValue={filters.status}
                        aria-label="Filter by status"
                        className="h-10 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                        <option value="">All statuses</option>
                        {statuses.map((status) => (
                            <option key={status.value} value={status.value}>
                                {status.label}
                            </option>
                        ))}
                    </select>
                    <select
                        name="role"
                        defaultValue={filters.role}
                        aria-label="Filter by role"
                        className="h-10 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                        <option value="">All roles</option>
                        {roles.map((role) => (
                            <option key={role} value={role}>
                                {role}
                            </option>
                        ))}
                    </select>
                    <select
                        name="trashed"
                        defaultValue={filters.trashed}
                        aria-label="Filter by record state"
                        className="h-10 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                        <option value="active">Active records</option>
                        {canRestore && (
                            <option value="archived">Archived</option>
                        )}
                        <option value="all">All records</option>
                    </select>
                    <div className="flex items-center gap-2">
                        <Button type="submit" variant="secondary">
                            Apply
                        </Button>
                        <Button asChild variant="ghost">
                            <Link href="/admin/users">Reset</Link>
                        </Button>
                    </div>
                </form>

                <DataTable
                    rows={users.data}
                    getRowKey={(user) => user.id}
                    columns={[
                        {
                            key: 'user',
                            header: 'User',
                            render: (user) => (
                                <div className="space-y-0.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-medium">
                                            {user.name}
                                        </span>
                                        {user.is_super_admin && (
                                            <Badge variant="outline">
                                                Super admin
                                            </Badge>
                                        )}
                                        {user.is_self && (
                                            <Badge variant="secondary">
                                                You
                                            </Badge>
                                        )}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                        {user.email}
                                        {user.phone ? ` · ${user.phone}` : ''}
                                    </div>
                                    {user.trashed && (
                                        <div className="text-xs text-muted-foreground">
                                            Archived{' '}
                                            {formatDateTime(user.deleted_at)}
                                        </div>
                                    )}
                                </div>
                            ),
                        },
                        {
                            key: 'roles',
                            header: 'Roles',
                            render: (user) =>
                                user.roles.length === 0 ? (
                                    <span className="text-xs text-muted-foreground">
                                        No roles
                                    </span>
                                ) : (
                                    <div className="flex flex-wrap gap-1">
                                        {user.roles.map((role) => (
                                            <Badge
                                                key={role}
                                                variant="secondary"
                                                className="capitalize"
                                            >
                                                {role.replaceAll('-', ' ')}
                                            </Badge>
                                        ))}
                                    </div>
                                ),
                        },
                        {
                            key: 'status',
                            header: 'Status',
                            render: (user) => (
                                <div className="space-y-1">
                                    {user.trashed ? (
                                        <Badge variant="outline">
                                            Archived
                                        </Badge>
                                    ) : (
                                        <StatusBadge
                                            status={user.status}
                                            label={user.status_label}
                                        />
                                    )}
                                    {user.must_change_password && (
                                        <div className="text-xs text-muted-foreground">
                                            Password change pending
                                        </div>
                                    )}
                                    {!user.email_verified_at && (
                                        <div className="text-xs text-muted-foreground">
                                            Invitation not accepted
                                        </div>
                                    )}
                                </div>
                            ),
                        },
                        {
                            key: 'last_login',
                            header: 'Last sign-in',
                            render: (user) => (
                                <span className="text-xs text-muted-foreground">
                                    {formatDateTime(user.last_login_at)}
                                </span>
                            ),
                        },
                        {
                            key: 'actions',
                            header: '',
                            className: 'text-right',
                            cellClassName: 'text-right',
                            render: (user) => (
                                <div className="flex flex-wrap justify-end gap-1.5">
                                    {user.trashed ? (
                                        user.can_restore && canRestore ? (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    router.post(
                                                        `/admin/users/${user.id}/restore`,
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            >
                                                <RotateCcw />
                                                Restore
                                            </Button>
                                        ) : null
                                    ) : (
                                        <>
                                            {user.can_view && (
                                                <Button
                                                    asChild
                                                    size="icon"
                                                    variant="ghost"
                                                    className="size-8"
                                                    aria-label={`View ${user.name}`}
                                                >
                                                    <Link
                                                        href={`/admin/users/${user.id}`}
                                                    >
                                                        <Eye />
                                                    </Link>
                                                </Button>
                                            )}
                                            {user.can_update && (
                                                <Button
                                                    asChild
                                                    size="icon"
                                                    variant="ghost"
                                                    className="size-8"
                                                    aria-label={`Edit ${user.name}`}
                                                >
                                                    <Link
                                                        href={`/admin/users/${user.id}/edit`}
                                                    >
                                                        <Pencil />
                                                    </Link>
                                                </Button>
                                            )}
                                            {user.can_delete && (
                                                <ConfirmDialog
                                                    trigger={
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="ghost"
                                                            className="size-8 text-destructive hover:text-destructive"
                                                            aria-label={`Archive ${user.name}`}
                                                        >
                                                            <Trash2 />
                                                        </Button>
                                                    }
                                                    title={`Archive ${user.name}?`}
                                                    description="The account will be deactivated and hidden from active records. Audit and financial history are preserved, and an administrator can restore it later."
                                                    confirmLabel="Archive account"
                                                    onConfirm={() =>
                                                        router.delete(
                                                            `/admin/users/${user.id}`,
                                                            {
                                                                preserveScroll: true,
                                                            },
                                                        )
                                                    }
                                                />
                                            )}
                                        </>
                                    )}
                                </div>
                            ),
                        },
                    ]}
                />

                <Pagination paginator={users} />
            </PageContainer>
        </>
    );
}
