import { Link, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    BookOpenCheck,
    ReceiptText,
    ShieldCheck,
    Shuffle,
} from 'lucide-react';
import AuthLogo from '@/components/auth-logo';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

const HIGHLIGHTS = [
    {
        icon: ReceiptText,
        title: 'Clear obligations',
        description: 'See what is paid, pending, or overdue at a glance.',
    },
    {
        icon: Shuffle,
        title: 'Verifiable draws',
        description:
            'Eligibility and lottery results are recorded on the server.',
    },
    {
        icon: BookOpenCheck,
        title: 'Complete financial trail',
        description:
            'Deposits, contributions, and payouts stay distinct and auditable.',
    },
];

export default function AuthSplitLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { name } = usePage().props;

    return (
        <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(480px,0.9fr)]">
            <div className="relative hidden flex-col justify-between overflow-hidden bg-charcoal px-10 py-10 text-white lg:flex xl:px-16">
                <div className="absolute inset-y-0 left-0 w-1 bg-brand-600" />
                <div className="relative">
                    <Link
                        href={home()}
                        className="inline-flex items-center gap-3"
                    >
                        <AuthLogo size={10} />
                        <span className="text-lg font-semibold">{name}</span>
                    </Link>
                </div>

                <div className="relative max-w-lg py-12">
                    <p className="text-xs font-bold tracking-[0.18em] text-brand-400 uppercase">
                        Digital Equb Platform
                    </p>
                    <h2 className="mt-4 text-3xl font-bold tracking-tight xl:text-4xl">
                        Community savings, run by the people in the circle.
                    </h2>
                    <p className="mt-4 text-sm leading-relaxed text-white/65">
                        Register, discover groups, coordinate contributions, and
                        follow every payout without waiting for a central
                        administrator.
                    </p>

                    <div className="mt-10 space-y-3">
                        {HIGHLIGHTS.map(
                            ({
                                icon: Icon,
                                title: itemTitle,
                                description: itemDescription,
                            }) => (
                                <div
                                    key={itemTitle}
                                    className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3"
                                >
                                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-500/15 text-brand-300">
                                        <Icon className="size-4" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-white">
                                            {itemTitle}
                                        </p>
                                        <p className="mt-0.5 text-xs text-white/55">
                                            {itemDescription}
                                        </p>
                                    </div>
                                </div>
                            ),
                        )}
                    </div>
                </div>

                <div className="relative flex items-center gap-2 text-xs text-white/45">
                    <ShieldCheck className="size-4 text-brand-400" />
                    Non-custodial coordination · Immutable financial record
                </div>
            </div>

            <div className="flex flex-col bg-background px-4 py-6 sm:px-8 lg:px-12 xl:px-16">
                <div className="flex items-center justify-between">
                    <Link
                        href={home()}
                        className="inline-flex items-center gap-2 lg:hidden"
                    >
                        <AuthLogo size={9} />
                        <span className="text-sm font-semibold text-foreground">
                            {name}
                        </span>
                    </Link>
                    <Link
                        href={home()}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                    >
                        <ArrowLeft className="size-3.5" />
                        Back to home
                    </Link>
                </div>

                <div className="flex flex-1 items-center justify-center py-8">
                    <div className="w-full max-w-md">
                        <div className="mb-7">
                            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                {title || 'Digital Equb Platform'}
                            </h1>
                            {description && (
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                                    {description}
                                </p>
                            )}
                        </div>

                        <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm sm:p-8">
                            {children}
                        </div>

                        <p className="mt-6 text-center text-xs text-muted-foreground">
                            © {new Date().getFullYear()} Digital Equb Platform
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
