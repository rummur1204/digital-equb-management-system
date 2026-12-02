import { usePage } from '@inertiajs/react';
import { GroupNavigation } from '@/components/group-navigation';

/**
 * Shared chrome for an active Equb circle. The group id comes from the page's
 * `group` prop so every module gets the same tabs without duplicating markup.
 */
export default function GroupWorkspaceLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { group, groupPermissions } = usePage().props as {
        group?: { id?: number | string };
        groupPermissions?: string[];
    };

    return (
        <>
            {group?.id !== undefined && (
                <div className="mx-auto w-full max-w-[1600px] px-4 pt-5 sm:px-6 sm:pt-6">
                    <GroupNavigation
                        groupId={group.id}
                        permissions={groupPermissions}
                        manager={(groupPermissions ?? []).includes(
                            'groups.view_any',
                        )}
                    />
                </div>
            )}
            {children}
        </>
    );
}
