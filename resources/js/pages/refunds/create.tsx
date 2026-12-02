import { Head, Link, setLayoutProps, useForm } from '@inertiajs/react';
import { Send } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { formatEtb } from '@/components/money';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/use-translation';

type Option = { id: number; name: string };

type MemberOption = Option & {
    member_number: string;
    first_name: string;
    middle_name: string | null;
    last_name: string;
};

type PaymentOption = {
    id: number;
    equb_group_id: number;
    member_profile_id: number;
    payment_type: string;
    reference: string;
    amount: string;
    memberProfile?: { full_name?: string } | null;
};

type ComplaintOption = { id: number; reference: string; subject: string };

type Props = {
    groups: Option[];
    members: MemberOption[];
    payments: PaymentOption[];
    complaints: ComplaintOption[];
};

const textareaClass =
    'flex min-h-28 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50';
const selectClass =
    'h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

function memberName(member: MemberOption): string {
    return [member.first_name, member.middle_name, member.last_name]
        .filter(Boolean)
        .join(' ');
}

export default function CreateRefund({
    groups,
    members,
    payments,
    complaints,
}: Props) {
    const { t } = useTranslation();
    const form = useForm({
        equb_group_id: '',
        member_profile_id: '',
        payment_id: '',
        complaint_id: '',
        amount: '',
        reason: '',
        notes: '',
    });

    setLayoutProps({
        breadcrumbs: [
            { title: t('nav.refunds'), href: '/refunds' },
            { title: t('modules.refunds.new'), href: '/refunds/create' },
        ],
    });

    const visiblePayments = payments.filter((payment) => {
        const groupMatches =
            form.data.equb_group_id === '' ||
            String(payment.equb_group_id) === form.data.equb_group_id;
        const memberMatches =
            form.data.member_profile_id === '' ||
            String(payment.member_profile_id) === form.data.member_profile_id;

        return groupMatches && memberMatches;
    });
    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post('/refunds', { preserveScroll: true });
    };

    return (
        <>
            <Head title={t('modules.refunds.requestTitle')} />

            <PageContainer>
                <PageHeader
                    title={t('modules.refunds.requestTitle')}
                    description={t('modules.refunds.requestDescription')}
                    backHref="/refunds"
                    backLabel={t('nav.refunds')}
                />

                <form
                    onSubmit={submit}
                    className="max-w-3xl space-y-5 rounded-2xl border border-border/70 bg-card p-5 shadow-xs"
                >
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="equb_group_id">
                                {t('modules.refunds.group')}
                            </Label>
                            <select
                                id="equb_group_id"
                                className={selectClass}
                                value={form.data.equb_group_id}
                                onChange={(event) =>
                                    form.setData(
                                        'equb_group_id',
                                        event.target.value,
                                    )
                                }
                                required
                            >
                                <option value="">—</option>
                                {groups.map((group) => (
                                    <option key={group.id} value={group.id}>
                                        {group.name}
                                    </option>
                                ))}
                            </select>
                            <InputError message={form.errors.equb_group_id} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="member_profile_id">
                                {t('modules.refunds.member')}
                            </Label>
                            <select
                                id="member_profile_id"
                                className={selectClass}
                                value={form.data.member_profile_id}
                                onChange={(event) =>
                                    form.setData(
                                        'member_profile_id',
                                        event.target.value,
                                    )
                                }
                                required
                            >
                                <option value="">—</option>
                                {members.map((member) => (
                                    <option key={member.id} value={member.id}>
                                        {memberName(member)} (
                                        {member.member_number})
                                    </option>
                                ))}
                            </select>
                            <InputError
                                message={form.errors.member_profile_id}
                            />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="payment_id">
                                {t('modules.refunds.payment')}
                            </Label>
                            <select
                                id="payment_id"
                                className={selectClass}
                                value={form.data.payment_id}
                                onChange={(event) => {
                                    const payment = visiblePayments.find(
                                        (candidate) =>
                                            String(candidate.id) ===
                                            event.target.value,
                                    );

                                    form.setData(
                                        'payment_id',
                                        event.target.value,
                                    );
                                    if (payment) {
                                        form.setData({
                                            equb_group_id: String(
                                                payment.equb_group_id,
                                            ),
                                            member_profile_id: String(
                                                payment.member_profile_id,
                                            ),
                                            amount: String(payment.amount),
                                        });
                                    }
                                }}
                            >
                                <option value="">—</option>
                                {visiblePayments.map((payment) => (
                                    <option key={payment.id} value={payment.id}>
                                        {payment.reference} ·{' '}
                                        {formatEtb(payment.amount)} ·{' '}
                                        {payment.payment_type}
                                    </option>
                                ))}
                            </select>
                            <InputError message={form.errors.payment_id} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="complaint_id">
                                {t('modules.refunds.complaint')}
                            </Label>
                            <select
                                id="complaint_id"
                                className={selectClass}
                                value={form.data.complaint_id}
                                onChange={(event) =>
                                    form.setData(
                                        'complaint_id',
                                        event.target.value,
                                    )
                                }
                            >
                                <option value="">—</option>
                                {complaints.map((complaint) => (
                                    <option
                                        key={complaint.id}
                                        value={complaint.id}
                                    >
                                        {complaint.reference} ·{' '}
                                        {complaint.subject}
                                    </option>
                                ))}
                            </select>
                            <InputError message={form.errors.complaint_id} />
                        </div>
                    </div>

                    <p className="text-xs text-muted-foreground">
                        {t('modules.refunds.sourceHint')}
                    </p>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="amount">
                                {t('modules.refunds.amount')}
                            </Label>
                            <Input
                                id="amount"
                                type="number"
                                min="0.01"
                                step="0.01"
                                className="font-mono"
                                value={form.data.amount}
                                onChange={(event) =>
                                    form.setData('amount', event.target.value)
                                }
                                required
                            />
                            <InputError message={form.errors.amount} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="reason">
                                {t('modules.refunds.reason')}
                            </Label>
                            <Input
                                id="reason"
                                value={form.data.reason}
                                onChange={(event) =>
                                    form.setData('reason', event.target.value)
                                }
                                maxLength={255}
                                required
                            />
                            <InputError message={form.errors.reason} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="notes">
                            {t('modules.refunds.notes')}
                        </Label>
                        <textarea
                            id="notes"
                            className={textareaClass}
                            value={form.data.notes}
                            onChange={(event) =>
                                form.setData('notes', event.target.value)
                            }
                        />
                        <InputError message={form.errors.notes} />
                    </div>

                    <div className="flex items-center gap-2 border-t border-border/60 pt-4">
                        <Button
                            type="submit"
                            size="sm"
                            disabled={form.processing}
                            className="bg-brand-600 text-white hover:bg-brand-700"
                        >
                            <Send className="size-4" />
                            {t('common.submit')}
                        </Button>
                        <Button asChild variant="ghost" size="sm">
                            <Link href="/refunds">{t('common.cancel')}</Link>
                        </Button>
                    </div>
                </form>
            </PageContainer>
        </>
    );
}
