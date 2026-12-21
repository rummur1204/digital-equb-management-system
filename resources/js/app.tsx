import { createInertiaApp } from '@inertiajs/react';
import '@/i18n';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import GroupWorkspaceLayout from '@/layouts/group-workspace-layout';
import PublicLayout from '@/layouts/public-layout';
import SettingsLayout from '@/layouts/settings/layout';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name, page) => {
        const props = page.props as {
            auth?: { user?: unknown };
            view?: string;
        };
        const isGuest = !props.auth?.user;

        switch (true) {
            case name === 'welcome' || name.startsWith('public/'):
                return PublicLayout;
            // The groups catalogue and public detail pages are shared by
            // guests and signed-in members. Guests get the public chrome;
            // members keep the application shell and group workspace tabs.
            case name === 'groups' &&
                (props.view === 'index' || props.view === 'show') &&
                isGuest:
                return PublicLayout;
            case name === 'auth' ||
                name.startsWith('auth/') ||
                name === 'admin/login':
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            case name === 'groups' &&
                (props.view === 'show' || props.view === 'agreements'):
            case name.startsWith('groups/'):
                return [AppLayout, GroupWorkspaceLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#0F766E',
    },
});

// This will set light / dark mode on load...
initializeTheme();
