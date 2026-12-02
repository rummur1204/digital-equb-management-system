import { Head, Link, setLayoutProps, useForm } from '@inertiajs/react';
import { Plus, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { DataTable } from '@/components/data-table';
import InputError from '@/components/input-error';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type RoleRow = {
    id: number;
    name: string;
    users_count: number;
    permissions_count: number;
    is_super_admin: boolean;
};

type PermissionGroup = {
    module: string;
    permissions: string[];
};

export default function RolesIndex({
    roles,
    permissionGroups = [],
    canManagePermissions,
}: {
    roles: RoleRow[];
    permissionGroups?: PermissionGroup[];
    canManagePermissions: boolean;
}) {
    const [open, setOpen] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm<{
        name: string;
        permissions: string[];
    }>({
        name: '',
        permissions: [],
    });

    setLayoutProps({
        breadcrumbs: [
            { title: 'Roles & Permissions', href: '/admin/roles' },
        ],
    });

    const togglePermission = (permission: string, checked: boolean) => {
        setData(
            'permissions',
            checked
                ? [...data.permissions, permission]
                : data.permissions.filter((p) => p !== permission),
        );
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/roles', {
            onSuccess: () => {
                reset();
                setOpen(false);
            },
        });
    };

    return (
        <>
            <Head title="Roles & Permissions" />

            <PageContainer>
                <PageHeader
                    title="Roles & Permissions"
                    description="Manage operational roles and select permissions for each role."
                    actions={
                        canManagePermissions ? (
                            <Dialog open={open} onOpenChange={setOpen}>
                                <DialogTrigger asChild>
                                    <Button className="bg-brand-600 text-white hover:bg-brand-700">
                                        <Plus className="size-4" />
                                        Create Role
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
                                    <DialogHeader>
                                        <DialogTitle>Create Role</DialogTitle>
                                        <DialogDescription>
                                            Enter a role name and select the
                                            permissions to assign.
                                        </DialogDescription>
                                    </DialogHeader>

                                    <form
                                        onSubmit={submit}
                                        className="space-y-5"
                                    >
                                        <div className="grid gap-2">
                                            <Label htmlFor="role-name">
                                                Role name
                                            </Label>
                                            <Input
                                                id="role-name"
                                                value={data.name}
                                                onChange={(e) =>
                                                    setData(
                                                        'name',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="e.g. branch-manager"
                                                required
                                            />
                                            <InputError message={errors.name} />
                                        </div>

                                        <div className="space-y-3">
                                            <Label>Permissions</Label>
                                            <div className="grid max-h-72 gap-4 overflow-y-auto rounded-xl border border-border p-4 sm:grid-cols-2">
                                                {permissionGroups.map(
                                                    (group) => (
                                                        <div
                                                            key={group.module}
                                                            className="space-y-2"
                                                        >
                                                            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                                                {group.module}
                                                            </p>
                                                            <div className="space-y-1.5">
                                                                {group.permissions.map(
                                                                    (perm) => {
                                                                        const checked =
                                                                            data.permissions.includes(
                                                                                perm,
                                                                            );
                                                                        return (
                                                                            <label
                                                                                key={
                                                                                    perm
                                                                                }
                                                                                className="flex cursor-pointer items-center gap-2 text-xs"
                                                                            >
                                                                                <Checkbox
                                                                                    checked={
                                                                                        checked
                                                                                    }
                                                                                    onCheckedChange={(
                                                                                        val,
                                                                                    ) =>
                                                                                        togglePermission(
                                                                                            perm,
                                                                                            val ===
                                                                                                true,
                                                                                        )
                                                                                    }
                                                                                />
                                                                                <span>
                                                                                    {
                                                                                        perm
                                                                                    }
                                                                                </span>
                                                                            </label>
                                                                        );
                                                                    },
                                                                )}
                                                            </div>
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                            <InputError
                                                message={errors.permissions}
                                            />
                                        </div>

                                        <DialogFooter>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => setOpen(false)}
                                            >
                                                Cancel
                                            </Button>
                                            <Button
                                                type="submit"
                                                disabled={processing}
                                                className="bg-brand-600 text-white hover:bg-brand-700"
                                            >
                                                Create Role
                                            </Button>
                                        </DialogFooter>
                                    </form>
                                </DialogContent>
                            </Dialog>
                        ) : undefined
                    }
                />

                <DataTable
                    rows={roles}
                    getRowKey={(role) => role.id}
                    columns={[
                        {
                            key: 'role',
                            header: 'Role',
                            render: (role) => (
                                <div className="flex items-center gap-2">
                                    <ShieldCheck className="size-4 text-muted-foreground" />
                                    <span className="font-medium capitalize">
                                        {role.name.replaceAll('-', ' ')}
                                    </span>
                                    {role.is_super_admin && (
                                        <Badge variant="outline">
                                            Bypasses checks
                                        </Badge>
                                    )}
                                </div>
                            ),
                        },
                        {
                            key: 'users',
                            header: 'Users',
                            render: (role) => role.users_count,
                        },
                        {
                            key: 'permissions',
                            header: 'Permissions',
                            render: (role) => role.permissions_count,
                        },
                        {
                            key: 'actions',
                            header: '',
                            className: 'text-right',
                            cellClassName: 'text-right',
                            render: (role) => (
                                <Button asChild size="sm" variant="outline">
                                    <Link href={`/admin/roles/${role.id}/edit`}>
                                        Review
                                    </Link>
                                </Button>
                            ),
                        },
                    ]}
                />

                <p className="text-sm text-muted-foreground">
                    Super administrators pass every authorization check. Their
                    permission rows are kept aligned with the catalog for
                    reporting, but removing a row does not remove their bypass.
                </p>
            </PageContainer>
        </>
    );
}
