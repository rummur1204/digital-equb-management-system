import { Head, router, setLayoutProps } from '@inertiajs/react';
import { Layers, Plus, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { SummaryCard } from '@/components/summary-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

type GroupOption = {
    id: number;
    name: string;
    contribution_amount: number;
    is_share_based: boolean;
    status: string;
};

type MemberRow = {
    id: number;
    member_number: string;
    full_name: string;
    phone: string;
    share_units: number;
    contribution_amount: number;
    status: string;
};

type ShareTeam = {
    team_number: number;
    total_shares: number;
    total_contribution: number;
    is_complete: boolean;
    members: MemberRow[];
};

type AvailableMember = {
    id: number;
    member_number: string;
    full_name: string;
};

type Props = {
    groups: GroupOption[];
    selectedGroupId: number | null;
    baseAmount: number;
    members: MemberRow[];
    teams: ShareTeam[];
    availableMembers: AvailableMember[];
};

const SHARE_OPTIONS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3];

function formatMoney(amount: number): string {
    return `${amount.toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })} ETB`;
}

export default function MemberSharesPage({
    groups,
    selectedGroupId,
    baseAmount,
    members,
    teams,
    availableMembers,
}: Props) {
    const [newMemberId, setNewMemberId] = useState<string>('');
    const [newShareUnits, setNewShareUnits] = useState<number>(0.25);
    const [page, setPage] = useState<number>(1);
    const pageSize = 10;
    const totalPages = Math.max(1, Math.ceil(members.length / pageSize));
    const currentPage = Math.min(page, totalPages);
    const paginatedMembers = members.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
    );
    setLayoutProps({
        breadcrumbs: [
            { title: 'Admin', href: '/admin/member-shares' },
            { title: 'Member Management', href: '/admin/member-shares' },
        ],
    });

    const completeTeams = teams.filter((t) => t.is_complete).length;
    const fractionalCount = members.filter(
        (m) => m.share_units > 0 && m.share_units < 1,
    ).length;

    const handleGroupChange = (groupId: string) => {
        router.get(
            '/admin/member-shares',
            { group_id: groupId },
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleShareChange = (membershipId: number, shareUnits: number) => {
        router.patch(
            `/admin/member-shares/${membershipId}`,
            { share_units: shareUnits },
            { preserveScroll: true },
        );
    };

    const handleAddMember = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedGroupId || !newMemberId) return;
        router.post(
            '/admin/member-shares',
            {
                equb_group_id: selectedGroupId,
                member_profile_id: Number(newMemberId),
                share_units: newShareUnits,
            },
            {
                preserveScroll: true,
                onSuccess: () => setNewMemberId(''),
            },
        );
    };

    const handleRemoveMember = (membershipId: number) => {
        router.delete(`/admin/member-shares/${membershipId}`, {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="Member Management — Fractional Shares & Teams" />

            <PageContainer>
                <PageHeader
                    title="Member Management"
                    description="Manage fractional member shares (0.25, 0.5, etc.) and group them into full-contributor teams."
                    icon={Users}
                />

                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <label
                            htmlFor="group-select"
                            className="text-sm font-medium"
                        >
                            Equb Group
                        </label>
                        <select
                            id="group-select"
                            value={selectedGroupId ?? ''}
                            onChange={(e) => handleGroupChange(e.target.value)}
                            className="h-10 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        >
                            {groups.map((g) => (
                                <option key={g.id} value={g.id}>
                                    {g.name} ({formatMoney(g.contribution_amount)})
                                </option>
                            ))}
                        </select>
                    </div>

                    {selectedGroupId && availableMembers.length > 0 && (
                        <form
                            onSubmit={handleAddMember}
                            className="flex flex-wrap items-center gap-2"
                        >
                            <select
                                value={newMemberId}
                                onChange={(e) => setNewMemberId(e.target.value)}
                                required
                                className="h-10 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring"
                            >
                                <option value="">Select member to add…</option>
                                {availableMembers.map((m) => (
                                    <option key={m.id} value={m.id}>
                                        {m.full_name} ({m.member_number})
                                    </option>
                                ))}
                            </select>
                            <select
                                value={newShareUnits}
                                onChange={(e) =>
                                    setNewShareUnits(Number(e.target.value))
                                }
                                className="h-10 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring"
                            >
                                {SHARE_OPTIONS.map((opt) => (
                                    <option key={opt} value={opt}>
                                        {opt.toFixed(2)} share
                                    </option>
                                ))}
                            </select>
                            <Button type="submit" size="sm" className="h-10">
                                <Plus className="mr-1.5 size-4" />
                                Add Member
                            </Button>
                        </form>
                    )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <SummaryCard
                        label="Full Contribution (1.0 Share)"
                        value={formatMoney(baseAmount)}
                    />
                    <SummaryCard
                        label="Complete Teams (1.00)"
                        value={completeTeams}
                    />
                    <SummaryCard
                        label="Fractional Members"
                        value={fractionalCount}
                    />
                    <SummaryCard
                        label="Active Members"
                        value={members.length}
                    />
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Layers className="size-4" />
                            Fractional Share Teams
                        </CardTitle>
                        <CardDescription>
                            Fractional members (e.g. four 0.25 members or two 0.5
                            members) are combined into 1.00 full-contributor
                            teams. Each member receives their proportional
                            amount when the team wins.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {teams.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                No fractional-share members in this group yet.
                            </p>
                        ) : (
                            <div className="grid gap-4 md:grid-cols-2">
                                {teams.map((team) => (
                                    <div
                                        key={team.team_number}
                                        className="rounded-xl border border-border/70 bg-muted/20 p-4"
                                    >
                                        <div className="mb-3 flex items-center justify-between">
                                            <div>
                                                <p className="text-sm font-semibold">
                                                    Team #{team.team_number}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {team.total_shares.toFixed(2)}{' '}
                                                    / 1.00 share ·{' '}
                                                    {formatMoney(
                                                        team.total_contribution,
                                                    )}
                                                </p>
                                            </div>
                                            <Badge
                                                variant={
                                                    team.is_complete
                                                        ? 'default'
                                                        : 'outline'
                                                }
                                            >
                                                {team.is_complete
                                                    ? 'Complete Team'
                                                    : 'Needs Partners'}
                                            </Badge>
                                        </div>

                                        <div className="space-y-2 border-t border-border/60 pt-2.5">
                                            {team.members.map((m) => (
                                                <div
                                                    key={m.id}
                                                    className="flex items-center justify-between gap-2 text-xs"
                                                >
                                                    <span className="min-w-0 flex-1 truncate font-medium">
                                                        {m.full_name}
                                                    </span>
                                                    <div className="flex items-center gap-2">
                                                        <select
                                                            value={
                                                                m.share_units
                                                            }
                                                            onChange={(e) =>
                                                                handleShareChange(
                                                                    m.id,
                                                                    Number(
                                                                        e.target
                                                                            .value,
                                                                    ),
                                                                )
                                                            }
                                                            className="h-7 rounded border border-input bg-background px-1.5 text-xs outline-none focus-visible:border-ring"
                                                        >
                                                            {!SHARE_OPTIONS.includes(
                                                                m.share_units,
                                                            ) && (
                                                                <option
                                                                    value={
                                                                        m.share_units
                                                                    }
                                                                >
                                                                    {
                                                                        m.share_units
                                                                    }
                                                                </option>
                                                            )}
                                                            {SHARE_OPTIONS.map(
                                                                (opt) => (
                                                                    <option
                                                                        key={
                                                                            opt
                                                                        }
                                                                        value={
                                                                            opt
                                                                        }
                                                                    >
                                                                        {opt.toFixed(
                                                                            2,
                                                                        )}
                                                                    </option>
                                                                ),
                                                            )}
                                                        </select>
                                                        <span className="w-24 text-right font-mono text-muted-foreground">
                                                            {formatMoney(
                                                                m.contribution_amount,
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            All Group Members & Share Units
                        </CardTitle>
                        <CardDescription>
                            Adjust a member&apos;s share unit (0.25, 0.50, 1.00,
                            etc.) to update their contribution and team
                            grouping.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {members.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                No active members found for this group.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-border/60 text-xs text-muted-foreground">
                                            <th className="py-2 pr-4">
                                                Member #
                                            </th>
                                            <th className="py-2 pr-4">Name</th>
                                            <th className="py-2 pr-4">Phone</th>
                                            <th className="py-2 pr-4">
                                                Share Unit
                                            </th>
                                            <th className="py-2 pr-4 text-right">
                                                Per-Round Amount
                                            </th>
                                            <th className="py-2 text-right">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/50">
                                        {paginatedMembers.map((m) => (
                                            <tr key={m.id}>
                                                <td className="py-2.5 pr-4 font-mono text-xs">
                                                    {m.member_number}
                                                </td>
                                                <td className="py-2.5 pr-4 font-medium">
                                                    {m.full_name}
                                                </td>
                                                <td className="py-2.5 pr-4 text-muted-foreground">
                                                    {m.phone}
                                                </td>
                                                <td className="py-2.5 pr-4">
                                                    <select
                                                        value={m.share_units}
                                                        onChange={(e) =>
                                                            handleShareChange(
                                                                m.id,
                                                                Number(
                                                                    e.target
                                                                        .value,
                                                                ),
                                                            )
                                                        }
                                                        className="h-8 rounded-md border border-input bg-background px-2 text-xs outline-none focus-visible:border-ring"
                                                    >
                                                        {!SHARE_OPTIONS.includes(
                                                            m.share_units,
                                                        ) && (
                                                            <option
                                                                value={
                                                                    m.share_units
                                                                }
                                                            >
                                                                {m.share_units}
                                                            </option>
                                                        )}
                                                        {SHARE_OPTIONS.map(
                                                            (opt) => (
                                                                <option
                                                                    key={opt}
                                                                    value={opt}
                                                                >
                                                                    {opt.toFixed(
                                                                        2,
                                                                    )}
                                                                </option>
                                                            ),
                                                        )}
                                                    </select>
                                                </td>
                                                <td className="py-2.5 pr-4 text-right font-mono text-xs">
                                                    {formatMoney(
                                                        m.contribution_amount,
                                                    )}
                                                </td>
                                                <td className="py-2.5 text-right">
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            handleRemoveMember(
                                                                m.id,
                                                            )
                                                        }
                                                        className="h-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {totalPages > 1 && (
                                    <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-xs text-muted-foreground">
                                        <span>
                                            Page {currentPage} of {totalPages} (
                                            {members.length} members)
                                        </span>
                                        <div className="flex items-center gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                disabled={currentPage <= 1}
                                                onClick={() =>
                                                    setPage((p) =>
                                                        Math.max(1, p - 1),
                                                    )
                                                }
                                            >
                                                Previous
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                disabled={
                                                    currentPage >= totalPages
                                                }
                                                onClick={() =>
                                                    setPage((p) =>
                                                        Math.min(
                                                            totalPages,
                                                            p + 1,
                                                        ),
                                                    )
                                                }
                                            >
                                                Next
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </PageContainer>
        </>
    );
}
