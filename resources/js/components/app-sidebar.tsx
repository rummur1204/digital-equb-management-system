import { Link, usePage } from '@inertiajs/react';
import {
    CircleDot,
    KeyRound,
    LayoutGrid,
    MessageSquare,
    Receipt,
    ScrollText,
    Settings2,
    Shield,
    UserCheck,
    UserCircle,
    Users,
    X,
} from 'lucide-react';
import { useEffect } from 'react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Button } from '@/components/ui/button';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
    useSidebar,
} from '@/components/ui/sidebar';
import { usePermissions } from '@/hooks/use-permissions';
import { useTranslation } from '@/hooks/use-translation';
import { dashboard } from '@/routes';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const { can, canAny } = usePermissions();
    const { t } = useTranslation();
    const { url, props } = usePage();
    const { setOpenMobile } = useSidebar();

    // A navigation click also closes the sheet, but this covers redirects and
    // browser back/forward when the sheet stays mounted.
    useEffect(() => {
        setOpenMobile(false);
    }, [url, setOpenMobile]);

    const overviewItems: NavItem[] = [
        {
            title: t('nav.dashboard'),
            href: dashboard(),
            icon: LayoutGrid,
            exact: true,
        },
    ];

    const peopleAndGroupsItems: NavItem[] = [
        {
            title: can('groups.view_any') ? t('nav.equbGroups') : 'Groups',
            href: '/groups',
            icon: CircleDot,
            exact: true,
        },
        ...(can('members.view')
            ? [
                  {
                      title: t('nav.members'),
                      href: '/members',
                      icon: UserCheck,
                  },
              ]
            : []),
    ];

    const financeItems: NavItem[] = can('ledger.view')
        ? [
              {
                  title: t('nav.refunds'),
                  href: '/refunds',
                  icon: Receipt,
              },
          ]
        : [];

    const governanceItems: NavItem[] = [
        ...(can('complaints.view')
            ? [
                  {
                      title: t('nav.complaints'),
                      href: '/complaints',
                      icon: MessageSquare,
                  },
              ]
            : []),
        ...(can('audit.view')
            ? [
                  {
                      title: t('nav.auditLog'),
                      href: '/admin/audit',
                      icon: ScrollText,
                  },
              ]
            : []),
    ];

    const adminItems: NavItem[] = [
        ...(canAny(
            'users.view',
            'roles.view',
            'permissions.manage',
            'settings.view',
            'audit.view',
            'members.manage_shares',
        )
            ? [
                  {
                      title: 'Admin Portal',
                      href: '/admin',
                      icon: Shield,
                      exact: true,
                  },
              ]
            : []),
        ...(can('members.manage_shares')
            ? [
                  {
                      title: 'Member Management',
                      href: '/admin/member-shares',
                      icon: Users,
                  },
              ]
            : []),
        ...(can('users.view')
            ? [
                  {
                      title: t('nav.users'),
                      href: '/admin/users',
                      icon: Users,
                  },
              ]
            : []),
        ...(canAny('roles.view', 'permissions.manage')
            ? [
                  {
                      title: t('auth.roles'),
                      href: '/admin/roles',
                      icon: Shield,
                  },
              ]
            : []),
        ...(can('settings.view')
            ? [
                  {
                      title: t('nav.platformSettings'),
                      href: '/admin/settings',
                      icon: Settings2,
                  },
              ]
            : []),
    ];

    const navItems: NavItem[] = [
        ...overviewItems,
        ...peopleAndGroupsItems,
        ...financeItems,
        ...governanceItems,
        ...adminItems,
    ];

    return (
        <Sidebar collapsible="icon" variant="sidebar">
            <SidebarHeader className="border-b border-sidebar-border/60 p-2">
                <div className="flex items-center gap-1">
                    <SidebarMenu className="min-w-0 flex-1">
                        <SidebarMenuItem>
                            <SidebarMenuButton size="lg" asChild>
                                <Link href={dashboard()} prefetch>
                                    <AppLogo />
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 shrink-0 text-muted-foreground hover:text-foreground md:hidden"
                        onClick={() => setOpenMobile(false)}
                        aria-label="Close navigation"
                    >
                        <X className="size-4" />
                    </Button>
                </div>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={navItems} />
            </SidebarContent>

            <SidebarFooter>
                {props.auth && (props.auth as { user?: unknown }).user ? (
                    <NavUser />
                ) : (
                    <div className="flex flex-col gap-1.5 p-2">
                        <Button
                            asChild
                            size="sm"
                            className="w-full justify-start text-xs font-medium"
                        >
                            <Link href="/join-equb">
                                {t('website.joinEqubAction')}
                            </Link>
                        </Button>
                    </div>
                )}
            </SidebarFooter>
            <SidebarRail />
        </Sidebar>
    );
}
