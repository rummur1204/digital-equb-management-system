import { Head, Link, setLayoutProps, useForm } from '@inertiajs/react';
import { CircleDot } from 'lucide-react';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type GroupFormData = {
    name: string;
    description: string;
    category: string;
    location: string;
    visibility: string;
    max_members: string;
    contribution_amount: string;
    contribution_frequency: string;
    round_length_days: string;
    share_based: boolean;
    min_share_units: string;
    max_share_units: string;
    expected_members: string;
    membership_mode: string;
    initial_deposit_rounds: string;
    initial_deposit_amount: string;
    initial_deposit_treatment: string;
    payout_commencement_rule: string;
    payout_commencement_date: string;
    rotation_method: string;
    allow_partial_contributions: boolean;
    late_penalty_enabled: boolean;
    late_penalty_fixed_amount: string;
    late_penalty_daily_rate: string;
    late_penalty_grace_days: string;
    terms_and_conditions: string;
};

export default function CreateGroup() {
    const { data, setData, post, processing, errors } = useForm<GroupFormData>({
        name: '',
        description: '',
        category: 'General',
        location: '',
        visibility: 'public',
        max_members: '20',
        contribution_amount: '',
        contribution_frequency: 'monthly',
        round_length_days: '',
        share_based: false,
        min_share_units: '0.25',
        max_share_units: '5',
        expected_members: '20',
        membership_mode: 'approval_required',
        // Confirmed: initial deposits are accumulated and retained by the group.
        initial_deposit_rounds: '0',
        initial_deposit_amount: '0',
        initial_deposit_treatment: 'retained',
        payout_commencement_rule: 'deposit_completion_and_date',
        payout_commencement_date: '',
        // D-06 default: predetermined order
        rotation_method: 'predetermined',
        // D-05 default: no partial contributions
        allow_partial_contributions: false,
        // D-07 default: penalties enabled
        late_penalty_enabled: true,
        late_penalty_fixed_amount: '0',
        late_penalty_daily_rate: '0',
        late_penalty_grace_days: '3',
        terms_and_conditions: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/groups');
    };

    const hasInitialDeposit = parseInt(data.initial_deposit_rounds) > 0;

    setLayoutProps({
        breadcrumbs: [
            { title: 'Equb Groups', href: '/groups' },
            { title: 'New Group', href: '/groups/create' },
        ],
    });

    return (
        <>
            <Head title="New Equb Group" />

            <PageContainer>
                <PageHeader
                    eyebrow="Equb Groups"
                    title="Create New Equb Group"
                    description="Set up your Equb group and its rules. The group activates automatically so members can join and contribute."
                    icon={CircleDot}
                    backHref="/groups"
                    backLabel="Equb Groups"
                />

                <form onSubmit={submit} className="grid gap-6 lg:grid-cols-3">
                    {/* Group Info */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Group Information</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="name">Group Name *</Label>
                                <Input
                                    id="name"
                                    value={data.name}
                                    onChange={(e) =>
                                        setData('name', e.target.value)
                                    }
                                    placeholder="e.g. Bole Ladies Monthly Equb"
                                    required
                                />
                                {errors.name && (
                                    <p className="text-xs text-destructive">
                                        {errors.name}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="category">Category</Label>
                                <Input
                                    id="category"
                                    value={data.category}
                                    onChange={(e) =>
                                        setData('category', e.target.value)
                                    }
                                    placeholder="e.g. Family, Workplace, Community"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="location">Location</Label>
                                <Input
                                    id="location"
                                    value={data.location}
                                    onChange={(e) =>
                                        setData('location', e.target.value)
                                    }
                                    placeholder="e.g. Addis Ababa, Bole"
                                />
                                {errors.location && (
                                    <p className="text-xs text-destructive">
                                        {errors.location}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="visibility">Visibility *</Label>
                                <select
                                    id="visibility"
                                    value={data.visibility}
                                    onChange={(e) =>
                                        setData('visibility', e.target.value)
                                    }
                                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-none outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                >
                                    <option value="public">
                                        Public — listed on Discover Groups
                                    </option>
                                    <option value="private">
                                        Private — joinable by invite code only
                                    </option>
                                    <option value="invite_only">
                                        Invite Only — hidden, invite code only
                                    </option>
                                </select>
                                {errors.visibility && (
                                    <p className="text-xs text-destructive">
                                        {errors.visibility}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="max_members">
                                    Maximum Members *
                                </Label>
                                <Input
                                    id="max_members"
                                    type="number"
                                    min={2}
                                    value={data.max_members}
                                    onChange={(e) =>
                                        setData('max_members', e.target.value)
                                    }
                                    required
                                />
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <Label htmlFor="description">Description</Label>
                                <textarea
                                    id="description"
                                    value={data.description}
                                    onChange={(e) =>
                                        setData('description', e.target.value)
                                    }
                                    className="w-full rounded-md border border-input bg-background p-2 text-sm"
                                    rows={3}
                                    placeholder="Optional group description…"
                                />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Contribution Rules */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Contribution Rules</CardTitle>
                            <CardDescription>
                                How much and how often members contribute
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="contribution_amount">
                                    Amount per Period (ETB) *
                                </Label>
                                <Input
                                    id="contribution_amount"
                                    type="number"
                                    min={1}
                                    step="0.01"
                                    value={data.contribution_amount}
                                    onChange={(e) =>
                                        setData(
                                            'contribution_amount',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                                {errors.contribution_amount && (
                                    <p className="text-xs text-destructive">
                                        {errors.contribution_amount}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="contribution_frequency">
                                    Frequency *
                                </Label>
                                <select
                                    id="contribution_frequency"
                                    value={data.contribution_frequency}
                                    onChange={(e) =>
                                        setData(
                                            'contribution_frequency',
                                            e.target.value,
                                        )
                                    }
                                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-none outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                >
                                    <option value="daily">Daily (በየቀኑ)</option>
                                    <option value="weekly">
                                        Weekly (በሳምንት)
                                    </option>
                                    <option value="fifteen_days">
                                        Every 15 days (በየ15 ቀኑ)
                                    </option>
                                    <option value="biweekly">
                                        Bi-Weekly (በሁለት ሳምንት)
                                    </option>
                                    <option value="monthly">
                                        Monthly (በወር)
                                    </option>
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="round_length_days">
                                    Round length (days)
                                </Label>
                                <Input
                                    id="round_length_days"
                                    type="number"
                                    min={1}
                                    max={90}
                                    placeholder="Use frequency preset"
                                    value={data.round_length_days}
                                    onChange={(e) =>
                                        setData(
                                            'round_length_days',
                                            e.target.value,
                                        )
                                    }
                                />
                                <p className="text-xs text-muted-foreground">
                                    Leave blank to follow the frequency. Set 15
                                    for Abren Enedeg style rounds.
                                </p>
                            </div>

                            <div className="space-y-1.5">
                                <Label>Share model</Label>
                                <label
                                    htmlFor="share_based"
                                    className="flex cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm"
                                >
                                    <input
                                        id="share_based"
                                        type="checkbox"
                                        checked={data.share_based}
                                        onChange={(e) =>
                                            setData(
                                                'share_based',
                                                e.target.checked,
                                            )
                                        }
                                        className="size-4 rounded border"
                                    />
                                    Members may buy fractional shares
                                </label>
                                {data.share_based && (
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="min_share_units">
                                                Minimum shares
                                            </Label>
                                            <Input
                                                id="min_share_units"
                                                type="number"
                                                min={0.25}
                                                step={0.25}
                                                value={data.min_share_units}
                                                onChange={(e) =>
                                                    setData(
                                                        'min_share_units',
                                                        e.target.value,
                                                    )
                                                }
                                                className="font-mono"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label htmlFor="max_share_units">
                                                Maximum shares
                                            </Label>
                                            <Input
                                                id="max_share_units"
                                                type="number"
                                                min={0.25}
                                                step={0.25}
                                                value={data.max_share_units}
                                                onChange={(e) =>
                                                    setData(
                                                        'max_share_units',
                                                        e.target.value,
                                                    )
                                                }
                                                className="font-mono"
                                            />
                                        </div>
                                        <p className="text-xs text-muted-foreground sm:col-span-2">
                                            The amount above is the value of one
                                            full share. A member&apos;s round
                                            payment and payout both scale with
                                            their shares.
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="expected_members">
                                    Expected Members
                                </Label>
                                <Input
                                    id="expected_members"
                                    type="number"
                                    min={2}
                                    value={data.expected_members}
                                    onChange={(e) =>
                                        setData(
                                            'expected_members',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="rotation_method">
                                    Payout Rotation *
                                </Label>
                                <select
                                    id="rotation_method"
                                    value={data.rotation_method}
                                    onChange={(e) =>
                                        setData(
                                            'rotation_method',
                                            e.target.value,
                                        )
                                    }
                                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-none outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                >
                                    <option value="lottery">
                                        Lottery Draw (ዕጣ)
                                    </option>
                                    <option value="predetermined">
                                        Predetermined Fixed Order
                                    </option>
                                    <option value="committee">
                                        Committee Selection
                                    </option>
                                </select>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Initial Deposit Rounds */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Initial Deposit (Optional)</CardTitle>
                            <CardDescription>
                                Optional deposit rounds before regular contributions begin. Set 0 to start immediately.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="initial_deposit_rounds">
                                    Number of Initial Deposit Rounds
                                </Label>
                                <Input
                                    id="initial_deposit_rounds"
                                    type="number"
                                    min={0}
                                    max={12}
                                    value={data.initial_deposit_rounds}
                                    onChange={(e) =>
                                        setData(
                                            'initial_deposit_rounds',
                                            e.target.value,
                                        )
                                    }
                                />
                                <p className="text-xs text-muted-foreground">
                                    0 = no initial deposit stage
                                </p>
                            </div>

                            {hasInitialDeposit && (
                                <>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="initial_deposit_amount">
                                            Amount per Round (ETB)
                                        </Label>
                                        <Input
                                            id="initial_deposit_amount"
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            value={data.initial_deposit_amount}
                                            onChange={(e) =>
                                                setData(
                                                    'initial_deposit_amount',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="initial_deposit_treatment">
                                            Deposit treatment
                                        </Label>
                                        <select
                                            id="initial_deposit_treatment"
                                            value={
                                                data.initial_deposit_treatment
                                            }
                                            onChange={(e) =>
                                                setData(
                                                    'initial_deposit_treatment',
                                                    e.target.value,
                                                )
                                            }
                                            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-none outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                        >
                                            <option value="retained">
                                                Retained by the group
                                            </option>
                                            <option value="reserve_fund">
                                                Reserve fund
                                            </option>
                                            <option value="pooled_first_payout">
                                                Pooled into first payout
                                            </option>
                                            <option value="refund_at_end">
                                                Refunded at cycle end
                                            </option>
                                        </select>
                                    </div>

                                    <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-sm sm:col-span-2 dark:border-blue-900 dark:bg-blue-950/30">
                                        <p className="font-medium">
                                            Retained Deposits
                                        </p>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            Every active member must satisfy the
                                            configured deposit obligations
                                            before the regular payout stage
                                            begins. Verified deposits are
                                            recorded in a separate ledger
                                            account and are not treated as
                                            contributions.
                                        </p>
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>

                    {/* Schedule Start */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Schedule</CardTitle>
                            <CardDescription>
                                Optional start date for the first round
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="payout_commencement_date">
                                    Start Date
                                </Label>
                                <Input
                                    id="payout_commencement_date"
                                    type="date"
                                    value={data.payout_commencement_date}
                                    onChange={(e) =>
                                        setData(
                                            'payout_commencement_date',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Penalty Rules */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Late Payment Penalties</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-4 sm:grid-cols-2">
                            <div className="flex items-center gap-3 sm:col-span-2">
                                <input
                                    id="late_penalty_enabled"
                                    type="checkbox"
                                    checked={data.late_penalty_enabled}
                                    onChange={(e) =>
                                        setData(
                                            'late_penalty_enabled',
                                            e.target.checked,
                                        )
                                    }
                                    className="size-4 rounded border"
                                />
                                <Label htmlFor="late_penalty_enabled">
                                    Enable late payment penalties
                                </Label>
                            </div>

                            {data.late_penalty_enabled && (
                                <>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="late_penalty_fixed_amount">
                                            Fixed Penalty Amount (ETB)
                                        </Label>
                                        <Input
                                            id="late_penalty_fixed_amount"
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            value={
                                                data.late_penalty_fixed_amount
                                            }
                                            onChange={(e) =>
                                                setData(
                                                    'late_penalty_fixed_amount',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="late_penalty_daily_rate">
                                            Daily Penalty Rate (%)
                                        </Label>
                                        <Input
                                            id="late_penalty_daily_rate"
                                            type="number"
                                            min={0}
                                            max={100}
                                            step="0.01"
                                            value={data.late_penalty_daily_rate}
                                            onChange={(e) =>
                                                setData(
                                                    'late_penalty_daily_rate',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="late_penalty_grace_days">
                                            Grace Period (days)
                                        </Label>
                                        <Input
                                            id="late_penalty_grace_days"
                                            type="number"
                                            min={0}
                                            max={30}
                                            value={data.late_penalty_grace_days}
                                            onChange={(e) =>
                                                setData(
                                                    'late_penalty_grace_days',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>

                    <div className="flex justify-end gap-3 lg:col-span-3">
                        <Button asChild variant="outline">
                            <Link href="/groups">Cancel</Link>
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Creating…' : 'Create Equb Group'}
                        </Button>
                    </div>
                </form>
            </PageContainer>
        </>
    );
}
