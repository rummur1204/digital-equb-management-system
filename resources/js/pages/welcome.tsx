import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    BadgeCheck,
    BookOpenCheck,
    CalendarCheck2,
    Coins,
    Compass,
    LockKeyhole,
    ReceiptText,
    Shuffle,
    Sparkles,
    Users,
} from 'lucide-react';
import { SectionHeading } from '@/components/section-heading';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const PREVIEW_ROWS = [
    {
        name: 'Contribution round 04',
        detail: 'ETB 5,000 · Monthly',
        status: 'paid',
    },
    {
        name: 'Initial security deposit',
        detail: 'Verified receipt',
        status: 'verified',
    },
    {
        name: 'Contribution round 05',
        detail: 'Due in 6 days',
        status: 'pending',
    },
    {
        name: 'Payout to circle member',
        detail: 'Awaiting release',
        status: 'pending_approval',
    },
] as const;

const FEATURES = [
    {
        icon: Compass,
        title: 'Find or create a circle',
        description:
            'Browse public groups or create a private or invite-only circle with your own contribution amount and schedule.',
    },
    {
        icon: Users,
        title: 'Manage membership yourself',
        description:
            'Members request to join, use invite codes, and organizers approve or reject requests from the group workspace.',
    },
    {
        icon: ReceiptText,
        title: 'Track every obligation',
        description:
            'Deposits and recurring contributions are recorded with payment references and a clear review workflow.',
    },
    {
        icon: Shuffle,
        title: 'Run verifiable draws',
        description:
            'Eligibility is checked before server-side lottery draws, and results are linked to the next payout in the cycle.',
    },
    {
        icon: Coins,
        title: 'Follow payouts end to end',
        description:
            'See scheduled, approved, disbursed, and completed payouts with supporting receipts in one timeline.',
    },
    {
        icon: BookOpenCheck,
        title: 'Read the financial record',
        description:
            'Authorized members can inspect a ledger that keeps deposits, contributions, penalties, and payouts distinct.',
    },
] as const;

const STEPS = [
    {
        number: '01',
        title: 'Create your account',
        description:
            'Register as a member and verify your email. No administrator needs to create you manually.',
    },
    {
        number: '02',
        title: 'Choose your circle',
        description:
            'Discover an open group, join with an invite code, or create a new circle and configure its rules.',
    },
    {
        number: '03',
        title: 'Build the deposit base',
        description:
            'Members fund the agreed initial deposit before the rotation begins, with each receipt recorded separately.',
    },
    {
        number: '04',
        title: 'Save, draw, and receive',
        description:
            'Contribute each period, take part in transparent lottery draws, and follow payouts through confirmation.',
    },
] as const;

const TRUST_POINTS = [
    'No internal wallet or Platform custody of member funds',
    'Server-side lottery eligibility and draw recording',
    'Append-only financial ledger with audit trail',
    'Group-scoped roles and permission checks',
] as const;

