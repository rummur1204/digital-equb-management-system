import BrandWordmark from '@/components/brand-wordmark';

export default function AppLogo() {
    return (
        <div className="flex min-w-0 items-center bg-transparent">
            <span className="group-data-[collapsible=icon]:hidden">
                <BrandWordmark size="md" />
            </span>
            <span
                aria-hidden="true"
                className="hidden font-sans text-sm font-bold tracking-tight whitespace-nowrap group-data-[collapsible=icon]:inline-flex"
            >
                <span className="text-charcoal dark:text-foreground">AE</span>
                <span className="text-brand-600 dark:text-brand-400">E</span>
            </span>
        </div>
    );
}
