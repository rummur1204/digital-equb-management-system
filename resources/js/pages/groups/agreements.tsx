import { Head, Link, router, setLayoutProps, useForm } from '@inertiajs/react';
import { CheckCircle2, FileText, Send } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslation } from '@/hooks/use-translation';
import type { GroupAgreement } from '@/types/equb';

type Props = {
    group: {
        id: number;
        name: string;
        group_code: string;
        status: string;
    };
    agreements: GroupAgreement[];
    activeAgreement: Pick<
        GroupAgreement,
        'id' | 'title' | 'version' | 'terms'
    > | null;
    canManage: boolean;
    canAccept: boolean;
};

const textareaClass =
    'flex min-h-32 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-none outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function GroupAgreements({
    group,
    agreements,
    activeAgreement,
    canManage,
    canAccept,
}: Props) {
    const { t } = useTranslation();
    const [confirmed, setConfirmed] = useState(false);
    const [accepting, setAccepting] = useState(false);

    const publish = useForm({ title: '', terms: '' });

    setLayoutProps({
        breadcrumbs: [
            { title: t('nav.equbGroups'), href: '/groups' },
            { title: group.name, href: `/groups/${group.id}` },
            {
                title: t('nav.agreements'),
                href: `/groups/${group.id}/agreements`,
            },
        ],
    });

    const submitPublish = (event: FormEvent) => {
        event.preventDefault();
        publish.post(`/groups/${group.id}/agreements`, {
            preserveScroll: true,
            onSuccess: () => publish.reset(),
        });
    };

    const accept = () => {
        if (!activeAgreement || !confirmed) {
            return;
        }

        setAccepting(true);
        router.post(
            `/groups/${group.id}/agreements/${activeAgreement.id}/accept`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setAccepting(false),
            },
        );
    };

    return (
        <>
            <Head title={`${t('nav.agreements')} — ${group.name}`} />

            <PageContainer>
                <PageHeader
                    eyebrow={`${t('groups.groupCode')}: ${group.group_code}`}
                    title={t('modules.agreements.title')}
                    description={t('modules.agreements.description')}
                    icon={FileText}
                    backHref={`/groups/${group.id}`}
                    backLabel={t('groups.groupDetails')}
                    actions={<StatusBadge status={group.status} showDot />}
                />

                <div className="grid gap-5 lg:grid-cols-3">
                    <div className="space-y-5 lg:col-span-2">
                        <Card className="rounded-2xl border-border/70 shadow-none">
                            <CardHeader>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <CardTitle className="text-base">
                                        {t('modules.agreements.active')}
                                    </CardTitle>
                                    {activeAgreement && (
                                        <Badge
                                            variant="outline"
                                            className="font-mono"
                                        >
                                            v{activeAgreement.version}
                                        </Badge>
                                    )}
                                </div>
                                <CardDescription>
                                    {activeAgreement?.title ??
                                        t('modules.agreements.noActive')}
                                </CardDescription>
                            </CardHeader>
                            {activeAgreement && (
                                <CardContent className="space-y-4">
                                    <div className="max-h-96 overflow-y-auto rounded-xl border border-border/60 bg-muted/20 p-4 text-sm whitespace-pre-wrap text-foreground/90">
                                        {activeAgreement.terms}
                                    </div>
                                    {canAccept && (
                                        <div className="space-y-3 rounded-xl border border-brand-500/30 bg-brand-500/5 p-4">
                                            <label className="flex items-start gap-2 text-sm">
                                                <Checkbox
                                                    checked={confirmed}
                                                    onCheckedChange={(
                                                        checked,
                                                    ) =>
                                                        setConfirmed(
                                                            checked === true,
                                                        )
                                                    }
                                                    className="mt-0.5"
                                                />
                                                <span>
                                                    {t(
                                                        'modules.agreements.acceptConfirmation',
                                                    )}
                                                </span>
                                            </label>
                                            <Button
                                                size="sm"
                                                disabled={
                                                    !confirmed || accepting
                                                }
                                                onClick={accept}
                                                className="bg-brand-600 text-white hover:bg-brand-700"
                                            >
                                                <CheckCircle2 className="size-4" />
                                                {t('modules.agreements.accept')}
                                            </Button>
                                        </div>
                                    )}
                                </CardContent>
                            )}
                        </Card>

                        <Card className="rounded-2xl border-border/70 shadow-none">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {t('modules.agreements.history')}
                                </CardTitle>
                                <CardDescription>
                                    {t('modules.agreements.publishDescription')}
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {agreements.length === 0 ? (
                                    <p className="py-6 text-center text-sm text-muted-foreground">
                                        {t('modules.agreements.noActive')}
                                    </p>
                                ) : (
                                    <ul className="space-y-2.5">
                                        {agreements.map((agreement) => (
                                            <li
                                                key={agreement.id}
                                                className="flex flex-col gap-2 rounded-xl border border-border/60 p-3 sm:flex-row sm:items-center sm:justify-between"
                                            >
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-sm font-semibold">
                                                            {agreement.title}
                                                        </span>
                                                        <Badge
                                                            variant="outline"
                                                            className="font-mono"
                                                        >
                                                            v{agreement.version}
                                                        </Badge>
                                                        {agreement.is_active && (
                                                            <StatusBadge status="active" />
                                                        )}
                                                    </div>
                                                    {canManage && (
                                                        <p className="mt-1 text-xs text-muted-foreground">
                                                            {agreement
                                                                .published_by
                                                                ?.name ??
                                                                '—'}{' '}
                                                            ·{' '}
                                                            {agreement.published_at
                                                                ? new Date(
                                                                      agreement.published_at,
                                                                  ).toLocaleString()
                                                                : '—'}{' '}
                                                            ·{' '}
                                                            {
                                                                agreement.accepted_count
                                                            }{' '}
                                                            {t(
                                                                'modules.agreements.acceptedCount',
                                                            ).toLowerCase()}
                                                        </p>
                                                    )}
                                                </div>
                                                {canManage &&
                                                    !agreement.is_active && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() =>
                                                                router.post(
                                                                    `/groups/${group.id}/agreements/${agreement.id}/publish`,
                                                                    {},
                                                                    {
                                                                        preserveScroll: true,
                                                                    },
                                                                )
                                                            }
                                                        >
                                                            {t(
                                                                'modules.lifecycle.activate',
                                                            )}
                                                        </Button>
                                                    )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {canManage && (
                        <Card className="h-fit rounded-2xl border-border/70 shadow-none">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {t('modules.agreements.publish')}
                                </CardTitle>
                                <CardDescription>
                                    {t('modules.agreements.manageHint')}
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <form
                                    onSubmit={submitPublish}
                                    className="space-y-4"
                                >
                                    <div className="space-y-1.5">
                                        <Label htmlFor="agreement-title">
                                            {t('modules.agreements.titleLabel')}
                                        </Label>
                                        <Input
                                            id="agreement-title"
                                            value={publish.data.title}
                                            onChange={(event) =>
                                                publish.setData(
                                                    'title',
                                                    event.target.value,
                                                )
                                            }
                                            required
                                        />
                                        <InputError
                                            message={publish.errors.title}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="agreement-terms">
                                            {t('modules.agreements.termsLabel')}
                                        </Label>
                                        <textarea
                                            id="agreement-terms"
                                            className={textareaClass}
                                            value={publish.data.terms}
                                            onChange={(event) =>
                                                publish.setData(
                                                    'terms',
                                                    event.target.value,
                                                )
                                            }
                                            required
                                        />
                                        <InputError
                                            message={publish.errors.terms}
                                        />
                                    </div>
                                    <Button
                                        type="submit"
                                        size="sm"
                                        disabled={publish.processing}
                                        className="w-full bg-brand-600 text-white hover:bg-brand-700"
                                    >
                                        <Send className="size-4" />
                                        {publish.processing
                                            ? t('common.loading')
                                            : t('modules.agreements.publish')}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    )}

                    {!canManage && (
                        <Card className="h-fit rounded-2xl border-border/70 shadow-none">
                            <CardContent className="py-5 text-sm text-muted-foreground">
                                <Link
                                    href={`/groups/${group.id}`}
                                    className="font-medium text-brand-700 hover:underline dark:text-brand-300"
                                >
                                    {t('groups.groupDetails')}
                                </Link>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </PageContainer>
        </>
    );
}