export default function Welcome() {
    const { auth } = usePage().props;
    const user = auth?.user;

    return (
        <>
            <Head title="Digital Equb — Community savings, coordinated with clarity" />

            {/* Hero */}
            <section className="border-b border-border/70 bg-card">
                <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
                    <div>
                        <div className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 dark:border-brand-500/20 dark:bg-brand-500/10 dark:text-brand-300">
                            <Sparkles className="size-3.5" />
                            Self-service Equb for modern communities
                        </div>

                        <h1 className="mt-6 text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                            Community savings, coordinated with{' '}
                            <span className="text-brand-600 dark:text-brand-400">
                                clarity.
                            </span>
                        </h1>

                        <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                            Discover groups, start your own circle, manage
                            contributions, and follow every draw and payout —
                            all from one focused workspace your members can use
                            independently.
                        </p>

                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            <Button asChild size="lg" className="h-11 px-6">
                                <Link href="/groups">
                                    <Compass className="size-4" />
                                    Browse groups
                                </Link>
                            </Button>
                            <Button
                                asChild
                                size="lg"
                                variant="outline"
                                className="h-11 px-6"
                            >
                                <Link
                                    href={user ? '/groups/create' : '/register'}
                                >
                                    {user
                                        ? 'Create a group'
                                        : 'Create your account'}
                                </Link>
                            </Button>
                        </div>

                        <dl className="mt-10 grid max-w-xl grid-cols-2 gap-x-6 gap-y-5 border-t border-border/70 pt-6 sm:grid-cols-4">
                            {[
                                ['Self-service', 'No admin gatekeeping'],
                                ['Transparent', 'Clear group rules'],
                                ['Auditable', 'Every entry recorded'],
                                ['Non-custodial', 'Members hold funds'],
                            ].map(([term, description]) => (
                                <div key={term}>
                                    <dt className="text-sm font-semibold text-foreground">
                                        {term}
                                    </dt>
                                    <dd className="mt-0.5 text-xs text-muted-foreground">
                                        {description}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </div>

                    <Card className="relative overflow-hidden border-border/70 bg-background shadow-sm">
                        <div className="absolute inset-x-0 top-0 h-1 bg-brand-600" />
                        <CardHeader className="border-b border-border/70">
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <CardTitle className="text-base">
                                        Circle workspace
                                    </CardTitle>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Illustrative preview of member-facing
                                        information
                                    </p>
                                </div>
                                <span className="rounded-full border border-border bg-muted px-2.5 py-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                                    Preview
                                </span>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="rounded-xl border border-border/70 bg-card p-4">
                                    <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                                        Current cycle
                                    </p>
                                    <p className="mt-1.5 text-lg font-bold text-foreground">
                                        Round 04
                                    </p>
                                </div>
                                <div className="rounded-xl border border-border/70 bg-card p-4">
                                    <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                                        Next draw
                                    </p>
                                    <p className="mt-1.5 flex items-center gap-1.5 text-lg font-bold text-foreground">
                                        <CalendarCheck2 className="size-4 text-brand-600" />
                                        Scheduled
                                    </p>
                                </div>
                            </div>

                            <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
                                {PREVIEW_ROWS.map((row) => (
                                    <div
                                        key={row.name}
                                        className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3 last:border-0"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-foreground">
                                                {row.name}
                                            </p>
                                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                                {row.detail}
                                            </p>
                                        </div>
                                        <StatusBadge status={row.status} />
                                    </div>
                                ))}
                            </div>

                            <div className="flex items-center gap-2 rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3 text-xs text-brand-900 dark:border-brand-500/20 dark:bg-brand-500/5 dark:text-brand-200">
                                <LockKeyhole className="size-4 shrink-0 text-brand-700 dark:text-brand-400" />
                                Financial entries stay separate: deposits,
                                contributions, and payouts are never blended.
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </section>

            {/* Capabilities */}
            <section className="py-16 sm:py-20">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <SectionHeading
                        eyebrow="One workspace"
                        title="Everything a circle needs, without the clutter"
                        description="Each tool solves a specific coordination problem, so members can understand their position at a glance."
                    />

                    <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {FEATURES.map(({ icon: Icon, title, description }) => (
                            <Card
                                key={title}
                                className="border-border/70 bg-card transition-colors hover:border-brand-200 dark:hover:border-brand-500/30"
                            >
                                <CardContent className="space-y-3">
                                    <div className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 dark:bg-brand-500/10 dark:text-brand-300 dark:ring-brand-500/20">
                                        <Icon className="size-5" />
                                    </div>
                                    <h3 className="text-base font-semibold text-foreground">
                                        {title}
                                    </h3>
                                    <p className="text-sm leading-relaxed text-muted-foreground">
                                        {description}
                                    </p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            </section>

            {/* How it works */}
            <section
                id="how-it-works"
                className="border-y border-border/70 bg-muted/40 py-16 sm:py-20"
            >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <SectionHeading
                        eyebrow="How it works"
                        title="A clear path from registration to payout"
                        description="The platform records each step; your circle makes the decisions."
                    />

                    <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        {STEPS.map((step) => (
                            <div
                                key={step.number}
                                className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs"
                            >
                                <span className="text-xs font-bold tracking-[0.16em] text-brand-600 dark:text-brand-400">
                                    {step.number}
                                </span>
                                <h3 className="mt-3 text-base font-semibold text-foreground">
                                    {step.title}
                                </h3>
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                                    {step.description}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Financial integrity */}
            <section id="security" className="py-16 sm:py-20">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="overflow-hidden rounded-3xl border border-border/70 bg-charcoal text-white shadow-sm">
                        <div className="h-1 bg-brand-600" />
                        <div className="grid gap-10 px-6 py-10 sm:px-10 lg:grid-cols-[1fr_0.9fr] lg:py-14">
                            <div>
                                <p className="text-xs font-bold tracking-[0.16em] text-brand-400 uppercase">
                                    Financial integrity
                                </p>
                                <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                                    Built for accountability, not custody
                                </h2>
                                <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/70">
                                    Digital Equb coordinates obligations and
                                    evidence. It does not hold member money in
                                    an internal wallet. Every financial action
                                    is recorded so the circle can review what
                                    happened and when.
                                </p>
                            </div>
                            <ul className="space-y-3">
                                {TRUST_POINTS.map((point) => (
                                    <li
                                        key={point}
                                        className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3"
                                    >
                                        <BadgeCheck className="mt-0.5 size-4 shrink-0 text-brand-400" />
                                        <span className="text-sm text-white/85">
                                            {point}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="pb-20">
                <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col gap-6 rounded-3xl border border-border/70 bg-card p-8 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-10">
                        <div>
                            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                Ready to organize your next Equb cycle?
                            </h2>
                            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
                                Start with a discoverable group, or create a
                                private circle for people you already trust.
                            </p>
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-3">
                            <Button asChild size="lg" className="h-11 px-5">
                                <Link href="/groups">
                                    Browse groups
                                    <ArrowRight className="size-4" />
                                </Link>
                            </Button>
                            {!user && (
                                <Button
                                    asChild
                                    size="lg"
                                    variant="outline"
                                    className="h-11 px-5"
                                >
                                    <Link href="/register">
                                        Join the platform
                                    </Link>
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
